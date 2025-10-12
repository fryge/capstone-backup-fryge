const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3001;

const {
  optimizeRoutesWithPython,
  checkPythonServiceHealth
} = require('./services/routingService');

// Middleware
app.use(cors());
app.use(express.json());

// Database connection
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: {
    rejectUnauthorized: false
  }
});

// Test database connection
pool.connect((err, client, release) => {
  if (err) {
    console.error('Error connecting to the database:', err);
  } else {
    console.log('Connected to Neon database successfully');
    release();
  }
});

// Routes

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
      batteryLevel: row.battery_level,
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
      batteryLevel: vehicle.battery_level,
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

// POST new vehicle
app.post('/api/vehicles', async (req, res) => {
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');
    
    const {
      vehicleId,
      registration,
      type,
      model,
      capacity,
      batteryLevel = 100,
      status = 'Active',
      driverName,
      helperName,
      location = 'Depot',
      efficiency = 90
    } = req.body;
    
    // Validate required fields
    if (!vehicleId || !registration || !type || !model || !capacity) {
      return res.status(400).json({ 
        error: 'Missing required fields: vehicleId, registration, type, model, capacity' 
      });
    }
    
    // Check if vehicle ID or registration already exists
    const existingVehicle = await client.query(
      'SELECT id FROM vehicles WHERE vehicle_id = $1 OR registration = $2',
      [vehicleId, registration]
    );
    
    if (existingVehicle.rows.length > 0) {
      await client.query('ROLLBACK');
      return res.status(409).json({ 
        error: 'Vehicle with this ID or registration already exists' 
      });
    }
    
    let driverId = null;
    let helperId = null;
    
    // Handle driver assignment
    if (driverName) {
      let driverResult = await client.query(
        'SELECT id FROM drivers WHERE name = $1',
        [driverName]
      );
      
      if (driverResult.rows.length === 0) {
        // Create new driver
        driverResult = await client.query(
          'INSERT INTO drivers (name, status) VALUES ($1, $2) RETURNING id',
          [driverName, 'available']
        );
      }
      driverId = driverResult.rows[0].id;
    }
    
    // Handle helper assignment
    if (helperName) {
      let helperResult = await client.query(
        'SELECT id FROM helpers WHERE name = $1',
        [helperName]
      );
      
      if (helperResult.rows.length === 0) {
        // Create new helper
        helperResult = await client.query(
          'INSERT INTO helpers (name, status) VALUES ($1, $2) RETURNING id',
          [helperName, 'available']
        );
      }
      helperId = helperResult.rows[0].id;
    }
    
    // Insert vehicle
    const vehicleQuery = `
      INSERT INTO vehicles (
        vehicle_id, registration, vehicle_type, model, capacity, 
        battery_level, status, driver_id, helper_id, current_location,
        total_distance, efficiency, is_available, last_maintenance
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
      RETURNING *
    `;
    
    const vehicleValues = [
      vehicleId, registration, type, model, capacity,
      batteryLevel, status, driverId, helperId, location,
      '0 km', efficiency, true, new Date().toISOString().split('T')[0]
    ];
    
    const result = await client.query(vehicleQuery, vehicleValues);
    
    await client.query('COMMIT');
    
    // Return formatted response
    const newVehicle = result.rows[0];
    res.status(201).json({
      id: newVehicle.vehicle_id,
      registration: newVehicle.registration,
      type: newVehicle.vehicle_type,
      model: newVehicle.model,
      capacity: newVehicle.capacity,
      batteryLevel: newVehicle.battery_level,
      status: newVehicle.status,
      driver: driverName || 'Unassigned',
      helper: helperName || 'Unassigned',
      location: newVehicle.current_location,
      lastMaintenance: newVehicle.last_maintenance,
      totalDistance: newVehicle.total_distance,
      efficiency: newVehicle.efficiency,
      isAvailable: newVehicle.is_available
    });
    
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error creating vehicle:', error);
    res.status(500).json({ error: 'Internal server error' });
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
      batteryLevel: 'battery_level',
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
      batteryLevel: updatedVehicle.battery_level,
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
        ROUND(AVG(battery_level), 0) as avg_battery,
        COUNT(CASE WHEN battery_level < 30 OR status = 'Maintenance' THEN 1 END) as alerts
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
// GET all orders (with optional status filter for route planning)
app.get('/api/orders', async (req, res) => {
  try {
    const { status } = req.query;
    
    console.log('📋 GET /api/orders - Status filter:', status); // Debug log
    
    let query = `
      SELECT 
        id,
        order_code,
        customer_ref,
        customer_location,
        barangay,
        delivery_date,
        delivery_window,
        service_type,
        status,
        vehicle_id,
        driver_id,
        priority,
        created_at,
        updated_at,
        latitude,
        longitude,
        load
      FROM orders
    `;
    
    const params = [];
    
    // Add status filter if provided (for route planning)
    if (status) {
      query += ` WHERE LOWER(status) = LOWER($1)`;
      params.push(status);
    }
    
    query += ` ORDER BY created_at DESC`;
    
    const result = await pool.query(query, params);
    
    console.log(`✅ Found ${result.rows.length} orders`); // Debug log
    
    res.json(result.rows);
  } catch (err) {
    console.error("❌ Error fetching orders:", err);
    res.status(500).json({ error: "Internal server error", details: err.message });
  }
});


// POST new order
app.post('/api/orders', async (req, res) => {
  const {
    order_code,
    customer_ref,
    customer_location,
    barangay,
    delivery_date,
    delivery_window,
    service_type,
    status,
    priority,
    latitude,
    longitude,
    load
  } = req.body;

  try {
   const result = await pool.query(`
  INSERT INTO orders (
    order_code, customer_ref, customer_location, barangay,
    delivery_date, delivery_window, service_type, priority, 
     status, latitude, longitude, load,
    created_at, updated_at
  ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 
            $9, $10, $11, $12, NOW(), NOW())
  RETURNING id;
`, [
  order_code, customer_ref, customer_location, barangay,
  delivery_date, delivery_window, service_type, priority,
   status, latitude, longitude, load
]);


    res.json({ success: true, id: result.rows[0].id });
  } catch (err) {
    console.error("Error creating order:", err);
    res.status(500).json({ error: "Failed to create order" });
  }
});

////clustering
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

// Helper: Assign vehicles to clusters
function assignVehiclesToClusters(clusterGroups, vehicles) {
  const assignments = [];
  
  const sortedClusters = clusterGroups
    .map((orders, index) => ({ orders, index }))
    .sort((a, b) => b.orders.length - a.orders.length);
  
  let vehicleIndex = 0;
  
  for (const cluster of sortedClusters) {
    if (vehicleIndex >= vehicles.length) {
      console.warn(`⚠️ Not enough vehicles. Skipping cluster with ${cluster.orders.length} orders`);
      continue;
    }
    
    const totalLoad = cluster.orders.reduce((sum, order) => {
      return sum + (parseFloat(order.weight_kg) || 0);
    }, 0);
    
    const vehicle = vehicles[vehicleIndex];
    const vehicleCapacity = parseFloat(vehicle.capacity) || 1000;
    
    if (totalLoad > vehicleCapacity) {
      console.warn(`⚠️ Cluster load (${totalLoad}kg) exceeds ${vehicle.vehicle_id} capacity (${vehicleCapacity}kg)`);
    }
    
    assignments.push({
      vehicle_id: vehicle.vehicle_id,
      vehicle_model: vehicle.model,
      driver_name: vehicle.driver_name,
      helper_name: vehicle.helper_name,
      orders: cluster.orders,
      total_load_kg: totalLoad,
      vehicle_capacity_kg: vehicleCapacity
    });
    
    vehicleIndex++;
  }
  
  return assignments;
}

app.get('/api/routing/health', async (req, res) => {
  try {
    const isHealthy = await checkPythonServiceHealth();
    res.json({
      python_service: isHealthy ? 'healthy' : 'unavailable',
      node_service: 'healthy'
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});
// GET all routes
app.get('/api/routes', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT 
        r.*,
        va.vehicle_id as assigned_vehicle_id,
        v.model as vehicle_model,
        d.name as driver_name,
        h.name as helper_name
      FROM routes r
      LEFT JOIN vehicle_assignments va ON r.id = va.route_id
      LEFT JOIN vehicles v ON va.vehicle_id = v.id
      LEFT JOIN drivers d ON v.driver_id = d.id
      LEFT JOIN helpers h ON v.helper_id = h.id
      ORDER BY r.created_at DESC
    `);
    
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching routes:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});
// POST /api/routes/optimize - Optimize delivery routes with DBSCAN clustering
app.post('/api/routes/optimize', async (req, res) => {
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');
    
    const { 
      orders, 
      vehicle_ids, 
      depot,
      epsilonKm = 5,
      minPoints = 1
    } = req.body;
    
    // Validate input
    if (!orders || !Array.isArray(orders) || orders.length === 0) {
      return res.status(400).json({ error: 'No orders provided' });
    }
    
    console.log(`\n${'='.repeat(70)}`);
    console.log(`ROUTE OPTIMIZATION REQUEST`);
    console.log(`${'='.repeat(70)}`);
    console.log(`Orders: ${orders.length}`);
    console.log(`DBSCAN params: epsilon=${epsilonKm}km, minPoints=${minPoints}`);
    
    // Step 1: Get available vehicles
    let availableVehicles;
    
    if (vehicle_ids && vehicle_ids.length > 0) {
      const vehicleQuery = await client.query(`
        SELECT 
          v.*,
          d.name as driver_name,
          h.name as helper_name
        FROM vehicles v
        LEFT JOIN drivers d ON v.driver_id = d.id
        LEFT JOIN helpers h ON v.helper_id = h.id
        WHERE v.vehicle_id = ANY($1) 
          AND v.is_available = true 
          AND LOWER(v.status) = 'active'
      `, [vehicle_ids]);
      
      availableVehicles = vehicleQuery.rows;
    } else {
      const vehicleQuery = await client.query(`
        SELECT 
          v.*,
          d.name as driver_name,
          h.name as helper_name
        FROM vehicles v
        LEFT JOIN drivers d ON v.driver_id = d.id
        LEFT JOIN helpers h ON v.helper_id = h.id
        WHERE v.is_available = true 
          AND LOWER(v.status) = 'active'
        ORDER BY v.vehicle_id
        LIMIT 20
      `);
      
      availableVehicles = vehicleQuery.rows;
    }
    
    if (availableVehicles.length === 0) {
      return res.status(400).json({ 
        error: 'No available vehicles found',
        details: 'Please ensure vehicles are marked as available and have Active status'
      });
    }
    
    console.log(`✅ Found ${availableVehicles.length} available vehicles`);
    
    // Step 2: Run DBSCAN clustering
    const clusterGroups = groupOrdersWithDBSCAN(orders, epsilonKm, minPoints);
    console.log(`✅ DBSCAN created ${clusterGroups.length} groups`);
    
    // Step 3: Assign vehicles to clusters
    const clustersWithVehicles = assignVehiclesToClusters(clusterGroups, availableVehicles);
    
    if (clustersWithVehicles.length === 0) {
      return res.status(400).json({
        error: 'No valid clusters created',
        details: 'Try adjusting DBSCAN parameters (epsilonKm, minPoints)'
      });
    }
    
    console.log(`✅ Assigned ${clustersWithVehicles.length} clusters to vehicles`);
    
    // Step 4: Format clusters for Python routing service
    const formattedClusters = clustersWithVehicles.map((cluster, index) => ({
      cluster_id: index,
      vehicle_id: cluster.vehicle_id,
      vehicle_model: cluster.vehicle_model,
      driver_name: cluster.driver_name,
      stops: cluster.orders.map((order, stopIndex) => ({
        stop_number: stopIndex + 1,
        latitude: parseFloat(order.latitude),
        longitude: parseFloat(order.longitude),
        service_time_minutes: parseInt(order.service_time_minutes || 15),
        address: order.address || order.customer_address || '',
        order_id: order.id || order.order_id
      }))
    }));
    
    // Step 5: Call Python routing service
    const depotCoords = depot || {
      latitude: 14.5378,
      longitude: 120.9983,
      name: 'Mober Pasay HQ'
    };
    
    const optimizationResult = await optimizeRoutesWithPython(
      formattedClusters, 
      depotCoords
    );
    
    console.log(`✅ Received ${optimizationResult.routes.length} optimized routes`);
    
   // Step 6: Save optimized routes to YOUR database schema
const savedRoutes = [];

for (const route of optimizationResult.routes) {
  // Get first and last stop for start/end locations
  const firstStop = route.segments?.[0]?.from || depotCoords.name;
  const lastStop = route.segments?.[route.segments.length - 1]?.to || depotCoords.name;
  
  // Create waypoints array in PostgreSQL format
  const waypointsArray = route.segments?.map(seg => seg.to) || [];
  
  // Insert route using YOUR schema
  const routeResult = await client.query(`
    INSERT INTO routes (
      route_name,
      start_location,
      end_location,
      waypoints,
      distance_km,
      estimated_duration,
      route_type,
      is_active,
      created_at,
      updated_at
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW(), NOW())
    RETURNING id
  `, [
    `Route ${route.vehicle_id} - ${new Date().toLocaleDateString()}`,
    firstStop,
    lastStop,
    waypointsArray,
    route.total_distance_km,
    Math.round(route.total_duration_minutes),
    'delivery',
    true
  ]);
  
  const routeId = routeResult.rows[0].id;
  
  // Find vehicle's internal numeric ID
  const vehicleInfo = availableVehicles.find(v => v.vehicle_id === route.vehicle_id);
  
  if (!vehicleInfo) {
    console.warn(`⚠️ Vehicle ${route.vehicle_id} not found, skipping assignment`);
    continue;
  }
  
  // Create vehicle assignment using internal vehicle.id (integer)
  await client.query(`
    INSERT INTO vehicle_assignments (
      vehicle_id,
      route_id,
      assigned_date,
      start_time,
      status,
      notes,
      created_at,
      updated_at
    ) VALUES ($1, $2, $3, $4, $5, $6, NOW(), NOW())
  `, [
    vehicleInfo.id,  // ← Changed: Use internal numeric ID, not vehicle_id string
    routeId,
    new Date().toISOString().split('T')[0],
    new Date().toISOString(),
    'assigned',
    `Optimized route - Saved ${route.savings_km?.toFixed(2) || 0} km (${route.savings_percent?.toFixed(1) || 0}%)`
  ]);
  
  // Update vehicle status using vehicle_id (string)
  await client.query(`
    UPDATE vehicles 
    SET is_available = false, 
        status = 'On Route',
        updated_at = NOW()
    WHERE vehicle_id = $1
  `, [route.vehicle_id]);
  
  savedRoutes.push({
    route_id: routeId,
    vehicle_id: route.vehicle_id,
    vehicle_internal_id: vehicleInfo.id,  // Added for reference
    vehicle_model: vehicleInfo?.model,
    driver_name: vehicleInfo?.driver_name,
    helper_name: vehicleInfo?.helper_name,
    route_name: `Route ${route.vehicle_id} - ${new Date().toLocaleDateString()}`,
    start_location: firstStop,
    end_location: lastStop,
    distance_km: route.total_distance_km,
    estimated_duration: route.total_duration_minutes,
    waypoints: waypointsArray,
    segments: route.segments,
    geometry: route.geometry,
    savings_km: route.savings_km || 0,
    savings_percent: route.savings_percent || 0
  });
}
    
    await client.query('COMMIT');
    
    console.log(`\n✅ OPTIMIZATION COMPLETE`);
    console.log(`   Routes saved: ${savedRoutes.length}`);
    console.log(`   Total distance: ${optimizationResult.summary.total_distance_km} km`);
    console.log(`${'='.repeat(70)}\n`);
    
    res.json({
      success: true,
      message: `${savedRoutes.length} routes optimized and saved`,
      clustering: {
        method: 'DBSCAN',
        epsilon_km: epsilonKm,
        min_points: minPoints,
        clusters_created: clusterGroups.length,
        vehicles_used: savedRoutes.length
      },
      routes: savedRoutes,
      summary: optimizationResult.summary
    });
    
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('❌ Route optimization error:', error);
    
    let errorMessage = 'Route optimization failed';
    let errorDetails = error.message;
    
    if (error.code === 'ECONNREFUSED') {
      errorMessage = 'Python routing service is not running';
      errorDetails = 'Please start: cd python_routing_service && python app.py';
    } else if (error.response?.status === 500) {
      errorMessage = 'Python routing service error';
      errorDetails = error.response.data?.message || 'Internal routing error';
    }
    
    res.status(500).json({ 
      error: errorMessage,
      details: errorDetails
    });
  } finally {
    client.release();
  }
});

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