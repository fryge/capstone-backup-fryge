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


const fs = require('fs');
const path = require('path');

// File-based cache with TTL (24 hours)
const CACHE_FILE = path.join(__dirname, 'cache', 'geometry-cache.json');
const CACHE_TTL = 24 * 60 * 60 * 1000; // 24 hours in ms

// Ensure cache directory exists
if (!fs.existsSync(path.dirname(CACHE_FILE))) {
  fs.mkdirSync(path.dirname(CACHE_FILE), { recursive: true });
}

// In-memory cache: route_id → { geometry: [...], timestamp: Date }
const routeGeometryCache = new Map();

// Load cache from file on startup
function loadCacheFromFile() {
  try {
    if (fs.existsSync(CACHE_FILE)) {
      const data = JSON.parse(fs.readFileSync(CACHE_FILE, 'utf-8'));
      const now = Date.now();
      Object.entries(data).forEach(([routeId, entry]) => {
        if (now - entry.timestamp < CACHE_TTL) {
          routeGeometryCache.set(routeId, {
            geometry: entry.geometry,
            timestamp: entry.timestamp
          });
          console.log(`Loaded cached geometry for ${routeId}`);
        }
      });
      console.log(`Loaded ${routeGeometryCache.size} routes from cache`);
    }
  } catch (err) {
    console.error('Failed to load cache:', err);
  }
}

// Save cache to file (debounced)
let saveTimeout;
function saveCacheToFile() {
  clearTimeout(saveTimeout);
  saveTimeout = setTimeout(() => {
    try {
      const data = {};
      routeGeometryCache.forEach((value, key) => {
        data[key] = {
          geometry: value.geometry,
          timestamp: value.timestamp
        };
      });
      fs.writeFileSync(CACHE_FILE, JSON.stringify(data, null, 2));
      console.log(`Saved ${routeGeometryCache.size} routes to cache file`);
    } catch (err) {
      console.error('Failed to save cache:', err);
    }
  }, 2000); // Debounce 2 seconds
}

// Load cache on startup
loadCacheFromFile();


// FIXED: Remove the coordinate scaling - Python service returns correct coordinates
// FIXED: Better normalization that preserves coordinates
function normalizeGeometry(geom) {
  if (!geom || !Array.isArray(geom)) {
    console.log('No geometry provided or not an array');
    return [];
  }

  console.log('=== NORMALIZE GEOMETRY DEBUG ===');
  console.log('Input geometry length:', geom.length);
  console.log('First 3 raw points:', geom.slice(0, 3));

  const normalized = geom
    .map((point, index) => {
      if (!Array.isArray(point) || point.length < 2) {
        console.log(`Point ${index}: Invalid structure`, point);
        return null;
      }

      // Parse coordinates
      let lng = parseFloat(point[0]) / 10;
      let lat = parseFloat(point[1]) / 10;

      // Check if parsing faileds
      if (isNaN(lng) || isNaN(lat)) {
        console.log(`Point ${index}: NaN coordinates`, point);
        return null;
      }

      // DEBUG: Log what we're working with
      console.log(`Point ${index}: raw=[${point[0]}, ${point[1]}], parsed=[${lng}, ${lat}]`);

      // Check if coordinates are already in correct scale
      // Philippines coordinates should be roughly:
      // Longitude: 116-127, Latitude: 4-21
      
      // If coordinates are very small (like 0.121), they need scaling
      if (Math.abs(lng) < 1 && Math.abs(lat) < 1) {
        console.log(`Point ${index}: Scaling up small coordinates`);
        lng = lng / 1000;
        lat = lat / 1000;
      }

      // Final validation for Philippines
      if (lng < 116 || lng > 127 || lat < 4 || lat > 21) {
        console.log(`Point ${index}: Outside Philippines bounds`, [lng, lat]);
        return null;
      }

      const result = [parseFloat(lng.toFixed(6)), parseFloat(lat.toFixed(6))];
      console.log(`Point ${index}: Final result`, result);
      return result;
    })
    .filter(point => point !== null);

  console.log('Normalization result:', {
    input: geom.length,
    output: normalized.length,
    sample: normalized.slice(0, 3)
  });
  console.log('=== END NORMALIZE GEOMETRY DEBUG ===');

  return normalized;
}



////////////DASHBOARDD
// Dashboard metrics endpoint
app.get('/api/metrics/dashboard', async (req, res) => {
  try {
    // Calculate today's and yesterday's dates
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    
    const todayStr = today.toISOString().split('T')[0];
    const yesterdayStr = yesterday.toISOString().split('T')[0];

    console.log('Fetching metrics for:', { today: todayStr, yesterday: yesterdayStr });

    // 1. Active Routes - count routes where route_date is today/yesterday
    const activeRoutesToday = await pool.query(
      'SELECT COUNT(*) as count FROM routes WHERE route_date = $1',
      [todayStr]
    );
    
    const activeRoutesYesterday = await pool.query(
      'SELECT COUNT(*) as count FROM routes WHERE route_date = $1',
      [yesterdayStr]
    );

    // 2. Pending Orders - count orders where status = 'pending' and created_at dates
    const pendingOrdersToday = await pool.query(
      'SELECT COUNT(*) as count FROM orders WHERE status = $1 AND DATE(created_at) = $2',
      ['pending', todayStr]
    );
    
    const pendingOrdersYesterday = await pool.query(
      'SELECT COUNT(*) as count FROM orders WHERE status = $1 AND DATE(created_at) = $2',
      ['pending', yesterdayStr]
    );

    // 3. Vehicles Utilized - count distinct vehicle_ids from orders
    const vehiclesUtilizedToday = await pool.query(
      'SELECT COUNT(DISTINCT vehicle_id) as count FROM orders WHERE DATE(created_at) = $1 AND vehicle_id IS NOT NULL',
      [todayStr]
    );
    
    const vehiclesUtilizedYesterday = await pool.query(
      'SELECT COUNT(DISTINCT vehicle_id) as count FROM orders WHERE DATE(created_at) = $1 AND vehicle_id IS NOT NULL',
      [yesterdayStr]
    );

    // Get total vehicles count
    const totalVehicles = await pool.query(
      'SELECT COUNT(*) as count FROM vehicles WHERE status = $1',
      ['Active']
    );

    // 4. Average Stops - from route_stops table
    const averageStopsToday = await pool.query(`
      SELECT COALESCE(AVG(stop_count), 0) as avg_stops 
      FROM (
        SELECT route_id, COUNT(*) as stop_count 
        FROM route_stops 
        WHERE DATE(created_at) = $1 
        GROUP BY route_id
      ) as route_stop_counts
    `, [todayStr]);
    
    const averageStopsYesterday = await pool.query(`
      SELECT COALESCE(AVG(stop_count), 0) as avg_stops 
      FROM (
        SELECT route_id, COUNT(*) as stop_count 
        FROM route_stops 
        WHERE DATE(created_at) = $1 
        GROUP BY route_id
      ) as route_stop_counts
    `, [yesterdayStr]);

    // Helper function to calculate percentage change
    const calculatePercentageChange = (todayVal, yesterdayVal) => {
      if (yesterdayVal === 0) return todayVal > 0 ? 100 : 0;
      return Number(((todayVal - yesterdayVal) / yesterdayVal * 100).toFixed(1));
    };

    // Extract values from query results
    const activeRoutesTodayCount = parseInt(activeRoutesToday.rows[0]?.count || 0);
    const activeRoutesYesterdayCount = parseInt(activeRoutesYesterday.rows[0]?.count || 0);
    
    const pendingOrdersTodayCount = parseInt(pendingOrdersToday.rows[0]?.count || 0);
    const pendingOrdersYesterdayCount = parseInt(pendingOrdersYesterday.rows[0]?.count || 0);
    
    const vehiclesUtilizedTodayCount = parseInt(vehiclesUtilizedToday.rows[0]?.count || 0);
    const vehiclesUtilizedYesterdayCount = parseInt(vehiclesUtilizedYesterday.rows[0]?.count || 0);
    const totalVehiclesCount = parseInt(totalVehicles.rows[0]?.count || 0);
    
    const averageStopsTodayCount = parseFloat(averageStopsToday.rows[0]?.avg_stops || 0);
    const averageStopsYesterdayCount = parseFloat(averageStopsYesterday.rows[0]?.avg_stops || 0);

    // Calculate percentage changes
    const metrics = {
      activeRoutes: {
        today: activeRoutesTodayCount,
        yesterday: activeRoutesYesterdayCount,
        percentage_change: calculatePercentageChange(activeRoutesTodayCount, activeRoutesYesterdayCount)
      },
      pendingOrders: {
        today: pendingOrdersTodayCount,
        yesterday: pendingOrdersYesterdayCount,
        percentage_change: calculatePercentageChange(pendingOrdersTodayCount, pendingOrdersYesterdayCount)
      },
      vehiclesUtilized: {
        today: vehiclesUtilizedTodayCount,
        total: totalVehiclesCount,
        yesterday: vehiclesUtilizedYesterdayCount,
        percentage_change: calculatePercentageChange(vehiclesUtilizedTodayCount, vehiclesUtilizedYesterdayCount)
      },
      averageStops: {
        today: averageStopsTodayCount,
        yesterday: averageStopsYesterdayCount,
        percentage_change: calculatePercentageChange(averageStopsTodayCount, averageStopsYesterdayCount)
      }
    };

    console.log('Dashboard metrics calculated:', metrics);
    res.json(metrics);

  } catch (error) {
    console.error('Error fetching dashboard metrics:', error);
    res.status(500).json({ 
      error: 'Failed to fetch dashboard metrics',
      details: error.message 
    });
  }
});


