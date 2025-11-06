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
        *
      FROM vehicles v
      where 1=1
    
    `;
    
    const queryParams = [];
    let paramCount = 0;
    
    // Add search filter
    if (search) {
      paramCount++;
      query += ` AND (
        LOWER(v.vehicle_id) LIKE $${paramCount} OR 
        LOWER(v.registration) LIKE $${paramCount} OR 
        LOWER(v.model) LIKE $${paramCount} 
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
       status: row.status,
      capacity: row.capacity,
      batteryCapacity: row.battery_capacity,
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
   

      FROM vehicles v
      where 1=1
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




    // === Auto-increment primary key `id` ===
    const idResult = await client.query('SELECT MAX(id) AS max_id FROM vehicles');
    const nextId = (idResult.rows[0].max_id || 0) + 1;

    const now = new Date().toISOString();

    // === INSERT into vehicles ===
    const insertQuery = `
      INSERT INTO vehicles (
        updated_at, consumption_per_km, max_range, soc_level, odo_reading,
     id, load_capacity, battery_capacity, is_available, created_at,
        vehicle_id, registration, vehicle_type, model, current_location, make, status
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17)
      RETURNING *
    `;

    const values = [
       // $1
      now,                // $2
      1,                  // $3 consumption_per_km (default)
      range,              // $4 max_range
      100,                // $5 soc_level (default)
      0,                  // $6 odo_reading (default)
         // $7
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

// Helper to get next route_id
async function getNextRouteId(client) {
  const result = await client.query(`SELECT MAX(route_id) as max_id FROM routes`);
  const maxId = result.rows[0].max_id || 0;
  console.log(`Next route_id: ${maxId + 1}`);
  return maxId + 1;
}

// Vehicle capacity lookup
function getVehicleCapacity(vehicleType) {
  if (vehicleType === 'Electric Truck') return 7;
  if (vehicleType === 'Electric Van') return 5;
  return 0;
}

// DBSCAN clustering function
function clusterOrders(orders, epsilonKm = 5, minPoints = 1) {
  if (orders.length === 0) return [];

  const coords = orders.map(o => [o.latitude, o.longitude]);
  const dbscan = new DBSCAN();
  const epsilonDegrees = epsilonKm / 111; // approx conversion
  const clusters = dbscan.run(coords, epsilonDegrees, minPoints);

  const groups = clusters.map(clusterIndices =>
    clusterIndices.map(idx => orders[idx])
  );

  // Noise points as single-order clusters
  dbscan.noise.forEach(idx => groups.push([orders[idx]]));

  console.log(`DBSCAN: ${clusters.length} clusters + ${dbscan.noise.length} noise points from ${orders.length} orders`);
  return groups;
}

// POST endpoint to route selected orders
app.post('/api/routing/cluster', async (req, res) => {
  const { selectedOrderIds } = req.body;
  if (!selectedOrderIds || selectedOrderIds.length === 0) {
    return res.status(400).json({ error: 'No orders selected' });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // 1. Fetch selected orders
    const ordersResult = await client.query(
      `SELECT * FROM orders WHERE id = ANY($1) AND status = 'Pending'`,
      [selectedOrderIds]
    );
    const orders = ordersResult.rows;
    if (orders.length === 0) {
      await client.query('ROLLBACK');
      return res.json({ message: 'No valid orders found for clustering' });
    }

    console.log(`Fetched ${orders.length} selected orders`);

    // 2. Fetch available vehicles
    const vehiclesResult = await client.query(
      `SELECT * FROM vehicles WHERE status = 'Active' ORDER BY
       CASE vehicle_type WHEN 'Electric Truck' THEN 1 WHEN 'Electric Van' THEN 2 END`
    );
    const vehicles = vehiclesResult.rows;
    console.log(`Fetched ${vehicles.length} available vehicles`);

    if (vehicles.length === 0) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'No available vehicles' });
    }

    // 3. Cluster orders
    const clusters = clusterOrders(orders, 5, 1);

    let nextRouteId = await getNextRouteId(client);
    let totalStops = 0;
    const assignmentDetails = [];

    // 4. Assign vehicles and create routes
    for (const cluster of clusters) {
      const totalLoad = cluster.reduce((sum, o) => sum + o.load_kg, 0);
      const orderIds = cluster.map(o => o.id);

      // Find suitable vehicle
      let assignedVehicle = null;
      for (const vehicle of vehicles) {
        const capacity = getVehicleCapacity(vehicle.vehicle_type);
        if (capacity >= totalLoad) {
          assignedVehicle = vehicle;
          break;
        }
      }

      if (!assignedVehicle) {
        console.log(`❌ No vehicle for cluster with load ${totalLoad} kg`);
        continue;
      }

      console.log(`✅ Cluster assigned to vehicle ${assignedVehicle.id} (${assignedVehicle.vehicle_type})`);

      // 5. Insert route
      await client.query(
        `INSERT INTO routes (route_id, route_date, total_stops, total_distance_km, total_estimated_time_min, total_energy_used_kwh, route_name, vehicle_id, created_at, updated_at)
         VALUES ($1, CURRENT_DATE, $2, 0, 0, 0, $3, $4, NOW(), NOW())`,
        [nextRouteId, cluster.length, `Route ${nextRouteId}`, assignedVehicle.id]
      );

      // 6. Insert stops
      let stopOrder = 1;
      for (const order of cluster) {
        await client.query(
          `INSERT INTO route_stops (route_id, stop_order, latitude, longitude, estimated_arrival, created_at, updated_at, address_line, barangay, city, province, postal_code)
           VALUES ($1, $2, $3, $4, NULL, NOW(), NOW(), $5, $6, $7, $8, $9)`,
          [nextRouteId, stopOrder, order.latitude, order.longitude, order.address_line, order.barangay, order.city, order.province, order.postal_code]
        );
        stopOrder++;
      }

      totalStops += cluster.length;

      // 7. Update orders
      await client.query(
        `UPDATE orders SET route_id = $1, vehicle_id = $2, status = 'Vehicle Assigned' WHERE id = ANY($3)`,
        [nextRouteId, assignedVehicle.id, orderIds]
      );

      // Update vehicle status
      await client.query(
        `UPDATE vehicles SET status = 'Order Assigned' WHERE id = $1`,
        [assignedVehicle.id]
      );

      assignmentDetails.push({
        routeId: nextRouteId,
        vehicleId: assignedVehicle.id,
        vehicleType: assignedVehicle.vehicle_type,
        orderCount: cluster.length,
        totalLoad,
        orderIds
      });

      nextRouteId++;
    }

    await client.query('COMMIT');

    console.log(`🎉 Routing completed: ${assignmentDetails.length} routes created, ${totalStops} stops assigned`);
    res.json({ success: true, message: 'Routing completed', assignments: assignmentDetails });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('💥 Routing failed:', err.message);
    res.status(500).json({ success: false, error: err.message });
  } finally {
    client.release();
  }
});

module.exports = app;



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



