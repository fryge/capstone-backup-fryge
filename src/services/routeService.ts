const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

export interface Order {
  id?: string;
  latitude: number;
  longitude: number;
  address: string;
  service_time_minutes?: number;
  weight_kg?: number;
}

export interface OptimizeRouteRequest {
  orders: Order[];
  vehicle_ids?: string[];
  depot?: {
    latitude: number;
    longitude: number;
    name: string;
  };
  epsilonKm?: number;
  minPoints?: number;
}

export interface OptimizedRoute {
  route_id: number;
  vehicle_id: string;
  vehicle_model: string;
  driver_name: string;
  helper_name: string;
  route_name: string;
  start_location: string;
  end_location: string;
  distance_km: number;
  estimated_duration: number;
  waypoints: string[];
  segments: Array<{
    segment_number: number;
    from: string;
    to: string;
    distance_km: number;
    duration_min: number;
  }>;
  geometry: Array<[number, number]>;
  savings_km: number;
  savings_percent: number;
}

export interface OptimizeRouteResponse {
  success: boolean;
  message: string;
  clustering: {
    method: string;
    epsilon_km: number;
    min_points: number;
    clusters_created: number;
    vehicles_used: number;
  };
  routes: OptimizedRoute[];
  summary: {
    total_routes: number;
    total_distance_km: number;
    total_duration_minutes: number;
    total_service_time_minutes: number;
    total_stops: number;
    total_savings_km: number;
    average_savings_percent: number;
  };
}

export interface DatabaseOrder {
  id: number;
  order_code: string;
  customer_ref: string;
  customer_location: string;
  barangay: string;
  delivery_date: string;
  delivery_window: string;
  service_type: string;
  status: string;
  vehicle_id?: string;
  driver_id?: number;
  priority: string;
  latitude: number;
  longitude: number;
  load: number;
  route_group_id?: number;
  created_at: string;
  updated_at: string;
}

// Single routeService object with all methods
export const routeService = {
  // Optimize routes
  optimizeRoutes: async (data: OptimizeRouteRequest): Promise<OptimizeRouteResponse> => {
    const response = await fetch(`${API_BASE_URL}/api/routes/optimize`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.details || error.error || 'Route optimization failed');
    }

    return response.json();
  },

  // Check routing service health
  checkHealth: async () => {
    const response = await fetch(`${API_BASE_URL}/api/routing/health`);
    return response.json();
  },

  // Get all routes from database
  getAllRoutes: async () => {
    const response = await fetch(`${API_BASE_URL}/api/routes`);
    if (!response.ok) throw new Error('Failed to fetch routes');
    return response.json();
  },

  // Get available vehicles
  getAvailableVehicles: async () => {
    const response = await fetch(`${API_BASE_URL}/api/vehicles?is_available=true`);
    if (!response.ok) throw new Error('Failed to fetch vehicles');
    return response.json();
  },

  // Get pending orders for route planning
  getPendingOrders: async (): Promise<DatabaseOrder[]> => {
    const response = await fetch(`${API_BASE_URL}/api/orders?status=pending`);
    if (!response.ok) throw new Error('Failed to fetch orders');
    return response.json();
  },

    // Cluster + assign orders using backend DBSCAN (new)
  clusterOrders: async (data: { selectedOrderIds: number[] }) => {
    const response = await fetch(`${API_BASE_URL}/api/routing/cluster`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || "Failed to cluster orders");
    }

    return response.json();
  },

};