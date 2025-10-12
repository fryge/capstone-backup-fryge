import { Order } from "@/services/routeService";

/**
 * Calculate distance between two coordinates using Haversine formula
 */
export function calculateDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371; // Earth radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

/**
 * Smart auto-tuning for DBSCAN parameters
 * Based on Grok's recommendation: uses median distance approach
 * 
 * @param orders - Array of orders with coordinates
 * @returns Optimized epsilon (km) and minPoints parameters
 */
export function calculateOptimalDBSCANParams(orders: Order[]): {
  epsilonKm: number;
  minPoints: number;
} {
  const validOrders = orders.filter((o) => o.latitude && o.longitude);

  // Default fallback
  if (validOrders.length < 2) {
    return { epsilonKm: 5, minPoints: 1 };
  }

  // Calculate all pairwise distances
  const distances: number[] = [];
  for (let i = 0; i < validOrders.length; i++) {
    for (let j = i + 1; j < validOrders.length; j++) {
      const dist = calculateDistance(
        validOrders[i].latitude,
        validOrders[i].longitude,
        validOrders[j].latitude,
        validOrders[j].longitude
      );
      distances.push(dist);
    }
  }

  // Sort distances
  distances.sort((a, b) => a - b);

  // Use median distance for epsilon (Grok's approach)
  const medianIndex = Math.floor(distances.length / 2);
  const medianDistance = distances[medianIndex];

  // Auto-tune epsilon based on data distribution
  // Range: 3-15 km (reasonable for urban/suburban delivery)
  let epsilonKm = Math.max(3, Math.min(15, medianDistance * 1.5));

  // Round to 1 decimal place for cleaner values
  epsilonKm = Math.round(epsilonKm * 10) / 10;

  // minPoints: Use sqrt(n) as heuristic, minimum 1
  const minPoints = Math.max(1, Math.floor(Math.sqrt(validOrders.length)));

  return { epsilonKm, minPoints };
}

/**
 * Validate order coordinates
 */
export function validateOrderCoordinates(order: Order): boolean {
  return (
    order.latitude !== undefined &&
    order.longitude !== undefined &&
    order.latitude !== 0 &&
    order.longitude !== 0 &&
    order.address !== ""
  );
}

/**
 * Filter valid orders from array
 */
export function getValidOrders(orders: Order[]): Order[] {
  return orders.filter(validateOrderCoordinates);
}