const axios = require('axios');

const PYTHON_SERVICE_URL = process.env.PYTHON_SERVICE_URL || 'http://localhost:5000';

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

function formatClustersForPython(clusters, vehicles) {
  return clusters.map((cluster, index) => ({
    cluster_id: index,
    vehicle_id: vehicles[index]?.vehicle_id || `EV_${index + 1}`,
    stops: cluster.orders.map((order, stopIndex) => ({
      stop_number: stopIndex + 1,
      latitude: order.latitude,
      longitude: order.longitude,
      service_time_minutes: order.service_time_minutes || 15,
      address: order.address || ''
    }))
  }));
}

module.exports = {
  optimizeRoutesWithPython,
  checkPythonServiceHealth,
  formatClustersForPython
};