// Add to your backend routes
app.get('/api/routes', async (req, res) => {
  try {
    const { date } = req.query;
    
    let query = `
      SELECT 
        r.*,
        COALESCE(rs_counts.order_count, 0) AS number_of_orders,
        COALESCE(rs_cities.cities, ARRAY[]::text[]) AS locations
      FROM routes r
      LEFT JOIN (
        SELECT route_id, COUNT(*) AS order_count
        FROM route_stops
        GROUP BY route_id
      ) rs_counts ON rs_counts.route_id = r.route_id
      LEFT JOIN (
        SELECT route_id, ARRAY_AGG(DISTINCT city) AS cities
        FROM route_stops
        GROUP BY route_id
      ) rs_cities ON rs_cities.route_id = r.route_id
    `;
    
    const queryParams = [];
    
    if (date) {
      query += ' WHERE r.route_date = $1';
      queryParams.push(date);
    }
    
    query += ' ORDER BY r.created_at DESC';
    
    const result = await pool.query(query, queryParams);
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching routes:', error);
    res.status(500).json({ error: 'Failed to fetch routes' });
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
// PUT update vehicle - UPDATED VERSION
app.put('/api/vehicles/:id', async (req, res) => {
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');
    
    const { id } = req.params;
    const updates = req.body;
    
    console.log('UPDATE request for vehicle:', id);
    console.log('Update data:', updates);
    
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
    
    // Field mapping - include the fields we want to update
    const fieldMapping = {
      registration: 'registration',
      model: 'model', 
      make: 'make',
      // Add other fields if needed
      status: 'status',
      isAvailable: 'is_available',
    };
    
    Object.keys(updates).forEach(key => {
      if (fieldMapping[key] && updates[key] !== undefined && updates[key] !== null) {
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
    
    console.log('Executing query:', updateQuery);
    console.log('With values:', values);
    
    const result = await client.query(updateQuery, values);
    
    await client.query('COMMIT');
    
    const updatedVehicle = result.rows[0];
    
    // Return the updated vehicle in the expected format
    const response = {
      id: updatedVehicle.vehicle_id,
      registration: updatedVehicle.registration,
      type: updatedVehicle.vehicle_type,
      model: updatedVehicle.model,
      make: updatedVehicle.make,
      status: updatedVehicle.status,
      isAvailable: updatedVehicle.is_available,
      batteryCapacity: updatedVehicle.battery_capacity,
      loadCapacity: updatedVehicle.load_capacity,
      maxRange: updatedVehicle.max_range,
      currentLocation: updatedVehicle.current_location,
      createdAt: updatedVehicle.created_at,
      updatedAt: updatedVehicle.updated_at
    };
    
    console.log('Update successful:', response);
    res.json(response);
    
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error updating vehicle:', error);
    res.status(500).json({ error: 'Internal server error', details: error.message });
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

//FOR CANCEL ORDER
// PUT update order status
app.put('/api/orders/:id', async (req, res) => {
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');
    
    const { id } = req.params;
    const { status } = req.body;
    
    console.log('UPDATE request for order:', id);
    console.log('New status:', status);
    
    // Check if order exists
    const existingOrder = await client.query(
      'SELECT * FROM orders WHERE id = $1',
      [id]
    );
    
    if (existingOrder.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Order not found' });
    }
    
    // Update order status
    const updateQuery = `
      UPDATE orders 
      SET status = $1, updated_at = NOW()
      WHERE id = $2
      RETURNING *
    `;
    
    const result = await client.query(updateQuery, [status, id]);
    await client.query('COMMIT');
    
    const updatedOrder = result.rows[0];
    
    // Return the updated order
    res.json(updatedOrder);
    
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error updating order:', error);
    res.status(500).json({ error: 'Internal server error' });
  } finally {
    client.release();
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




// ROUTE API display routes

// GET routes with number of orders and cities



// ✅ GET all routes with number of orders + city list
app.get("/api/routes", async (req, res) => {
  try {
    const query = `
      SELECT 
        r.*,
        COALESCE(rs_counts.order_count, 0) AS number_of_orders,
        COALESCE(rs_cities.cities, ARRAY[]::text[]) AS locations
      FROM routes r
      LEFT JOIN (
        SELECT route_id, COUNT(*) AS order_count
        FROM route_stops
        GROUP BY route_id
      ) rs_counts ON rs_counts.route_id = r.route_id
      LEFT JOIN (
        SELECT route_id, ARRAY_AGG(DISTINCT city) AS cities
        FROM route_stops
        GROUP BY route_id
      ) rs_cities ON rs_cities.route_id = r.route_id
      ORDER BY r.created_at DESC;
    `;

    const result = await pool.query(query);
    return res.json(result.rows);
  } catch (err) {
    console.error("❌ Error fetching routes:", err);
    return res.status(500).json({ error: "Failed to fetch routes" });
  }
});






//for ROUTE SIMMMMMMMMMMMM
// ===== PUT THIS AT THE TOP WITH YOUR OTHER FUNCTIONS =====

// Utility function to calculate energy usage
function calculateEnergyUsage(distanceKm) {
    return distanceKm * 0.2; // EV uses ~0.2 kWh/km
}

// Function to update existing tables with optimization results
// Function to update existing tables with optimization results
// Function to update existing tables with optimization results
async function updateExistingTablesWithOptimization(client, optimizedRoutes) {
  for (const route of optimizedRoutes) {
    try {

            console.log(`🔄 Updating route ${route.route_id} with ${route.optimized_stops?.length || 0} stops`);
      
      // DEBUG: LOG WHAT PYTHON SENT
      console.log(`📊 PYTHON DATA FOR ROUTE ${route.route_id}:`);
      console.log(`  Total: ${route.total_distance_km} km, ${route.total_duration_minutes} min`);

      if (route.optimized_stops) {
        route.optimized_stops.forEach((stop, index) => {
          console.log(`  Stop ${stop.stop_order}: ${stop.estimated_distance_km} km, ${stop.estimated_time_min} min`);
        });
      }

      // 1. Update routes table with optimized metrics (REMOVED simulation_complete)
      await client.query(
        `UPDATE routes 
         SET total_distance_km = $1,
             total_estimated_time_min = $2,
             total_energy_used_kwh = $3,
             updated_at = NOW()
         WHERE route_id = $4`,
        [
          route.total_distance_km,
          route.total_duration_minutes,
          calculateEnergyUsage(route.total_distance_km),
          route.route_id
        ]
      );

      // 2. Update route_stops with optimized order and distances
      if (route.optimized_stops && route.optimized_stops.length > 0) {
        for (const stop of route.optimized_stops) {
await client.query(
  `UPDATE route_stops 
   SET stop_order = $1,
       estimated_distance_km = $2,
       estimated_time_min = $3,
       estimated_energy_used_kwh = $4,
       updated_at = NOW()
   WHERE ctid IN (
     SELECT ctid FROM route_stops
     WHERE route_id = $5
       AND stop_order IS NULL
       AND ABS(latitude - $6) < 0.001
       AND ABS(longitude - $7) < 0.001
     LIMIT 1
   )`,
  [
    stop.stop_order,
    stop.estimated_distance_km || 0,
    stop.estimated_time_min || 0,
    calculateEnergyUsage(stop.estimated_distance_km || 0),
    route.route_id,
    stop.latitude,
    stop.longitude
  ]
);

        }
      }

      console.log(`✅ Updated route ${route.route_id} with optimization data`);
    } catch (error) {
      console.error(`❌ Error updating route ${route.route_id}:`, error.message);
    }
  }
}
// ===== THEN PUT THIS WITH YOUR OTHER ROUTES =====

// Get route details with simulation data from existing tables
// Get route details with simulation data from existing tables
// Get route details with simulation data from existing tables

// In your /api/routes/:routeId/details endpoint - FIXED VERSION
app.get('/api/routes/:routeId/details', async (req, res) => {
  const { routeId } = req.params;
  
  try {
    const client = await pool.connect();
    
    // 1. Get route + stops
    const routeResult = await client.query(
      `SELECT * FROM routes WHERE route_id = $1`,
      [routeId]
    );
    
    const stopsResult = await client.query(
      `SELECT * FROM route_stops
       WHERE route_id = $1
       ORDER BY stop_order ASC NULLS LAST, created_at ASC`,
      [routeId]
    );
    
    client.release();
    
    if (routeResult.rows.length === 0) {
      return res.status(404).json({ error: 'Route not found' });
    }
    
    const route = routeResult.rows[0];
    const stops = stopsResult.rows;
    
    // 2. Check if optimization is complete
    const hasOptimizationData = route.total_distance_km !== null &&
                                route.total_estimated_time_min !== null;

    // 3. Get geometry - FIXED: Always normalize the geometry
    const cached = routeGeometryCache.get(routeId);
    let finalGeometry = [];
    
    if (cached && cached.geometry.length > 0) {
      console.log(`Using cached geometry for ${routeId}: ${cached.geometry.length} points`);
      finalGeometry = cached.geometry;
    } else if (route.geometry && route.geometry.length > 0) {
      console.log(`Normalizing geometry from DB for ${routeId}: ${route.geometry.length} points`);
      finalGeometry = normalizeGeometry(route.geometry);
    } else {
      // Fallback: create geometry from stops
      console.log(`Creating fallback geometry from stops for ${routeId}`);
      finalGeometry = stops
        .filter(s => s.longitude != null && s.latitude != null)
        .map(s => {
          let lng = Number(s.longitude);
          let lat = Number(s.latitude);
          
          // Ensure coordinates are in correct scale
          if (Math.abs(lng) < 1 && Math.abs(lat) < 1) {
            lng = lng / 1000;
            lat = lat / 1000;
          }
          
          return [parseFloat(lng.toFixed(6)), parseFloat(lat.toFixed(6))];
        })
        .filter(p => p[0] >= 116 && p[0] <= 127 && p[1] >= 4 && p[1] <= 21); // Philippines bounds
    }
    
    console.log(`Final geometry for ${routeId}: ${finalGeometry.length} points`);
    
    const response = {
      route_id: route.route_id,
      vehicle_id: route.vehicle_id,
      total_distance_km: route.total_distance_km,
      total_duration_minutes: route.total_estimated_time_min,
      total_estimated_time_min: route.total_estimated_time_min,
      total_energy_used_kwh: route.total_energy_used_kwh,
      route_date: route.route_date,
      route_name: route.route_name,
      total_stops: route.total_stops,
      simulation_complete: hasOptimizationData,
      optimized_stops: stops.map((stop, i) => ({
        stop_number: stop.stop_order || (i + 1),
        latitude: stop.latitude,
        longitude: stop.longitude,
        address: stop.address_line,
        city: stop.city,
        estimated_service_time: 15,
        estimated_distance_km: stop.estimated_distance_km,
        estimated_time_min: stop.estimated_time_min
      })),
      geometry: finalGeometry, // Use the properly processed geometry
      message: hasOptimizationData 
        ? "Optimized route ready" 
        : "Route created, simulation pending"
    };
    
    res.json(response);
    
  } catch (error) {
    console.error('Error fetching route details:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});


// ADD THIS DEBUG ENDPOINT to see raw geometry data
app.get('/api/debug/route-geometry/:routeId', async (req, res) => {
  const { routeId } = req.params;
  
  try {
    const client = await pool.connect();
    
    // 1. Get route from database
    const routeResult = await client.query(
      `SELECT * FROM routes WHERE route_id = $1`,
      [routeId]
    );
    
    // 2. Get cached geometry
    const cached = routeGeometryCache.get(routeId);
    
    // 3. Get stops for fallback
    const stopsResult = await client.query(
      `SELECT * FROM route_stops WHERE route_id = $1 ORDER BY stop_order ASC`,
      [routeId]
    );
    
    client.release();
    
    if (routeResult.rows.length === 0) {
      return res.status(404).json({ error: 'Route not found' });
    }
    
    const route = routeResult.rows[0];
    const stops = stopsResult.rows;
    
    // Test normalization with the actual geometry
    const rawGeometry = route.geometry || [];
    const normalizedGeometry = normalizeGeometry(rawGeometry);
    
    res.json({
      route_id: routeId,
      has_cached_geometry: !!cached,
      cached_geometry_points: cached ? cached.geometry.length : 0,
      raw_geometry_from_db: {
        exists: !!route.geometry,
        points: route.geometry ? route.geometry.length : 0,
        sample: route.geometry ? route.geometry.slice(0, 3) : []
      },
      normalization_test: {
        input_points: rawGeometry.length,
        output_points: normalizedGeometry.length,
        sample_input: rawGeometry.slice(0, 3),
        sample_output: normalizedGeometry.slice(0, 3),
        filtered_out: rawGeometry.length - normalizedGeometry.length
      },
      stops_data: {
        count: stops.length,
        sample: stops.slice(0, 3).map(s => ({
          stop_order: s.stop_order,
          latitude: s.latitude,
          longitude: s.longitude,
          address: s.address_line
        }))
      }
    });
    
  } catch (error) {
    console.error('Debug endpoint error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});


//// CLUSTERING
//// CLUSTERING
const { DBSCAN } = require("density-clustering");

// Haversine distance in km
function haversine(lat1, lon1, lat2, lon2) {
  const toRad = (x) => (x * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

// Generate next route_id
async function getNextRouteId(client) {
  const result = await client.query(`
    SELECT route_id FROM routes ORDER BY route_id DESC LIMIT 1
  `);
  if (result.rows.length === 0) return "R001";
  const last = result.rows[0].route_id;
  const nextNum = parseInt(last.replace("R", ""), 10) + 1;
  return "R" + nextNum.toString().padStart(3, "0");
}

// MAIN ENDPOINT
app.post("/api/routing/cluster", async (req, res) => {
  // Clear old geometry before new clustering
  const now = Date.now();
  let clearedCount = 0;
  
  routeGeometryCache.forEach((value, key) => {
    if (now - value.timestamp > CACHE_TTL) {
      routeGeometryCache.delete(key);
      clearedCount++;
    }
  });
  
  if (clearedCount > 0) {
    console.log(`🧹 Cleared ${clearedCount} expired cache entries`);
    saveCacheToFile();
  }
  

  const { selectedOrderIds } = req.body;

  if (!selectedOrderIds || selectedOrderIds.length === 0) {
    return res.status(400).json({ error: "No orders selected" });
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // 1. Fetch pending orders
    const orderRes = await client.query(
      `SELECT * FROM orders WHERE id = ANY($1) AND status = 'pending'`,
      [selectedOrderIds]
    );
    const orders = orderRes.rows;
    if (orders.length === 0) {
      await client.query("ROLLBACK");
      return res.json({ message: "No pending orders" });
    }

    // 2. Fetch active vehicles
    const vehicleRes = await client.query(`
      SELECT * FROM vehicles WHERE status = 'Active' ORDER BY load_capacity DESC
    `);
    const vehicles = vehicleRes.rows;
    if (vehicles.length === 0) {
      await client.query("ROLLBACK");
      return res.status(400).json({ error: "No available vehicles" });
    }

    const usedVehicleIds = new Set();
    const assignments = [];

    console.log(`\n=== PROCESSING ${orders.length} ORDERS ===`);

    // === SIMPLIFIED: GROUP BY CITY FIRST (IGNORE TIME SLOTS INITIALLY) ===
    const cityGroups = {};
    for (const o of orders) {
      const cityKey = (o.city || 'unknown').trim().toLowerCase();
      if (!cityGroups[cityKey]) cityGroups[cityKey] = [];
      cityGroups[cityKey].push(o);
    }

    console.log(`Cities found: ${Object.keys(cityGroups).join(', ')}`);

    // === CREATE ONE CLUSTER PER CITY ===
// === CREATE ONE CLUSTER PER CITY ===
let finalClusters = [];

for (const [city, cityOrders] of Object.entries(cityGroups)) {
  console.log(`City: ${city}, Orders: ${cityOrders.length}`);
  
  // 🚨 FIX: Skip DBSCAN for small groups in same city
  // If all orders are in same city and won't exceed vehicle capacity, keep as one cluster
  if (cityOrders.length <= 5) { // Adjust this number as needed
    console.log(`✅ Keeping ${cityOrders.length} orders in ${city} as single cluster`);
    finalClusters.push([...cityOrders]);
  } else {
    // Only run DBSCAN for large groups in same city
    console.log(`🔍 Large group in ${city}, running DBSCAN on ${cityOrders.length} orders`);
    
    // Your existing DBSCAN code here for large groups
    const coordinates = cityOrders.map(o => [o.latitude, o.longitude]);
    const dbscan = new DBSCAN();
    const clusters = dbscan.run(coordinates, eps, minPoints, haversine);
    
    clusters.forEach(clusterIndices => {
      const clusterOrders = clusterIndices.map(idx => cityOrders[idx]);
      finalClusters.push(clusterOrders);
    });
  }
}

    console.log(`Initial clusters by city: ${finalClusters.length}`);

    // === NOW SPLIT CLUSTERS BY SCHEDULE CONSTRAINTS ===
    const scheduleCompliantClusters = [];

    for (const cluster of finalClusters) {
      if (cluster.length === 0) continue;

      // Group by delivery date + time slot within this city cluster
      const scheduleGroups = {};
      for (const o of cluster) {
        const key = `${o.delivery_date}|${o.time_slot || 'all_day'}`;
        if (!scheduleGroups[key]) scheduleGroups[key] = [];
        scheduleGroups[key].push(o);
      }

      console.log(`City: ${cluster[0].city}, Schedule groups: ${Object.keys(scheduleGroups).length}`);

      // If all orders have same schedule, keep as one cluster
      if (Object.keys(scheduleGroups).length === 1) {
        scheduleCompliantClusters.push(cluster);
      } else {
        // Split by schedule
        for (const scheduleKey of Object.keys(scheduleGroups)) {
          const scheduleOrders = scheduleGroups[scheduleKey];
          if (scheduleOrders.length > 0) {
            scheduleCompliantClusters.push(scheduleOrders);
          }
        }
      }
    }

    console.log(`After schedule splitting: ${scheduleCompliantClusters.length} clusters`);

    // === MERGE SMALL CLUSTERS WITH SAME SCHEDULE ===
    const optimizedClusters = [];
    const used = new Set();

    for (let i = 0; i < scheduleCompliantClusters.length; i++) {
      if (used.has(i)) continue;

      const currentCluster = [...scheduleCompliantClusters[i]];
      used.add(i);
      
      const currentSchedule = `${currentCluster[0].delivery_date}|${currentCluster[0].time_slot || 'all_day'}`;
      const currentCity = currentCluster[0].city?.trim().toLowerCase() || 'unknown';

      // Try to merge with other small clusters that have same schedule
      if (currentCluster.length <= 2) {
        for (let j = i + 1; j < scheduleCompliantClusters.length; j++) {
          if (used.has(j)) continue;

          const targetCluster = scheduleCompliantClusters[j];
          const targetSchedule = `${targetCluster[0].delivery_date}|${targetCluster[0].time_slot || 'all_day'}`;
          const targetCity = targetCluster[0].city?.trim().toLowerCase() || 'unknown';

          // Only merge if same schedule AND nearby cities
          if (currentSchedule === targetSchedule) {
            // Calculate approximate distance between clusters
            const center1 = getClusterCenter(currentCluster);
            const center2 = getClusterCenter(targetCluster);
            const distance = haversine(center1.lat, center1.lng, center2.lat, center2.lng);

            // Merge if clusters are close (within 15km) and total load fits in a vehicle
            const totalLoad = currentCluster.reduce((sum, o) => sum + o.load_kg, 0) + 
                             targetCluster.reduce((sum, o) => sum + o.load_kg, 0);
            
            const canCarry = vehicles.some(v => totalLoad <= v.load_capacity);

            if (distance <= 15 && canCarry) {
              currentCluster.push(...targetCluster);
              used.add(j);
              console.log(`Merged ${currentCity} with ${targetCity} (distance: ${distance.toFixed(2)}km, schedule: ${currentSchedule})`);
            }
          }
        }
      }

      optimizedClusters.push(currentCluster);
    }

    // Add any unused clusters
    for (let i = 0; i < scheduleCompliantClusters.length; i++) {
      if (!used.has(i)) {
        optimizedClusters.push(scheduleCompliantClusters[i]);
      }
    }

    finalClusters = optimizedClusters;

    // === LOG FINAL CLUSTERS ===
    console.log(`\n=== FINAL CLUSTER ASSIGNMENT ===`);
    console.log(`Total clusters: ${finalClusters.length}`);
    finalClusters.forEach((c, i) => {
      const cities = [...new Set(c.map(o => o.city))].join(', ');
      const totalKg = c.reduce((s, o) => s + o.load_kg, 0);
      const schedule = `${c[0].delivery_date} | ${c[0].time_slot || 'all_day'}`;
      console.log(`  Cluster ${i + 1}: ${c.length} stops | ${totalKg}kg | Cities: ${cities} | Schedule: ${schedule}`);
    });

    // === ASSIGN TO VEHICLES ===
    // Sort clusters by total load (descending) to assign heavier clusters first
    const sortedClusters = [...finalClusters].sort((a, b) => {
      const loadA = a.reduce((sum, o) => sum + o.load_kg, 0);
      const loadB = b.reduce((sum, o) => sum + o.load_kg, 0);
      return loadB - loadA;
    });

    for (const cluster of sortedClusters) {
      const clusterLoad = cluster.reduce((sum, o) => sum + o.load_kg, 0);
      
      // Find the smallest vehicle that can handle the entire cluster
      let selectedVehicle = null;
      const availableVehicles = vehicles
        .filter(v => !usedVehicleIds.has(v.vehicle_id))
        .sort((a, b) => a.load_capacity - b.load_capacity); // smallest first
      
      for (const vehicle of availableVehicles) {
        if (clusterLoad <= vehicle.load_capacity) {
          selectedVehicle = vehicle;
          break;
        }
      }
      
      if (selectedVehicle) {
        // Assign entire cluster to the selected vehicle
        await createRouteAndAssign(client, selectedVehicle, cluster, usedVehicleIds, assignments);
      } else {
        // Split cluster if no single vehicle can carry it all
        let remainingOrders = [...cluster].sort((a, b) => b.load_kg - a.load_kg);
        
        while (remainingOrders.length > 0) {
          const available = vehicles
            .filter(v => !usedVehicleIds.has(v.vehicle_id))
            .sort((a, b) => b.load_capacity - a.load_capacity); // largest first

          if (available.length === 0) throw new Error("No vehicles left");

          let vehicle = null;
          let batch = [];
          let batchLoad = 0;

          for (const v of available) {
            const temp = [];
            let load = 0;

            for (const o of remainingOrders) {
              if (load + o.load_kg <= v.load_capacity) {
                load += o.load_kg;
                temp.push(o);
              }
            }

            if (temp.length > 0) {
              vehicle = v;
              batch = temp;
              batchLoad = load;
              break;
            }
          }

          if (!vehicle) {
            throw new Error(`No vehicle can carry heaviest order: ${Math.max(...remainingOrders.map(o => o.load_kg))}kg`);
          }

          // Remove assigned orders
          remainingOrders = remainingOrders.filter(o => !batch.some(b => b.id === o.id));
          await createRouteAndAssign(client, vehicle, batch, usedVehicleIds, assignments);
        }
      }
    }

    // === PYTHON OPTIMIZER ===
// === PYTHON OPTIMIZER ===
    // === PYTHON OPTIMIZER ===
let optimizationResult = null;
if (assignments.length > 0) {
  try {
    console.log('🔄 Starting route simulation...');
    
    // Prepare data for Python optimization - FIXED FORMAT
    const optimizationRequests = [];
    
    // Define depot coordinates
    const DEPOT_COORD = {
      lat: 14.5328302,
      lng: 120.9824917,
      address: 'Mober Depot',
      city: 'Manila'
    };

    for (const assignment of assignments) {
      // Convert orders to coordinates format expected by Python service
      const coordinates = assignment.orders.map(order => ({
        lat: order.latitude,
        lng: order.longitude,
        address: order.address_line || `${order.barangay}, ${order.city}`,
        city: order.city || 'Unknown'
      }));
    
      
  // ADD DEPOT AS STARTING POINT for each route
  const coordinatesWithDepot = [DEPOT_COORD, ...coordinates];

      optimizationRequests.push({
        route_id: assignment.routeId,
        vehicle_id: assignment.vehicleId,
        coordinates: coordinatesWithDepot
      });
    }

    // Call Python optimization API for each route
    const optimizationPromises = optimizationRequests.map(async (request) => {
      try {
        console.log(`🚗 Optimizing route ${request.route_id} with ${request.coordinates.length} stops...`);
        
        const pythonUrl = 'http://localhost:5000/optimize-routes';
        console.log(`📡 Calling Python service at: ${pythonUrl}`);
        
        const pythonResponse = await fetch(pythonUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            coordinates: request.coordinates
          }),
          timeout: 30000 // 30 second timeout
        });

        if (!pythonResponse.ok) {
          const errorText = await pythonResponse.text();
          console.error(`❌ Python API error ${pythonResponse.status}:`, errorText);
          throw new Error(`Python API error: ${pythonResponse.status} - ${errorText}`);
        }

        const result = await pythonResponse.json();
        
        if (result.simulation_complete) {
          console.log(`✅ Route ${request.route_id} optimized: ${result.total_distance_km}km, ${result.total_duration_minutes}min`);
          return {
            route_id: request.route_id,
            vehicle_id: request.vehicle_id,
            ...result
          };
        } else {
          console.error(`❌ Python optimization failed:`, result.error);
          throw new Error(result.error || 'Optimization failed');
        }
      } catch (error) {
        console.error(`❌ Route ${request.route_id} optimization failed:`, error.message);
        // Return fallback data without affecting the main flow
        return createFallbackRoute(request);
      }
    });

    // Wait for all optimizations to complete
    const optimizationResults = await Promise.allSettled(optimizationPromises);
    
    // Process successful optimizations
   // Process successful optimizations
const successfulOptimizations = optimizationResults
  .filter(result => result.status === 'fulfilled')
  .map(result => result.value);

console.log(`Optimized ${successfulOptimizations.length}/${assignments.length} routes optimized successfully`);

// === CACHE GEOMETRY TO FILE (24H TTL) ===
successfulOptimizations.forEach(opt => {
  if (opt.geometry && opt.geometry.length > 0) {
    const normalized = normalizeGeometry(opt.geometry);
    routeGeometryCache.set(opt.route_id, {
      geometry: normalized,
      timestamp: Date.now()
    });
    console.log(`Cached normalized geometry for ${opt.route_id}: ${normalized.length} points`);
    saveCacheToFile();
  }
});
    // Update existing tables with optimized results
    if (successfulOptimizations.length > 0) {
      await updateExistingTablesWithOptimization(client, successfulOptimizations);
      
      // Update assignments with optimized data - FIXED: Ensure geometry is included
 // Update assignments with optimized data
assignments.forEach(assignment => {
  const optimizedRoute = successfulOptimizations.find(
    r => r.route_id === assignment.routeId
  );
  if (optimizedRoute) {
    assignment.optimizedDistance = optimizedRoute.total_distance_km;
    assignment.optimizedTime = optimizedRoute.total_duration_minutes;
    assignment.optimizedStops = optimizedRoute.optimized_stops || fallbackStops; // add this
    assignment.optimizedStops = optimizedRoute.optimized_stops;

    // Use global normalizeGeometry (defined at top)
    assignment.geometry = normalizeGeometry(optimizedRoute.geometry || []) || [];
    console.log(`Normalized geometry for ${assignment.routeId}: ${assignment.geometry.length} valid points`);
  }
});
    }

    optimizationResult = {
      status: 'success',
      routes: successfulOptimizations,
      summary: {
        total_routes: successfulOptimizations.length,
        total_distance_km: successfulOptimizations.reduce((sum, r) => sum + (r.total_distance_km || 0), 0),
        total_duration_minutes: successfulOptimizations.reduce((sum, r) => sum + (r.total_duration_minutes || 0), 0)
      }
    };

  } catch (error) {
    console.warn('⚠️ Route simulation failed, but routes were created:', error.message);
    // Continue even if simulation fails - routes are still created
    optimizationResult = {
      status: 'partial_success',
      message: 'Routes created but optimization failed: ' + error.message
    };
  }
}

await client.query("COMMIT");

// ✅ SEND RESPONSE BACK TO FRONTEND WITH GEOMETRY - FIXED VERSION
const responseData = {
  success: true,
assignments: assignments.map(assignment => {
  const optimized = optimizationResult?.routes?.find(r => r.route_id === assignment.routeId);
  
  // Build fallback stops if Python didn't provide
  const fallbackStops = assignment.orders.map((order, i) => ({
    stop_number: i + 1,
    latitude: order.latitude,
    longitude: order.longitude,
    address: order.address_line || `${order.barangay}, ${order.city}`,
    city: order.city || 'Unknown',
    estimated_service_time: 15,
    estimated_distance_km: 0,
    estimated_time_min: 0
  }));

  return {
    routeId: assignment.routeId,
    vehicleId: assignment.vehicleId,
    totalStops: assignment.totalStops,
    optimizedDistance: optimized?.total_distance_km || assignment.optimizedDistance,
    optimizedTime: optimized?.total_duration_minutes || assignment.optimizedTime,
    optimizedStops: optimized?.optimized_stops || assignment.optimizedStops || fallbackStops,
    orders: assignment.orders,
    geometry: optimized?.geometry || assignment.geometry || [],
  };
}),
  simulation: optimizationResult ? {
    status: optimizationResult.status,
    message: optimizationResult.message,
    ...optimizationResult.summary
  } : null,
  message: `Successfully created ${assignments.length} route(s) with optimization`
};

console.log(`🗺️ Sending geometry data to frontend:`, 
  responseData.assignments.map(a => ({
    route: a.routeId, 
    geometryPoints: a.geometry?.length || 0 
  }))
);

res.json(responseData);
    



  } catch (err) {
    await client.query("ROLLBACK");
    console.error("Routing failed:", err);
    res.status(500).json({ error: err.message });
  } finally {
    client.release();
  }
});

// Helper function to create route and assign orders
// === COORDINATE NORMALIZATION ===

async function createRouteAndAssign(client, vehicle, orders, usedVehicleIds, assignments) {
  usedVehicleIds.add(vehicle.vehicle_id);

  // Create route
  const routeId = await getNextRouteId(client);
  await client.query(
    `INSERT INTO routes 
      (route_id, route_name, route_date, total_stops,
       total_distance_km, total_estimated_time_min, total_energy_used_kwh,
       vehicle_id, created_at, updated_at)
     VALUES ($1, $2, $3, $4, NULL, NULL, NULL, $5, NOW(), NOW())`,
    [routeId, `Route ${routeId}`, orders[0].delivery_date, orders.length, vehicle.vehicle_id]
  );

  // Create route stops
  for (const order of orders) {
    await client.query(
      `INSERT INTO route_stops 
        (route_id, stop_order, latitude, longitude, address_line, barangay,
         city, province, postal_code,
         estimated_distance_km, estimated_time_min, estimated_energy_used_kwh,
         created_at, updated_at)
       VALUES ($1, NULL, $2, $3, $4, $5, $6, $7, $8, NULL, NULL, NULL, NOW(), NOW())`,
      [
        routeId,
        order.latitude, order.longitude,
        order.address_line || `${order.barangay}, ${order.city}`,
        order.barangay, order.city, order.province || 'N/A', order.postal_code || '0000'
      ]
    );
  }

  // Update orders and vehicle
  const orderIds = orders.map(o => o.id);
  await client.query(`UPDATE orders SET status='assigned', route_id=$1, vehicle_id=$2 WHERE id=ANY($3)`, [routeId, vehicle.vehicle_id, orderIds]);
  await client.query(`UPDATE vehicles SET status='assigned' WHERE vehicle_id=$1`, [vehicle.vehicle_id]);

  assignments.push({
    routeId, 
    vehicleId: vehicle.vehicle_id, 
    vehicleType: vehicle.vehicle_type,
    totalLoad: orders.reduce((sum, o) => sum + o.load_kg, 0), 
    totalStops: orders.length, 
    orderIds, 
    orders
  });

  const cities = [...new Set(orders.map(o => o.city))].join(', ');
  console.log(`Created route ${routeId} with ${orders.length} orders for ${cities}`);
}

// Helper function to calculate cluster center
function getClusterCenter(orders) {
  if (orders.length === 0) return { lat: 0, lng: 0 };
  
  const avgLat = orders.reduce((sum, o) => sum + o.latitude, 0) / orders.length;
  const avgLng = orders.reduce((sum, o) => sum + o.longitude, 0) / orders.length;
  
  return { lat: avgLat, lng: avgLng };
}

// Helper function to create fallback route data when Python service fails
// Helper function to create fallback route data when Python service fails
// Helper function to create fallback route data when Python service fails
function createFallbackRoute(request) {

    // ADD DEPOT to coordinates for fallback too
  const DEPOT_COORD = {
    lat: 14.5328302,
    lng: 120.9824917,
    address: 'Mober Depot',
    city: 'Manila'
  };
  
  const coordinates = [DEPOT_COORD, ...request.coordinates];
  let totalDistance = 0;
  
  // Calculate straight-line distances between stops
  for (let i = 1; i < coordinates.length; i++) {
    const prev = coordinates[i - 1];
    const curr = coordinates[i];
    const distance = haversine(prev.lat, prev.lng, curr.lat, curr.lng);
    totalDistance += distance;
  }
  
  // Estimate time (2 minutes per km + 5 minutes per stop)
  const totalTime = totalDistance * 2 + coordinates.length * 5;
  
  // Create basic optimized stops in original order
  const optimizedStops = coordinates.map((coord, index) => ({
    stop_number: index + 1,
    latitude: coord.lat,
    longitude: coord.lng,
    address: coord.address,
    city: coord.city,
    estimated_service_time: 5,
    estimated_distance_km: 0,
    estimated_time_min: 0
  }));
  
  return {
    route_id: request.route_id,
    vehicle_id: request.vehicle_id,
    optimized_stops: optimizedStops,
    total_distance_km: Math.round(totalDistance * 100) / 100,
    total_duration_minutes: Math.round(totalTime),
    geometry: [], // No road geometry for fallback
    // REMOVED: simulation_complete: true,
    message: 'Fallback route (road optimization unavailable)'
  };
}



async function updateExistingTablesWithOptimization(client, optimizedRoutes) {
  for (const route of optimizedRoutes) {
    try {
      console.log(`🔄 Updating route ${route.route_id} with ${route.optimized_stops?.length || 0} stops`);
      
      // DEBUG: LOG WHAT PYTHON SENT
      console.log(`📊 PYTHON DATA FOR ROUTE ${route.route_id}:`);
      console.log(`  Total: ${route.total_distance_km} km, ${route.total_duration_minutes} min`);
      
      if (route.optimized_stops) {
        route.optimized_stops.forEach((stop, index) => {
          console.log(`  Stop ${stop.stop_order}: ${stop.estimated_distance_km} km, ${stop.estimated_time_min} min`);
        });
      }

      // 1. Update routes table with optimized metrics (REMOVED simulation_complete)
      await client.query(
        `UPDATE routes 
         SET total_distance_km = $1,
             total_estimated_time_min = $2,
             total_energy_used_kwh = $3,
             updated_at = NOW()
         WHERE route_id = $4`,
        [
          route.total_distance_km,
          route.total_duration_minutes,
          calculateEnergyUsage(route.total_distance_km),
          route.route_id
        ]
      );

      // 2. Update route_stops with optimized order and distances
      if (route.optimized_stops && route.optimized_stops.length > 0) {
        for (const stop of route.optimized_stops) {
          console.log(`🔄 Updating stop ${stop.stop_order}: ${stop.estimated_distance_km} km, ${stop.estimated_time_min} min`);
          
          await client.query(
            `UPDATE route_stops 
             SET stop_order = $1,
                 estimated_distance_km = $2,
                 estimated_time_min = $3,
                 estimated_energy_used_kwh = $4,
                 updated_at = NOW()
             WHERE ctid IN (
               SELECT ctid FROM route_stops
               WHERE route_id = $5
                 AND stop_order IS NULL
                 AND ABS(latitude - $6) < 0.001
                 AND ABS(longitude - $7) < 0.001
               LIMIT 1
             )`,
            [
              stop.stop_order,
              stop.estimated_distance_km || 0,
              stop.estimated_time_min || 0,
              calculateEnergyUsage(stop.estimated_distance_km || 0),
              route.route_id,
              stop.latitude,
              stop.longitude
            ]
          );
        }
      }

      console.log(`✅ Updated route ${route.route_id} with optimization data`);
    } catch (error) {
      console.error(`❌ Error updating route ${route.route_id}:`, error.message);
    }
  }
}

// Add this endpoint to test Python service connectivity
app.get('/api/test-python-connection', async (req, res) => {
  try {
    console.log('🔍 Testing connection to Python service...');
    
    const response = await fetch('http://localhost:5000/health', {
      timeout: 5000
    });
    
    if (response.ok) {
      const data = await response.json();
      res.json({ 
        status: 'connected', 
        pythonService: data,
        message: '✅ Python service is accessible'
      });
    } else {
      res.json({ 
        status: 'error', 
        message: `❌ Python service returned status: ${response.status}` 
      });
    }
  } catch (error) {
    console.error('❌ Connection test failed:', error.message);
    res.json({ 
      status: 'failed', 
      message: `❌ Cannot connect to Python service: ${error.message}` 
    });
  }
});

// ---------------- REAL Carbon Emissions API ----------------

// Shared date column for all emissions queries
const ROUTES_DATE_COL = process.env.ROUTES_DATE_COL || "route_date";

/**
 * Helper to build date filter SQL and params
 * from ?from=YYYY-MM-DD&to=YYYY-MM-DD
 */
function buildDateFilter({ from, to }) {
  const params = [];
  let sql = "";

  if (from) {
    params.push(from);
    sql += ` AND (${ROUTES_DATE_COL} >= $${params.length} OR (${ROUTES_DATE_COL} IS NULL AND created_at >= $${params.length}))`;
  }
  if (to) {
    params.push(to);
    sql += ` AND (${ROUTES_DATE_COL} < $${params.length} OR (${ROUTES_DATE_COL} IS NULL AND created_at < $${params.length}))`;
  }

  return { sql, params };
}

/**
 * GET /api/emissions/total
 * Sums ALL rows (with optional date filters).
 * EV:  total_energy_used_kwh  * GRID_EF_KG_PER_KWH (default 0.7)
 * ICE: (total_distance_km / 5) * 2.68
 */
app.get("/api/emissions/total", async (req, res) => {
  try {
    const GRID = Number(process.env.GRID_EF_KG_PER_KWH || 0.7);
    const { from, to } = req.query;

    const { sql: dateFilter, params } = buildDateFilter({ from, to });
    params.unshift(GRID); // $1 = GRID

    const query = `
      SELECT COALESCE(SUM(
        CASE
          -- EV: routes with both distance and energy data
          WHEN r.total_energy_used_kwh IS NOT NULL 
               AND r.total_distance_km IS NOT NULL 
          THEN r.total_energy_used_kwh * $1
          -- ICE: routes with distance but no energy data (calculate ICE baseline)
          WHEN r.total_distance_km IS NOT NULL 
               AND r.total_energy_used_kwh IS NULL
          THEN (r.total_distance_km / 5.0) * 2.68
          ELSE 0
        END
      ), 0) AS total_kg
      FROM routes r
      WHERE 1=1 ${dateFilter};
    `;

    const { rows } = await pool.query(query, params);
    res.json({ total_kg: Number(rows[0]?.total_kg ?? 0) });
  } catch (e) {
    console.error("Error in /api/emissions/total:", e);
    res.status(500).json({ error: "Failed to compute total emissions" });
  }
});

/**
 * GET /api/emissions/intensity
 * Response: { total_km, total_kg, kg_per_km }
 */
app.get("/api/emissions/intensity", async (req, res) => {
  try {
    const GRID = Number(process.env.GRID_EF_KG_PER_KWH || 0.7);
    const { from, to } = req.query;

    const { sql: dateFilter, params } = buildDateFilter({ from, to });
    params.unshift(GRID); // $1 = GRID

    const query = `
      SELECT
        COALESCE(SUM(CASE WHEN total_distance_km IS NOT NULL THEN total_distance_km ELSE 0 END), 0) AS total_km,
        COALESCE(SUM(
          CASE
            -- EV: routes with both distance and energy data
            WHEN total_energy_used_kwh IS NOT NULL 
                 AND total_distance_km IS NOT NULL 
            THEN total_energy_used_kwh * $1
            -- ICE: routes with distance but no energy data (baseline comparison)
            WHEN total_distance_km IS NOT NULL 
                 AND total_energy_used_kwh IS NULL
            THEN (total_distance_km / 5.0) * 2.68
            ELSE 0
          END
        ), 0) AS total_kg
      FROM routes
      WHERE 1=1 ${dateFilter};
    `;

    const { rows } = await pool.query(query, params);
    const total_km = Number(rows[0]?.total_km ?? 0);
    const total_kg = Number(rows[0]?.total_kg ?? 0);
    const kg_per_km = total_km > 0 ? total_kg / total_km : 0;

    res.json({ total_km, total_kg, kg_per_km });
  } catch (err) {
    console.error("Error in /api/emissions/intensity:", err);
    res.status(500).json({ error: "Failed to compute emissions intensity" });
  }
});

/**
 * GET /api/emissions/trees
 *  - pollution_prevented_kg = sum over EV trips of (ICE baseline - EV actual), floored at 0
 *    baseline (ICE)   = (total_distance_km / 5.0) * 2.68
 *    actual (EV)      = total_energy_used_kwh  * GRID_EF_KG_PER_KWH
 *  - trees_saved = ROUND(pollution_prevented_kg / TREE_ABSORB_KG_PER_YEAR)
 */
app.get("/api/emissions/trees", async (req, res) => {
  try {
    const GRID = Number(process.env.GRID_EF_KG_PER_KWH || 0.7);
    const TREE = Number(process.env.TREE_ABSORB_KG_PER_YEAR || 22);
    const { from, to } = req.query;

    const { sql: dateFilter, params } = buildDateFilter({ from, to });
    params.unshift(GRID); // $1 = GRID

    const query = `
      SELECT
        COALESCE(SUM(
          CASE
            -- Only calculate for routes with both distance and energy (EV routes)
            WHEN total_energy_used_kwh IS NOT NULL 
                 AND total_distance_km IS NOT NULL 
            THEN GREATEST((total_distance_km / 5.0) * 2.68 - total_energy_used_kwh * $1, 0)
            ELSE 0
          END
        ), 0) AS pollution_prevented_kg
      FROM routes
      WHERE 1=1 ${dateFilter};
    `;

    const { rows } = await pool.query(query, params);
    const prevented = Number(rows[0]?.pollution_prevented_kg ?? 0);
    const trees_saved = TREE > 0 ? Math.round(prevented / TREE) : 0;

    res.json({
      pollution_prevented_kg: prevented,
      trees_saved,
      factors: { GRID, TREE },
    });
  } catch (err) {
    console.error("Error in /api/emissions/trees:", err);
    res.status(500).json({ error: "Failed to compute trees saved" });
  }
});

/**
 * GET /api/emissions/glec
 * Main GLEC gauge + supporting metrics.
 */
app.get("/api/emissions/glec", async (req, res) => {
  try {
    const GRID = Number(process.env.GRID_EF_KG_PER_KWH || 0.7);
    const GLEC_THRESHOLD = Number(process.env.GLEC_INTENSITY_MAX || 0.5); // kg/km
    const GLEC_EV_TARGET = Number(process.env.GLEC_EV_TARGET || 3.5);     // km/kWh
    const INDUSTRY_AVG = Number(process.env.INDUSTRY_AVG_KG_PER_KM || 0.195);

    const { from, to } = req.query;
    const { sql: dateFilter, params } = buildDateFilter({ from, to });
    params.unshift(GRID); // $1 = GRID

    const query = `
      WITH norm AS (
        SELECT total_distance_km, total_energy_used_kwh
        FROM routes
        WHERE 1=1 ${dateFilter}
      ),
      agg AS (
        SELECT
          COALESCE(SUM(CASE WHEN total_distance_km IS NOT NULL THEN total_distance_km ELSE 0 END), 0)::float8 AS total_km,
          COALESCE(SUM(
            CASE
              -- EV: routes with both distance and energy data
              WHEN total_energy_used_kwh IS NOT NULL AND total_distance_km IS NOT NULL THEN total_energy_used_kwh * $1
              -- ICE: routes with distance but no energy data (baseline comparison)
              WHEN total_distance_km IS NOT NULL AND total_energy_used_kwh IS NULL THEN (total_distance_km / 5.0) * 2.68
              ELSE 0
            END
          ), 0)::float8 AS total_kg,
          -- EV-only aggregates (only with valid data)
          COALESCE(SUM(CASE WHEN total_energy_used_kwh IS NOT NULL AND total_distance_km IS NOT NULL THEN total_distance_km ELSE 0 END), 0)::float8 AS ev_km,
          COALESCE(SUM(CASE WHEN total_energy_used_kwh IS NOT NULL THEN total_energy_used_kwh ELSE 0 END), 0)::float8 AS ev_kwh,
          -- Count all rows for completeness
          COUNT(*)::int AS total_rows,
          SUM(
            CASE
              -- Complete EV routes: have both distance and energy
              WHEN total_energy_used_kwh IS NOT NULL AND total_distance_km IS NOT NULL THEN 1
              -- Complete ICE routes: have distance but no energy
              WHEN total_distance_km IS NOT NULL AND total_energy_used_kwh IS NULL THEN 1
              ELSE 0
            END
          )::int AS complete_rows,
          -- ICE km: routes with distance but no energy (baseline comparison routes)
          COALESCE(SUM(CASE WHEN total_distance_km IS NOT NULL AND total_energy_used_kwh IS NULL THEN total_distance_km ELSE 0 END), 0)::float8 AS ice_km
        FROM norm
      )
      SELECT * FROM agg;
    `;

    const { rows } = await pool.query(query, params);
    const r = rows[0] || {};

    const total_km = Number(r.total_km || 0);
    const total_kg = Number(r.total_kg || 0);
    const ev_km = Number(r.ev_km || 0);
    const ev_kwh = Number(r.ev_kwh || 0);
    const ice_km = Number(r.ice_km || 0);
    const total_rows = Number(r.total_rows || 0);
    const complete_rows = Number(r.complete_rows || 0);

    const fleet_intensity = total_km > 0 ? total_kg / total_km : null;      // kg/km
    const ev_eff = ev_kwh > 0 ? ev_km / ev_kwh : null;                      // km/kWh
    const ev_intensity = ev_km > 0 ? (ev_kwh * GRID) / ev_km : null;        // kg/km
    const ice_intensity = ev_km > 0 ? 2.68 / 5.0 : null;                    // kg/km

    const completeness_pct = total_rows > 0 ? (complete_rows / total_rows) * 100 : 0;

    const f1 = fleet_intensity && fleet_intensity > 0
      ? Math.min(100, (GLEC_THRESHOLD / fleet_intensity) * 100)
      : 0;
    const f2 = ev_eff && ev_eff > 0
      ? Math.min(100, (ev_eff / GLEC_EV_TARGET) * 100)
      : 0;
    const f3 = Math.max(0, Math.min(100, completeness_pct));

    const glec_pct = f1 * 0.4 + f2 * 0.3 + f3 * 0.3;

    const perf_vs_industry_pct =
      INDUSTRY_AVG > 0 && fleet_intensity && total_km > 0
        ? (1 - fleet_intensity / INDUSTRY_AVG) * 100
        : null;

    res.json({
      scores: { f1, f2, f3, glec_pct },
      totals: {
        total_km,
        total_kg,
        intensity_kg_per_km: fleet_intensity,
      },
      ev: {
        ev_km,
        ev_kwh,
        efficiency_km_per_kwh: ev_eff,
        intensity_kg_per_km: ev_intensity,
      },
      ice: {
        ice_km,
        intensity_kg_per_km: ice_intensity,
      },
      completeness: { complete_rows, total_rows, pct: f3 },
      refs: {
        industry_avg_intensity: total_km > 0 ? INDUSTRY_AVG : null,
        targets: {
          glec_threshold: GLEC_THRESHOLD,
          ev_efficiency_target: GLEC_EV_TARGET,
        },
        comparisons: {
          performance_vs_industry_pct: perf_vs_industry_pct,
        },
      },
      factors: { GRID },
    });
  } catch (err) {
    console.error("Error in /api/emissions/glec:", err);
    res.status(500).json({ error: "Failed to compute GLEC compliance" });
  }
});

/**
 * GET /api/emissions/glec-monthly
 * Monthly GLEC scores for the trend chart.
 */
app.get("/api/emissions/glec-monthly", async (req, res) => {
  try {
    const GRID = Number(process.env.GRID_EF_KG_PER_KWH || 0.7);
    const GLEC_THRESHOLD = Number(process.env.GLEC_INTENSITY_MAX || 0.5);
    const GLEC_EV_TARGET = Number(process.env.GLEC_EV_TARGET || 3.5);
    const INDUSTRY_AVG = Number(process.env.INDUSTRY_AVG_KG_PER_KM || 0.195);

    const { from, to } = req.query;
    const { sql: dateFilter, params } = buildDateFilter({ from, to });
    params.unshift(GRID); // $1 = GRID

    const query = `
      WITH norm AS (
        SELECT 
          total_distance_km, 
          total_energy_used_kwh, 
          date_trunc('month', COALESCE(${ROUTES_DATE_COL}, created_at)) AS month
        FROM routes
        WHERE (${ROUTES_DATE_COL} IS NOT NULL OR created_at IS NOT NULL) ${dateFilter}
      ),
      monthly_agg AS (
        SELECT
          month,
          to_char(month, 'YYYY-MM') AS month_key,
          to_char(month, 'Mon YYYY') AS month_display,
          COALESCE(SUM(CASE WHEN total_distance_km IS NOT NULL THEN total_distance_km ELSE 0 END), 0)::float8 AS total_km,
          COALESCE(SUM(
            CASE
              WHEN total_energy_used_kwh IS NOT NULL AND total_distance_km IS NOT NULL THEN total_energy_used_kwh * $1
              WHEN total_distance_km IS NOT NULL AND total_energy_used_kwh IS NULL THEN (total_distance_km / 5.0) * 2.68
              ELSE 0
            END
          ), 0)::float8 AS total_kg,
          COALESCE(SUM(CASE WHEN total_energy_used_kwh IS NOT NULL THEN total_energy_used_kwh ELSE 0 END), 0)::float8 AS total_kwh,
          COALESCE(SUM(CASE WHEN total_energy_used_kwh IS NOT NULL AND total_distance_km IS NOT NULL THEN total_distance_km ELSE 0 END), 0)::float8 AS ev_km,
          COALESCE(SUM(CASE WHEN total_energy_used_kwh IS NOT NULL THEN total_energy_used_kwh ELSE 0 END), 0)::float8 AS ev_kwh,
          COUNT(*) AS total_rows,
          COUNT(CASE WHEN total_distance_km IS NOT NULL THEN 1 END) AS complete_rows
        FROM norm
        GROUP BY month
      )
      SELECT
        month_key,
        month_display,
        total_km,
        total_kg,
        total_kwh,
        ev_km,
        ev_kwh,
        total_rows,
        complete_rows,
        CASE WHEN total_km > 0 THEN total_kg / total_km ELSE NULL END AS fleet_intensity,
        CASE WHEN ev_kwh > 0 AND ev_km > 0 THEN ev_km / ev_kwh ELSE NULL END AS ev_efficiency,
        CASE WHEN ev_km > 0 AND ev_kwh > 0 THEN (ev_kwh * $1) / ev_km ELSE NULL END AS ev_intensity,
        CASE WHEN ev_km > 0 THEN 2.68 / 5.0 ELSE NULL END AS ice_intensity
      FROM monthly_agg
      ORDER BY month DESC;
    `;

    const { rows } = await pool.query(query, params);

    const monthly = rows.map((r) => {
      const fleetIntensity = r.fleet_intensity;
      const evEfficiency = r.ev_efficiency;
      const completenessPct =
        r.total_rows > 0 ? (r.complete_rows / r.total_rows) * 100 : 0;

      const f1 = fleetIntensity && fleetIntensity > 0
        ? Math.min(100, (GLEC_THRESHOLD / fleetIntensity) * 100)
        : 0;
      const f2 = evEfficiency && evEfficiency > 0
        ? Math.min(100, (evEfficiency / GLEC_EV_TARGET) * 100)
        : 0;
      const f3 = Math.max(0, Math.min(100, completenessPct));
      const glecPct = f1 * 0.4 + f2 * 0.3 + f3 * 0.3;

      return {
        month: r.month_display,
        monthKey: r.month_key,
        glecPct: Math.round(glecPct * 10) / 10,
        f1: Math.round(f1 * 10) / 10,
        f2: Math.round(f2 * 10) / 10,
        f3: Math.round(f3 * 10) / 10,
        fleetIntensity: fleetIntensity ? Math.round(fleetIntensity * 1000) / 1000 : null,
        evEfficiency: evEfficiency ? Math.round(evEfficiency * 10) / 10 : null,
        evIntensity: r.ev_intensity ? Math.round(r.ev_intensity * 1000) / 1000 : null,
        iceIntensity: r.ice_intensity ? Math.round(r.ice_intensity * 1000) / 1000 : null,
        totalKm: Math.round(r.total_km),
        totalKwh: Math.round(r.total_kwh * 10) / 10,
        completeness: Math.round(completenessPct * 10) / 10,
      };
    });

    res.json({
      monthly,
      targets: {
        glecThreshold: GLEC_THRESHOLD,
        evTarget: GLEC_EV_TARGET,
        industryAvg: INDUSTRY_AVG,
      },
    });
  } catch (err) {
    console.error("glec-monthly route error", err);
    res.status(500).json({ error: "Failed to compute monthly GLEC compliance" });
  }
});

/**
 * GET /api/emissions/comparison
 * Monthly ICE vs EV emissions (kg)
 */
app.get("/api/emissions/comparison", async (req, res) => {
  try {
    const GRID = Number(process.env.GRID_EF_KG_PER_KWH || 0.7);
    const { from, to } = req.query;

    const { sql: dateFilter, params } = buildDateFilter({ from, to });
    params.unshift(GRID); // $1 = GRID

    const query = `
      WITH norm AS (
        SELECT 
          total_distance_km, 
          total_energy_used_kwh, 
          COALESCE(${ROUTES_DATE_COL}, created_at) AS route_date,
          date_trunc('month', COALESCE(${ROUTES_DATE_COL}, created_at)) AS m
        FROM routes
        WHERE (${ROUTES_DATE_COL} IS NOT NULL OR created_at IS NOT NULL) ${dateFilter}
      )
      SELECT
        to_char(m, 'YYYY-MM') AS month_key,
        COALESCE(SUM(CASE WHEN total_distance_km IS NOT NULL THEN (total_distance_km / 5.0) * 2.68 ELSE 0 END), 0)::float8 AS ice_kg,
        COALESCE(SUM(CASE WHEN total_energy_used_kwh IS NOT NULL AND total_distance_km IS NOT NULL THEN total_energy_used_kwh * $1 ELSE 0 END), 0)::float8 AS ev_kg,
        COALESCE(SUM(CASE WHEN total_distance_km IS NOT NULL THEN total_distance_km ELSE 0 END), 0)::float8 AS distance_km
      FROM norm
      GROUP BY m
      ORDER BY m;
    `;

    const { rows } = await pool.query(query, params);
    res.json({ rows });
  } catch (err) {
    console.error("Error in /api/emissions/comparison:", err);
    res.status(500).json({ error: "Failed to compute comparison series" });
  }
});

/**
 * GET /api/emissions/trees-series
 * Monthly trees saved (rounded, >=0)
 */
app.get("/api/emissions/trees-series", async (req, res) => {
  try {
    const GRID = Number(process.env.GRID_EF_KG_PER_KWH || 0.7);
    const TREE = Number(process.env.TREE_ABSORB_KG_PER_YEAR || 22);
    const { from, to } = req.query;

    const { sql: dateFilter, params } = buildDateFilter({ from, to });
    params.unshift(GRID, TREE); // $1 = GRID, $2 = TREE

    const query = `
      WITH norm AS (
        SELECT 
          total_distance_km, 
          total_energy_used_kwh, 
          COALESCE(${ROUTES_DATE_COL}, created_at) AS route_date,
          date_trunc('month', COALESCE(${ROUTES_DATE_COL}, created_at)) AS m
        FROM routes
        WHERE (${ROUTES_DATE_COL} IS NOT NULL OR created_at IS NOT NULL) ${dateFilter}
      )
      SELECT
        to_char(m, 'YYYY-MM') AS month_key,
        ROUND(SUM(CASE 
          WHEN total_energy_used_kwh IS NOT NULL AND total_distance_km IS NOT NULL 
          THEN GREATEST((total_distance_km / 5.0) * 2.68 - total_energy_used_kwh * $1, 0) 
          ELSE 0 
        END) / $2) AS trees
      FROM norm
      GROUP BY m
      ORDER BY m;
    `;

    const { rows } = await pool.query(query, params);
    res.json({ rows });
  } catch (err) {
    console.error("Error in /api/emissions/trees-series:", err);
    res.status(500).json({ error: "Failed to compute trees series" });
  }
});

/**
 * GET /api/emissions/vehicles
 * Per-vehicle aggregates for the table + cards.
 */
app.get("/api/emissions/vehicles", async (req, res) => {
  try {
    const GRID = Number(process.env.GRID_EF_KG_PER_KWH || 0.7);
    const TREE = Number(process.env.TREE_ABSORB_KG_PER_YEAR || 22);
    const { from, to } = req.query;

    const { sql: dateFilter, params } = buildDateFilter({ from, to });
    params.unshift(GRID); // $1 = GRID

    const query = `
      WITH r AS (
        SELECT 
          vehicle_id, 
          total_distance_km, 
          total_energy_used_kwh
        FROM routes 
        WHERE 1=1 ${dateFilter}
      )
      SELECT
        COALESCE(v.registration, r.vehicle_id::text, 'Unknown') AS plate_no,
        COALESCE(SUM(CASE WHEN r.total_distance_km IS NOT NULL THEN r.total_distance_km ELSE 0 END),0)::float8 AS distance_km,
        COALESCE(SUM(CASE WHEN r.total_distance_km IS NOT NULL THEN (r.total_distance_km / 5.0) * 2.68 * 1000 ELSE 0 END), 0)::float8 AS ice_g,
        COALESCE(SUM(CASE WHEN r.total_energy_used_kwh IS NOT NULL AND r.total_distance_km IS NOT NULL THEN r.total_energy_used_kwh * $1 * 1000 ELSE 0 END), 0)::float8 AS ev_g
      FROM r
      LEFT JOIN vehicles v
        ON (
          (r.vehicle_id IS NOT NULL AND v.vehicle_id IS NOT NULL AND lower(trim(r.vehicle_id::text)) = lower(trim(v.vehicle_id)))
          OR (r.vehicle_id IS NOT NULL AND v.registration IS NOT NULL AND lower(trim(r.vehicle_id::text)) = lower(trim(v.registration)))
        )
      GROUP BY COALESCE(v.registration, r.vehicle_id::text, 'Unknown')
      ORDER BY 1;
    `;

    const { rows } = await pool.query(query, params);

    const vehicles = rows.map((r) => {
      const prevented_g = Math.max((r.ice_g || 0) - (r.ev_g || 0), 0);
      const trees = TREE > 0 ? Math.round((prevented_g / 1000 / TREE) * 10) / 10 : 0;
      const riskBand =
        prevented_g > 15000 ? "Low"
        : prevented_g >= 10000 ? "Medium"
        : "High";

      return {
        plateNo: r.plate_no,
        distance: Number(r.distance_km || 0),
        iceCO2: Math.round(r.ice_g || 0),
        evCO2: Math.round(r.ev_g || 0),
        prevented: Math.round(prevented_g),
        trees,
        riskBand,
      };
    });

    res.json({ vehicles });
  } catch (err) {
    console.error("vehicles route error", err);
    res.status(500).json({ error: "failed_to_compute_vehicles" });
  }
});

/**
 * GET /api/emissions/vehicles-monthly
 * Monthly per-vehicle trends.
 */
app.get("/api/emissions/vehicles-monthly", async (req, res) => {
  try {
    const GRID = Number(process.env.GRID_EF_KG_PER_KWH || 0.7);
    const TREE = Number(process.env.TREE_ABSORB_KG_PER_YEAR || 22);
    const { from, to } = req.query;

    const { sql: dateFilter, params } = buildDateFilter({ from, to });
    params.unshift(GRID); // $1 = GRID

    const query = `
      WITH r AS (
        SELECT 
          vehicle_id, 
          total_distance_km, 
          total_energy_used_kwh,
          date_trunc('month', COALESCE(${ROUTES_DATE_COL}, created_at)) AS month
        FROM routes 
        WHERE (${ROUTES_DATE_COL} IS NOT NULL OR created_at IS NOT NULL) ${dateFilter}
      )
      SELECT
        COALESCE(v.registration, r.vehicle_id::text, 'Unknown') AS plate_no,
        to_char(r.month, 'YYYY-MM') AS month_key,
        to_char(r.month, 'Mon YYYY') AS month_display,
        COALESCE(SUM(CASE WHEN r.total_distance_km IS NOT NULL THEN r.total_distance_km ELSE 0 END),0)::float8 AS distance_km,
        COALESCE(SUM(CASE WHEN r.total_distance_km IS NOT NULL THEN (r.total_distance_km / 5.0) * 2.68 * 1000 ELSE 0 END), 0)::float8 AS ice_g,
        COALESCE(SUM(CASE WHEN r.total_energy_used_kwh IS NOT NULL AND r.total_distance_km IS NOT NULL THEN r.total_energy_used_kwh * $1 * 1000 ELSE 0 END), 0)::float8 AS ev_g
      FROM r
      LEFT JOIN vehicles v
        ON (
          (r.vehicle_id IS NOT NULL AND v.vehicle_id IS NOT NULL AND lower(trim(r.vehicle_id::text)) = lower(trim(v.vehicle_id)))
          OR (r.vehicle_id IS NOT NULL AND v.registration IS NOT NULL AND lower(trim(r.vehicle_id::text)) = lower(trim(v.registration)))
        )
      GROUP BY COALESCE(v.registration, r.vehicle_id::text, 'Unknown'), r.month
      ORDER BY r.month DESC, plate_no;
    `;

    const { rows } = await pool.query(query, params);

    const vehicles = rows.map((r) => {
      const prevented_g = Math.max((r.ice_g || 0) - (r.ev_g || 0), 0);
      const trees = TREE > 0 ? Math.round((prevented_g / 1000 / TREE) * 10) / 10 : 0;
      const riskBand =
        prevented_g > 15000 ? "Low"
        : prevented_g >= 10000 ? "Medium"
        : "High";

      return {
        plateNo: r.plate_no,
        month: r.month_display,
        monthKey: r.month_key,
        distance: Number(r.distance_km || 0),
        iceCO2: Math.round(r.ice_g || 0),
        evCO2: Math.round(r.ev_g || 0),
        prevented: Math.round(prevented_g),
        trees,
        riskBand,
      };
    });

    res.json({ vehicles });
  } catch (err) {
    console.error("vehicles-monthly route error", err);
    res.status(500).json({ error: "failed_to_compute_vehicles_monthly" });
  }
});

// ---------------- END Carbon Emissions API ----------------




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



