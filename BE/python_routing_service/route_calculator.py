"""
Route calculations for distance, duration, and metrics
"""
from typing import List, Dict, Tuple
from dataclasses import dataclass
from route_data_models import Stop
import logging

logger = logging.getLogger(__name__)

@dataclass
class RouteMetrics:
    total_distance_km: float
    total_duration_minutes: float
    total_service_time_minutes: float
    number_of_stops: int
    segments: List[Dict]
    full_geometry: List[Tuple[float, float]]


class RouteCalculator:
    """Calculate route metrics and segment details"""
    
    def __init__(self, api_client):
        self.api_client = api_client
    
    def calculate_route(self, depot_coords: Tuple[float, float], 
                       stops: List[Stop],
                       return_to_depot: bool = True) -> RouteMetrics:
        """
        Calculate complete route from depot through all stops
        """
        if not stops:
            return RouteMetrics(0, 0, 0, 0, [], [])
        
        total_distance = 0
        total_duration = 0
        total_service_time = 0
        segments = []
        full_geometry = []
        
        current_location = depot_coords
        
        # Route through each stop
        for i, stop in enumerate(stops):
            segment_data = self.api_client.get_route_segment(
                current_location[0], current_location[1],
                stop.latitude, stop.longitude
            )
            
            if segment_data:
                segment_info = {
                    'segment_number': i + 1,
                    'from': 'Depot' if i == 0 else f'Stop {i}',  # Simplified numbering
                    'to': f'Stop {i + 1}',
                    'distance_km': segment_data['distance'],
                    'duration_min': segment_data['duration'],
                    'service_time_min': stop.service_time_minutes,
                    'geometry': segment_data['geometry']
                }
                
                segments.append(segment_info)
                total_distance += segment_data['distance']
                total_duration += segment_data['duration']
                total_service_time += stop.service_time_minutes
                full_geometry.extend(segment_data['geometry'])
            
            current_location = (stop.latitude, stop.longitude)
        
        # Return to depot
        if return_to_depot:
            return_segment = self.api_client.get_route_segment(
                current_location[0], current_location[1],
                depot_coords[0], depot_coords[1]
            )
            
            if return_segment:
                segment_info = {
                    'segment_number': len(stops) + 1,
                    'from': f'Stop {len(stops)}',
                    'to': 'Depot',
                    'distance_km': return_segment['distance'],
                    'duration_min': return_segment['duration'],
                    'service_time_min': 0,
                    'geometry': return_segment['geometry']
                }
                
                segments.append(segment_info)
                total_distance += return_segment['distance']
                total_duration += return_segment['duration']
                full_geometry.extend(return_segment['geometry'])
        
        return RouteMetrics(
            total_distance_km=total_distance,
            total_duration_minutes=total_duration,
            total_service_time_minutes=total_service_time,
            number_of_stops=len(stops),
            segments=segments,
            full_geometry=full_geometry
        )
    
    def optimize_stop_order(self, depot_coords: Tuple[float, float],
                           stops: List[Stop]) -> List[Stop]:
        """
        Nearest-neighbor optimization for stop order
        """
        if len(stops) <= 1:
            return stops
        
        optimized = []
        remaining = stops.copy()
        current_location = depot_coords
        
        while remaining:
            nearest_stop = None
            min_distance = float('inf')
            
            for stop in remaining:
                segment = self.api_client.get_route_segment(
                    current_location[0], current_location[1],
                    stop.latitude, stop.longitude
                )
                
                if segment and segment['distance'] < min_distance:
                    min_distance = segment['distance']
                    nearest_stop = stop
            
            if nearest_stop:
                optimized.append(nearest_stop)
                remaining.remove(nearest_stop)
                current_location = (nearest_stop.latitude, nearest_stop.longitude)
            else:
                # Fallback: just take the first one
                optimized.append(remaining[0])
                remaining.pop(0)
        
        # Reassign stop numbers based on optimized order
        for i, stop in enumerate(optimized):
            stop.stop_number = i + 1
        
        return optimized