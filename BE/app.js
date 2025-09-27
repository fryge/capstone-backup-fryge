const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3001;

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
// GET all orders
app.get('/api/orders', async (req, res) => {
  try {
    const result = await pool.query(`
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
      ORDER BY created_at DESC;
    `);
    res.json(result.rows);
  } catch (err) {
    console.error("Error fetching orders:", err);
    res.status(500).json({ error: "Internal server error" });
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
    vehicle_id,
    driver_id,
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
    vehicle_id, driver_id, status, latitude, longitude, load,
    created_at, updated_at
  ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 
            $9, $10, $11, $12, $13, $14, NOW(), NOW())
  RETURNING id;
`, [
  order_code, customer_ref, customer_location, barangay,
  delivery_date, delivery_window, service_type, priority,
  vehicle_id, driver_id, status, latitude, longitude, load
]);


    res.json({ success: true, id: result.rows[0].id });
  } catch (err) {
    console.error("Error creating order:", err);
    res.status(500).json({ error: "Failed to create order" });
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