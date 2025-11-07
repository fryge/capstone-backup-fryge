"""
Main route optimizer - pure routing logic
"""
from typing import List, Dict, Tuple
from route_data_models import Route, Stop, Depot
from route_calculator import RouteCalculator
import logging

logger = logging.getLogger(__name__)

class RouteOptimizer:
    """Pure routing optimizer - no battery management"""
    
    def __init__(self, api_client, depot: Depot):
        self.api_client = api_client
        self.depot = depot
        self.calculator = RouteCalculator(api_client)
    
    def optimize_route(self, route: Route, optimize_order: bool = True) -> Dict:
        """
        Optimize a single route
        """
        stops = route.stops
        depot_coords = (self.depot.latitude, self.depot.longitude)
        
        # Optimize stop order if requested
        if optimize_order and len(stops) > 1:
            # Calculate original route
            original_metrics = self.calculator.calculate_route(
                depot_coords, stops, return_to_depot=True
            )
            route.total_distance_km = original_metrics.total_distance_km
            route.total_duration_minutes = original_metrics.total_duration_minutes
            
            # Optimize stop order
            optimized_stops = self.calculator.optimize_stop_order(depot_coords, stops)
            
            # Calculate optimized route
            optimized_metrics = self.calculator.calculate_route(
                depot_coords, optimized_stops, return_to_depot=True
            )
            
            route.stops = optimized_stops
            route.optimized_distance_km = optimized_metrics.total_distance_km
            route.optimized_duration_minutes = optimized_metrics.total_duration_minutes
            route.savings_km = route.total_distance_km - route.optimized_distance_km
            route.savings_percent = (route.savings_km / route.total_distance_km * 100) if route.total_distance_km > 0 else 0
            
            metrics = optimized_metrics
        else:
            # Just calculate without optimizing
            metrics = self.calculator.calculate_route(
                depot_coords, stops, return_to_depot=True
            )
            route.total_distance_km = metrics.total_distance_km
            route.total_duration_minutes = metrics.total_duration_minutes
            route.optimized_distance_km = metrics.total_distance_km
            route.optimized_duration_minutes = metrics.total_duration_minutes
        
        # Store details
        route.total_service_time_minutes = metrics.total_service_time_minutes
        route.segment_details = metrics.segments
        route.route_geometries = [metrics.full_geometry]
        
        return {
            'route_id': route.route_id,
            'total_distance_km': route.optimized_distance_km,
            'total_duration_minutes': route.optimized_duration_minutes,
            'total_service_time_minutes': route.total_service_time_minutes,
            'total_time_minutes': route.optimized_duration_minutes + route.total_service_time_minutes,
            'number_of_stops': len(route.stops),
            'segments': metrics.segments,
            'geometry': metrics.full_geometry,
            'savings_km': getattr(route, 'savings_km', 0),
            'savings_percent': getattr(route, 'savings_percent', 0),
            'vehicle_id': route.vehicle_id,
            'optimized_stops': [
                {
                    'stop_number': stop.stop_number,
                    'latitude': stop.latitude,
                    'longitude': stop.longitude,
                    'service_time_minutes': stop.service_time_minutes,
                    'address': stop.address
                }
                for stop in route.stops
            ]
        }
    
    def optimize_multiple_routes(self, routes: List[Route], 
                                optimize_order: bool = True) -> List[Dict]:
        """Optimize multiple routes"""
        results = []
        
        for route in routes:
            result = self.optimize_route(route, optimize_order)
            results.append(result)
        
        return results