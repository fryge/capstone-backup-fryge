const axios = require('axios');

const PYTHON_SERVICE_URL = process.env.PYTHON_SERVICE_URL || 'http://localhost:5000';

/**
 * Call Python optimizer to get stop_order + metrics
 */
async function optimizeRoutesWithPython(clusters, depot = null) {
  const response = await axios.post(`${PYTHON_SERVICE_URL}/optimize-routes`, {
    depot: depot || { latitude: 14.5378, longitude: 120.9983, name: 'Depot' },
    clusters: clusters,
    optimize_order: true
  }, {
    timeout: 120000
  });
  
  return response.data;
}

async function checkPythonServiceHealth() {
  try {
    const response = await axios.get(`${PYTHON_SERVICE_URL}/health`, { timeout: 5000 });
    return response.data.status === 'healthy';
  } catch (error) {
    return false;
  }
}

/**
 * Format clusters for Python (only used if you call optimizeRoutesWithPython)
 */
function formatClustersForPython(clusters, vehicles) {
  return clusters.map((cluster, index) => ({
    cluster_id: index,
    vehicle_id: vehicles[index]?.vehicle_id || `EV_${index + 1}`,
    stops: cluster.orders.map((order, stopIndex) => ({
      stop_number: stopIndex + 1,
      latitude: order.latitude,
      longitude: order.longitude,
      service_time_minutes: order.service_time_minutes || 15,
      address: order.address_line || `${order.barangay}, ${order.city}`
    }))
  }));
}

/**
 * NEW: Update DB with Python results (stop_order + metrics)
 */
async function applyPythonOptimizationResults(client, pythonResult) {
  for (const opt of pythonResult.optimized_clusters) {
    const { route_id, total_distance_km, total_estimated_time_min, total_energy_used_kwh, stops } = opt;

    // 1. Update route totals
    await client.query(
      `UPDATE routes
       SET total_distance_km = $1,
           total_estimated_time_min = $2,
           total_energy_used_kwh = $3,
           updated_at = NOW()
       WHERE route_id = $4`,
      [total_distance_km, total_estimated_time_min, total_energy_used_kwh, route_id]
    );

    // 2. Update each stop: stop_order + segment metrics
    for (const stop of stops) {
      await client.query(
        `UPDATE route_stops
         SET stop_order = $1,
             estimated_distance_km = $2,
             estimated_time_min = $3,
             estimated_energy_used_kwh = $4,
             updated_at = NOW()
         WHERE route_id = $5 AND latitude = $6 AND longitude = $7`,
        [
          stop.stop_number,
          stop.segment_distance_km ?? null,
          stop.segment_time_min ?? null,
          stop.segment_energy_kwh ?? null,
          route_id,
          stop.latitude,
          stop.longitude
        ]
      );
    }
  }
}

module.exports = {
  optimizeRoutesWithPython,
  checkPythonServiceHealth,
  formatClustersForPython,
  applyPythonOptimizationResults   // NEW
};