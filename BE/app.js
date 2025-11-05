const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');
require('dotenv').config();

// Database connection
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

// Test database connection
pool.query('SELECT NOW()')
  .then(res => console.log('✅ Connected to PostgreSQL:', res.rows[0]))
  .catch(err => console.error('❌ Database connection failed:', err));

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());



// Test database connection
pool.connect((err, client, release) => {
  if (err) {
    console.error('Error connecting to the database:', err);
  } else {
    console.log('Connected to Neon database successfully');
    release();
  }
});




// GET all vehicles
app.get('/api/vehicles', async (req, res) => {
  try {
    const { search, status, type } = req.query;
    
    let query = `
      SELECT 
        v.*,
        d.name as driver_name,
        h.name as helper_name
      FROM vehicles v
      LEFT JOIN drivers d ON v.driver_id = d.id
      LEFT JOIN helpers h ON v.helper_id = h.id
      WHERE 1=1
    `;
    
    const queryParams = [];
    let paramCount = 0;
    
    // Add search filter
    if (search) {
      paramCount++;
      query += ` AND (
        LOWER(v.vehicle_id) LIKE $${paramCount} OR 
        LOWER(v.registration) LIKE $${paramCount} OR 
        LOWER(v.model) LIKE $${paramCount} OR
        LOWER(d.name) LIKE $${paramCount}
      )`;
      queryParams.push(`%${search.toLowerCase()}%`);
    }
    
    // Add status filter
    if (status && status !== 'all') {
      paramCount++;
      query += ` AND LOWER(v.status) = $${paramCount}`;
      queryParams.push(status.toLowerCase());
    }
    
    // Add type filter
    if (type && type !== 'all') {
      paramCount++;
      query += ` AND LOWER(v.vehicle_type) LIKE $${paramCount}`;
      queryParams.push(`%${type.toLowerCase()}%`);
    }
    
    query += ' ORDER BY v.created_at DESC';
    
    const result = await pool.query(query, queryParams);
    
    // Format the response to match frontend expectations
    const vehicles = result.rows.map(row => ({
      id: row.vehicle_id,
      registration: row.registration,
      type: row.vehicle_type,
      model: row.model,
      capacity: row.capacity,
      batteryCapacity: row.battery_capacity,
      status: row.status,
      driver: row.driver_name || 'Unassigned',
      helper: row.helper_name || 'Unassigned',
      location: row.current_location,
      lastMaintenance: row.last_maintenance,
      totalDistance: row.total_distance,
      efficiency: row.efficiency,
      isAvailable: row.is_available
    }));
    
    res.json(vehicles);
  } catch (error) {
    console.error('Error fetching vehicles:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET vehicle by ID
app.get('/api/vehicles/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    const query = `
      SELECT 
        v.*,
        d.name as driver_name,
        d.phone as driver_phone,
        d.license_number as driver_license,
        h.name as helper_name,
        h.phone as helper_phone
      FROM vehicles v
      LEFT JOIN drivers d ON v.driver_id = d.id
      LEFT JOIN helpers h ON v.helper_id = h.id
      WHERE v.vehicle_id = $1
    `;
    
    const result = await pool.query(query, [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Vehicle not found' });
    }
    
    const vehicle = result.rows[0];
    res.json({
      id: vehicle.vehicle_id,
      registration: vehicle.registration,
      type: vehicle.vehicle_type,
      model: vehicle.model,
      capacity: vehicle.capacity,
      batteryCapacity: vehicle.battery_capacity,
      status: vehicle.status,
      driver: {
        name: vehicle.driver_name,
        phone: vehicle.driver_phone,
        license: vehicle.driver_license
      },
      helper: {
        name: vehicle.helper_name,
        phone: vehicle.helper_phone
      },
      location: vehicle.current_location,
      lastMaintenance: vehicle.last_maintenance,
      totalDistance: vehicle.total_distance,
      efficiency: vehicle.efficiency,
      isAvailable: vehicle.is_available,
      createdAt: vehicle.created_at,
      updatedAt: vehicle.updated_at
    });
  } catch (error) {
    console.error('Error fetching vehicle:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});


// POST new vehicle - FIXED VERSION
app.post('/api/vehicles', async (req, res) => {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // Log incoming payload for debugging
    console.log('POST /api/vehicles - Received body:', JSON.stringify(req.body, null, 2));

    const {
      vehicleId,
      registration,
      vehicleType,
      model,
      make,
      loadCapacity,
      batteryCapacity,
      maxRange,
      driverName,
      helperName = null,
      isAvailable = true,
      status = 'Active'
    } = req.body;

    // === VALIDATION: Required fields ===
    if (!vehicleId?.trim()) return res.status(400).json({ error: 'Vehicle ID is required' });
    if (!registration?.trim()) return res.status(400).json({ error: 'Registration is required' });
    if (!vehicleType?.trim()) return res.status(400).json({ error: 'Vehicle type is required' });
    if (!model?.trim()) return res.status(400).json({ error: 'Model is required' });
    if (!make?.trim()) return res.status(400).json({ error: 'Make is required' });

    const loadCap = Math.round(Number(loadCapacity));
    const battCap = Math.round(Number(batteryCapacity));
    const range = Math.round(Number(maxRange) || 0);

    if (isNaN(loadCap) || loadCap <= 0) return res.status(400).json({ error: 'Load capacity must be a positive number' });
    if (isNaN(battCap) || battCap <= 0) return res.status(400).json({ error: 'Battery capacity must be a positive number' });

    // === Check for duplicates ===
    const existing = await client.query(
      'SELECT id FROM vehicles WHERE vehicle_id = $1 OR registration = $2',
      [vehicleId.trim(), registration.trim()]
    );
    if (existing.rows.length > 0) {
      await client.query('ROLLBACK');
      return res.status(409).json({ error: 'Vehicle ID or registration already exists' });
    }

    // === Handle Driver ===
    let driverId = null;
    if (driverName?.trim()) {
      let driverRes = await client.query('SELECT id FROM drivers WHERE LOWER(name) = LOWER($1)', [driverName.trim()]);
      if (driverRes.rows.length === 0) {
        driverRes = await client.query(
          'INSERT INTO drivers (name, status) VALUES ($1, $2) RETURNING id',
          [driverName.trim(), 'available']
        );
      }
      driverId = driverRes.rows[0].id;
    }

    // === Handle Helper (if provided) ===
    let helperId = null;
    if (helperName?.trim()) {
      let helperRes = await client.query('SELECT id FROM helpers WHERE LOWER(name) = LOWER($1)', [helperName.trim()]);
      if (helperRes.rows.length === 0) {
        helperRes = await client.query(
          'INSERT INTO helpers (name, status) VALUES ($1, $2) RETURNING id',
          [helperName.trim(), 'available']
        );
      }
      helperId = helperRes.rows[0].id;
    }

    // === Auto-increment primary key `id` ===
    const idResult = await client.query('SELECT MAX(id) AS max_id FROM vehicles');
    const nextId = (idResult.rows[0].max_id || 0) + 1;

    const now = new Date().toISOString();

    // === INSERT into vehicles ===
    const insertQuery = `
      INSERT INTO vehicles (
        helper_id, updated_at, consumption_per_km, max_range, soc_level, odo_reading,
        driver_id, id, load_capacity, battery_capacity, is_available, created_at,
        vehicle_id, registration, vehicle_type, model, current_location, make, status
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19)
      RETURNING *
    `;

    const values = [
      helperId,           // $1
      now,                // $2
      1,                  // $3 consumption_per_km (default)
      range,              // $4 max_range
      100,                // $5 soc_level (default)
      0,                  // $6 odo_reading (default)
      driverId,           // $7
      nextId,             // $8 primary key
      loadCap,            // $9 load_capacity
      battCap,            // $10 battery_capacity
      isAvailable,        // $11
      now,                // $12 created_at
      vehicleId.trim(),   // $13 vehicle_id
      registration.trim(),// $14
      vehicleType.trim(), // $15
      model.trim(),       // $16
      'Depot',            // $17 current_location
      make.trim(),        // $18
      status              // $19
    ];

    const result = await client.query(insertQuery, values);
    await client.query('COMMIT');

    const v = result.rows[0];

    // === Return formatted response ===
    res.status(201).json({
      id: v.vehicle_id,
      registration: v.registration,
      type: v.vehicle_type,
      model: v.model,
      make: v.make,
      loadCapacity: v.load_capacity,
      batteryCapacity: v.battery_capacity,
      maxRange: v.max_range,
      consumptionPerKm: v.consumption_per_km,
      socLevel: v.soc_level,
      odoReading: v.odo_reading,
      status: v.status,
      isAvailable: v.is_available,
      driver: driverName?.trim() || 'Unassigned',
      helper: helperName?.trim() || 'Unassigned',
      currentLocation: v.current_location,
      createdAt: v.created_at,
      updatedAt: v.updated_at
    });

  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Error creating vehicle:', err.message || err);
    res.status(500).json({ 
      error: 'Failed to create vehicle', 
      details: process.env.NODE_ENV === 'development' ? err.message : undefined 
    });
  } finally {
    client.release();
  }
});



// PUT update vehicle
app.put('/api/vehicles/:id', async (req, res) => {
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');
    
    const { id } = req.params;
    const updates = req.body;
    
    // Check if vehicle exists
    const existingVehicle = await client.query(
      'SELECT * FROM vehicles WHERE vehicle_id = $1',
      [id]
    );
    
    if (existingVehicle.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Vehicle not found' });
    }
    
    // Build dynamic update query
    const setClause = [];
    const values = [];
    let paramCount = 0;
    
    const fieldMapping = {
      registration: 'registration',
      type: 'vehicle_type',
      model: 'model',
      capacity: 'capacity',
      batteryCapacity: 'battery_capacity',
      status: 'status',
      location: 'current_location',
      efficiency: 'efficiency',
      isAvailable: 'is_available',
      totalDistance: 'total_distance',
      isAvailable: 'is_available',
    };
    
    Object.keys(updates).forEach(key => {
      if (fieldMapping[key]) {
        paramCount++;
        setClause.push(`${fieldMapping[key]} = $${paramCount}`);
        values.push(updates[key]);
      }
    });
    
    if (setClause.length === 0) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'No valid fields to update' });
    }
    
    // Add updated_at timestamp
    paramCount++;
    setClause.push(`updated_at = $${paramCount}`);
    values.push(new Date());
    
    // Add vehicle ID for WHERE clause
    paramCount++;
    values.push(id);
    
    const updateQuery = `
      UPDATE vehicles 
      SET ${setClause.join(', ')}
      WHERE vehicle_id = $${paramCount}
      RETURNING *
    `;
    
    const result = await client.query(updateQuery, values);
    
    await client.query('COMMIT');
    
    const updatedVehicle = result.rows[0];
    res.json({
      id: updatedVehicle.vehicle_id,
      registration: updatedVehicle.registration,
      type: updatedVehicle.vehicle_type,
      model: updatedVehicle.model,
      capacity: updatedVehicle.capacity,
      batteryCapacity: updatedVehicle.battery_capacity,
      status: updatedVehicle.status,
      location: updatedVehicle.current_location,
      lastMaintenance: updatedVehicle.last_maintenance,
      totalDistance: updatedVehicle.total_distance,
      efficiency: updatedVehicle.efficiency,
      isAvailable: updatedVehicle.is_available
    });
    
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error updating vehicle:', error);
    res.status(500).json({ error: 'Internal server error' });
  } finally {
    client.release();
  }
});

// DELETE vehicle
app.delete('/api/vehicles/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    const result = await pool.query(
      'DELETE FROM vehicles WHERE vehicle_id = $1 RETURNING *',
      [id]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Vehicle not found' });
    }
    
    res.json({ message: 'Vehicle deleted successfully' });
  } catch (error) {
    console.error('Error deleting vehicle:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET fleet statistics
app.get('/api/fleet/stats', async (req, res) => {
  try {
    const stats = await pool.query(`
      SELECT 
        COUNT(*) as total_fleet,
        COUNT(CASE WHEN status = 'Active' THEN 1 END) as active_vehicles,
        ROUND(AVG(battery_capacity), 0) as avg_battery,
        COUNT(CASE WHEN battery_capacity < 30 OR status = 'Maintenance' THEN 1 END) as alerts
      FROM vehicles
    `);
    
    res.json(stats.rows[0]);
  } catch (error) {
    console.error('Error fetching fleet stats:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET all drivers
app.get('/api/drivers', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM drivers ORDER BY name');
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching drivers:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET all helpers
app.get('/api/helpers', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM helpers ORDER BY name');
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching helpers:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ORDER MANAGEMENT PAGE
// GET all orders
// ORDER MANAGEMENT PAGE
// GET all orders
app.get('/api/orders', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT 
        id,
        order_code,
        customer_id,
        address_line,
        barangay,
        city,
        province,
        postal_code,
        latitude,
        longitude,
        load_kg,
        route_id,
        vehicle_id,
        driver_id,
        delivery_date,
        time_slot,
        status,
        created_at,
        updated_at
      FROM orders
      ORDER BY created_at DESC;
    `);

    res.json(result.rows);
  } catch (err) {
    console.error("Error fetching orders:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});




//insert new order
app.post("/api/orders", async (req, res) => {
  let {
    order_code,      // user input
    customer_ref,    // references customers table
    latitude,
    longitude,
    load_kg,
    route_id,
    delivery_date,   // should be a date string or null
    time_slot,
    address_line,
    barangay,
    city,
    province,
    postal_code,
    status,
    vehicle_id
  } = req.body;

  try {
    // ✅ Clean function: convert empty string to null
    const clean = (v) => (v === "" || v === undefined ? null : v);

    order_code = clean(order_code);
    customer_ref = clean(customer_ref);
    latitude = clean(latitude);
    longitude = clean(longitude);
    load_kg = clean(load_kg);
    route_id = clean(route_id);
    delivery_date = clean(delivery_date);
    time_slot = clean(time_slot);
    address_line = clean(address_line);
    barangay = clean(barangay);
    city = clean(city);
    province = clean(province);
    postal_code = clean(postal_code);
    status = clean(status);
    vehicle_id = clean(vehicle_id);

    // ✅ Get next order ID manually
    const { rows } = await pool.query("SELECT MAX(id) AS max_id FROM orders");
    const nextId = (rows[0].max_id || 0) + 1;

    // ✅ Insert query with correct order of placeholders
    const query = `
      INSERT INTO orders (
        id, order_code, customer_id, latitude, longitude, load_kg,
        route_id, delivery_date, time_slot, address_line,
        barangay, city, province, postal_code, status,
        vehicle_id, created_at, updated_at
      )
      VALUES (
        $1, $2, $3, $4, $5, $6,
        $7, $8, $9, $10,
        $11, $12, $13, $14, $15,
        $16, NOW(), NOW()
      )
      RETURNING *;
    `;

    const values = [
      nextId,           // id
      order_code,       // order_code (user input)
      customer_ref,     // customer_id (from customers)
      latitude,         // latitude
      longitude,        // longitude
      load_kg,          // load_kg
      route_id,         // route_id
      delivery_date,    // delivery_date
      time_slot,        // time_slot
      address_line,     // address_line
      barangay,         // barangay
      city,             // city
      province,         // province
      postal_code,      // postal_code
      'pending',           // status
      vehicle_id        // vehicle_id
    ];

    const result = await pool.query(query, values);

    res.status(201).json({
      success: true,
      message: "✅ Order created successfully",
      data: result.rows[0]
    });
  } catch (error) {
    console.error("❌ Error creating order:", error);
    res.status(500).json({
      success: false,
      message: "Error creating order",
      error: error.message
    });
  }
});


app.post("/api/customers", async (req, res) => {
  let { customer_ref, name, contact_number } = req.body;

  try {
    // Make sure blanks are treated as null
    const clean = (v) => (v === "" || v === undefined ? null : v);
    customer_ref = clean(customer_ref);
    name = clean(name);
    contact_number = clean(contact_number);

    if (!customer_ref || !name) {
      return res.status(400).json({
        success: false,
        message: "Customer reference and name are required",
      });
    }

    // ✅ Insert using the provided customer_ref as customer_id
    const query = `
      INSERT INTO customers (customer_id, name, contact_number)
      VALUES ($1, $2, $3)
      RETURNING *;
    `;

    const values = [customer_ref, name, contact_number];
    const result = await pool.query(query, values);

    res.status(201).json({
      success: true,
      message: "✅ Customer created successfully",
      data: result.rows[0],
    });
  } catch (error) {
    console.error("❌ Error creating customer:", error);
    res.status(500).json({
      success: false,
      message: "Error creating customer",
      error: error.message,
    });
  }
});





////clusterinf
const { DBSCAN } = require('density-clustering');


// DBSCAN grouping function
function groupOrdersWithDBSCAN(orders, epsilonKm = 5, minPoints = 1) {
  if (orders.length === 0) return [];
 
  // Convert orders to coordinates array
  const coordinates = orders.map(order => [order.latitude, order.longitude]);
 
  // Create DBSCAN instance
  const dbscan = new DBSCAN();
 
  // Run DBSCAN clustering
  const epsilonDegrees = epsilonKm / 111;
  const clusters = dbscan.run(coordinates, epsilonDegrees, minPoints);
 
  // Group orders based on cluster results
  const groups = [];
 
  // Process each cluster
  clusters.forEach(clusterIndices => {
    const clusterOrders = clusterIndices.map(index => orders[index]);
    groups.push(clusterOrders);
  });
 
  // Handle noise points (orders that don't belong to any cluster)
  const noiseIndices = dbscan.noise;
  noiseIndices.forEach(noiseIndex => {
    groups.push([orders[noiseIndex]]);
  });
 
  console.log(`DBSCAN: Created ${clusters.length} clusters + ${noiseIndices.length} noise points from ${orders.length} orders`);
 
  return groups;
}


// Helper function to get next route group ID
// FIXED Helper function to get next route group ID
async function getNextRouteGroupId(client) {
  try {
    const result = await client.query(`
      SELECT MAX(route_group_id) as max_id FROM orders WHERE route_group_id IS NOT NULL
    `);
   
    let maxId = 0;
   
    // Handle different possible return types
    if (result.rows[0].max_id !== null) {
      maxId = parseInt(result.rows[0].max_id);
     
      // If parseInt returns NaN, try to extract number from string
      if (isNaN(maxId)) {
        const match = result.rows[0].max_id.toString().match(/\d+/);
        maxId = match ? parseInt(match[0]) : 0;
      }
    }
   
    console.log(`Current max route_group_id: ${maxId}, next: ${maxId + 1}`);
    return maxId + 1;
   
  } catch (error) {
    console.log('Error getting next route group ID, defaulting to 1:', error);
    return 1;
  }
}


// Get vehicle capacity based on type
function getVehicleCapacity(vehicleType) {
  if (vehicleType === 'Electric Truck') return 7;
  if (vehicleType === 'Electric Van') return 5;
  return 0;
}


// ROUTING ENGINE ENDPOINTS


// POST - Process routing and assign vehicles to orders
// POST - Process routing and assign vehicles to orders (WITH ENHANCED LOGGING)
app.post('/api/routing/process', async (req, res) => {
  const client = await pool.connect();
 
  try {
    await client.query('BEGIN');
   
    console.log('🚀 ===== STARTING ORDER ROUTING PROCESS =====');
   
    // 1. Get unassigned orders with coordinates (status = 'Pending Assignment')
    console.log('📦 Step 1: Searching for unassigned orders...');
    const ordersResult = await client.query(`
      SELECT
        id, latitude, longitude, delivery_date, delivery_window,
        load, status, vehicle_id, route_group_id
      FROM orders
      WHERE vehicle_id IS NULL
        AND route_group_id IS NULL
        AND latitude IS NOT NULL
        AND longitude IS NOT NULL
        AND status = 'Pending Assignment'
        AND delivery_date >= CURRENT_DATE
    `);
   
    console.log(`📊 Found ${ordersResult.rows.length} unassigned orders`);
   
    if (ordersResult.rows.length === 0) {
      await client.query('ROLLBACK');
      console.log('❌ No orders to process - ending routing');
      return res.json({
        success: true,
        message: 'No orders to process',
        assigned: 0
      });
    }
   
    // Log order details
    ordersResult.rows.forEach(order => {
      console.log(`   📍 Order ${order.id}: ${order.delivery_date} ${order.delivery_window}, Load: ${order.load}, Coords: (${order.latitude}, ${order.longitude})`);
    });
   
    // 2. Get available vehicles (status = 'Active')
    console.log('🚚 Step 2: Searching for available vehicles...');
    const vehiclesResult = await client.query(`
      SELECT id, vehicle_type, capacity
      FROM vehicles
      WHERE status = 'Active'
      ORDER BY
        CASE vehicle_type
          WHEN 'Electric Truck' THEN 1
          WHEN 'Electric Van' THEN 2
        END
    `);
   
    console.log(`📊 Found ${vehiclesResult.rows.length} available vehicles`);
   
    if (vehiclesResult.rows.length === 0) {
      await client.query('ROLLBACK');
      console.log('❌ No available vehicles - ending routing');
      return res.json({
        success: false,
        message: 'No available vehicles',
        assigned: 0
      });
    }
   
    // Log vehicle details
    vehiclesResult.rows.forEach(vehicle => {
      console.log(`   🚛 Vehicle ${vehicle.id}: ${vehicle.vehicle_type}, Capacity: ${vehicle.capacity}`);
    });
   
    // 3. Group orders by date and time window first
    console.log('📅 Step 3: Grouping orders by date and time window...');
    const ordersByDateTime = {};
    ordersResult.rows.forEach(order => {
      const key = `${order.delivery_date}_${order.delivery_window}`;
      if (!ordersByDateTime[key]) {
        ordersByDateTime[key] = [];
      }
      ordersByDateTime[key].push(order);
    });
   
    console.log(`📊 Created ${Object.keys(ordersByDateTime).length} date-time groups`);
    Object.keys(ordersByDateTime).forEach(key => {
      console.log(`   📅 ${key}: ${ordersByDateTime[key].length} orders`);
    });
   
    let assignedCount = 0;
    let groupId = await getNextRouteGroupId(client);
    const assignmentDetails = [];
   
    // 4. Process each date-time group with DBSCAN
    console.log('📍 Step 4: Clustering orders by location using DBSCAN...');
    for (const [datetimeKey, orders] of Object.entries(ordersByDateTime)) {
      const [date, time] = datetimeKey.split('_');
      console.log(`   Processing ${orders.length} orders for ${date} ${time}`);
     
      // Sort orders by load (largest first for better packing)
      orders.sort((a, b) => b.load - a.load);
     
      // Group by proximity using DBSCAN
      const groups = groupOrdersWithDBSCAN(orders, 5, 1);
      console.log(`   📍 DBSCAN created ${groups.length} location-based groups`);
     
      // 5. Assign vehicles to groups
      console.log('🚛 Step 5: Assigning vehicles to order groups...');
      for (const group of groups) {
        const totalLoad = group.reduce((sum, order) => sum + order.load, 0);
        const orderIds = group.map(order => order.id);
       
        console.log(`   📦 Group ${groupId}: ${group.length} orders, Total Load: ${totalLoad}`);
        group.forEach(order => {
          console.log(`      - Order ${order.id}: Load ${order.load}`);
        });
       
        // Find suitable vehicle based on capacity
        let assignedVehicle = null;
        for (const vehicle of vehiclesResult.rows) {
          const vehicleCapacity = getVehicleCapacity(vehicle.vehicle_type);
          if (vehicleCapacity >= totalLoad) {
            assignedVehicle = vehicle;
            break;
          }
        }
       
        if (assignedVehicle) {
          const vehicleCapacity = getVehicleCapacity(assignedVehicle.vehicle_type);
         
          console.log(`   ✅ ASSIGNING: Group ${groupId} → Vehicle ${assignedVehicle.id} (${assignedVehicle.vehicle_type})`);
          console.log(`      Load: ${totalLoad}/${vehicleCapacity}, Orders: [${orderIds.join(', ')}]`);
         
          // Update orders with route_group_id, vehicle_id and status
          await client.query(`
            UPDATE orders
            SET route_group_id = $1, vehicle_id = $2, status = 'Vehicle Assigned'
            WHERE id = ANY($3)
          `, [groupId, assignedVehicle.id, orderIds]);
         
          // Update vehicle status to 'Order Assigned'
          await client.query(`
            UPDATE vehicles
            SET status = 'Order Assigned'
            WHERE id = $1
          `, [assignedVehicle.id]);
         
          assignmentDetails.push({
            groupId,
            vehicleId: assignedVehicle.id,
            vehicleType: assignedVehicle.vehicle_type,
            orderCount: group.length,
            totalLoad,
            vehicleCapacity,
            orderIds
          });
         
          assignedCount += group.length;
          groupId++;
         
          // Remove assigned vehicle from available list
          vehiclesResult.rows = vehiclesResult.rows.filter(v => v.id !== assignedVehicle.id);
          console.log(`   ✅ Vehicle ${assignedVehicle.id} status updated to 'Order Assigned'`);
        } else {
          console.log(`   ❌ NO VEHICLE: No available vehicle for group with load ${totalLoad}`);
        }
      }
    }
   
    await client.query('COMMIT');
   
    // Final summary
    console.log('🎉 ===== ROUTING PROCESS COMPLETED =====');
    console.log(`📊 SUMMARY:`);
    console.log(`   ✅ Total Orders Processed: ${ordersResult.rows.length}`);
    console.log(`   ✅ Orders Assigned: ${assignedCount}`);
    console.log(`   ✅ Route Groups Created: ${assignmentDetails.length}`);
    console.log(`   ✅ Vehicles Assigned: ${assignmentDetails.length}`);
   
    assignmentDetails.forEach(detail => {
      console.log(`   📋 Group ${detail.groupId}: ${detail.orderCount} orders → Vehicle ${detail.vehicleId} (${detail.vehicleType})`);
    });
   
    console.log('🎯 ===== ROUTING FINISHED SUCCESSFULLY =====');
   
    res.json({
      success: true,
      message: `Routing completed successfully`,
      assigned: assignedCount,
      totalProcessed: ordersResult.rows.length,
      groupsCreated: assignmentDetails.length,
      assignments: assignmentDetails
    });
   
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('💥 ===== ROUTING PROCESS FAILED =====');
    console.error('❌ Error:', error.message);
    res.status(500).json({
      success: false,
      error: 'Failed to process routing'
    });
  } finally {
    client.release();
  }
});


// GET - Get route groups for display
app.get('/api/route-groups', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        o.route_group_id,
        o.vehicle_id,
        v.vehicle_type,
        v.registration,
        o.delivery_date,
        o.delivery_window,
        COUNT(o.id) as order_count,
        SUM(o.load) as total_load,
        ARRAY_AGG(o.id) as order_ids,
        ARRAY_AGG(o.customer_location) as locations
      FROM orders o
      LEFT JOIN vehicles v ON o.vehicle_id = v.id
      WHERE o.route_group_id IS NOT NULL
      GROUP BY o.route_group_id, o.vehicle_id, v.vehicle_type, v.registration,
               o.delivery_date, o.delivery_window
      ORDER BY o.delivery_date, o.delivery_window
    `);
   
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching route groups:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});


// DEBUG ENDPOINT - Check why routing isn't working
app.get('/api/debug/routing', async (req, res) => {
  const client = await pool.connect();
 
  try {
    await client.query('BEGIN');
   
    // 1. Check orders that should be processed
    const ordersResult = await client.query(`
      SELECT
        id, latitude, longitude, delivery_date, delivery_window,
        load, status, vehicle_id, route_group_id
      FROM orders
      WHERE vehicle_id IS NULL
        AND route_group_id IS NULL
        AND latitude IS NOT NULL
        AND longitude IS NOT NULL
        AND status = 'Pending Assignment'
        AND delivery_date >= CURRENT_DATE
    `);


    // 2. Check available vehicles
    const vehiclesResult = await client.query(`
      SELECT id, vehicle_type, capacity, status
      FROM vehicles
      WHERE status = 'Active'
    `);


    // 3. Check if dates are future dates
    const dateCheck = await client.query(`
      SELECT
        id,
        delivery_date,
        delivery_date >= CURRENT_DATE as is_future_date
      FROM orders
      WHERE id IN (1, 2, 3, 4)
    `);


    await client.query('ROLLBACK');
   
    res.json({
      orders_found: ordersResult.rows.length,
      orders: ordersResult.rows,
      vehicles_found: vehiclesResult.rows.length,
      vehicles: vehiclesResult.rows,
      date_check: dateCheck.rows,
      message: 'Debug information'
    });
   
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Debug error:', error);
    res.status(500).json({ error: 'Debug failed' });
  } finally {
    client.release();
  }
});


// Auto-routing interval (check and process every 30 seconds)
// Auto-routing interval (check and process every 30 seconds)
setInterval(async () => {
  try {
    console.log('⏰ === AUTO-ROUTING CHECK ===');
   
    // Check if there are unassigned orders
    const ordersResult = await pool.query(`
      SELECT COUNT(*) FROM orders
      WHERE vehicle_id IS NULL
      AND route_group_id IS NULL
      AND status = 'Pending Assignment'
      AND delivery_date >= CURRENT_DATE
      AND latitude IS NOT NULL
      AND longitude IS NOT NULL
    `);
   
    const unassignedCount = parseInt(ordersResult.rows[0].count);
   
    if (unassignedCount > 0) {
      console.log(`🔔 AUTO-ROUTING: Found ${unassignedCount} unassigned orders, starting automatic routing...`);
     
      // Use fetch to call our own API endpoint
      const response = await fetch(`http://localhost:${PORT}/api/routing/process`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });
     
      const result = await response.json();
      console.log(`📋 AUTO-ROUTING RESULT: ${result.success ? 'SUCCESS' : 'FAILED'}`);
      console.log(`   ${result.message}`);
    } else {
      console.log('✅ AUTO-ROUTING: No unassigned orders found');
    }
   
  } catch (error) {
    console.error('❌ AUTO-ROUTING CHECK FAILED:', error);
  }
}, 30000); // 30 seconds
// ADD THIS SIMPLE DEBUG ENDPOINT
app.get('/api/debug/simple', async (req, res) => {
  try {
    // Check everything in one query
    const result = await pool.query(`
      SELECT
        COUNT(*) as total_unassigned_orders,
        COUNT(CASE WHEN latitude IS NULL OR longitude IS NULL THEN 1 END) as missing_coords,
        COUNT(CASE WHEN status != 'Pending Assignment' THEN 1 END) as wrong_status,
        COUNT(CASE WHEN vehicle_id IS NOT NULL THEN 1 END) as already_assigned,
        COUNT(CASE WHEN route_group_id IS NOT NULL THEN 1 END) as already_grouped
      FROM orders
      WHERE vehicle_id IS NULL
        AND route_group_id IS NULL
        AND status = 'Pending Assignment'
        AND delivery_date >= CURRENT_DATE
    `);


    res.json({
      debug: result.rows[0],
      message: 'Check what is filtering out your orders'
    });
  } catch (error) {
    console.error('Simple debug error:', error);
    res.status(500).json({ error: 'Debug failed' });
  }
});




// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});


// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Something went wrong!' });
});


// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});


app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});



