"""
API client for fetching route data from OpenRouteService
"""
import time
import json
import os
import math
from typing import Dict, Optional, List, Tuple
import openrouteservice as ors


class RouteAPIClient:
    """Handles API calls to routing services with caching and rate limiting"""
    
    def __init__(self, api_key: str, cache_file: str = "route_cache.json",
                 requests_per_minute: int = 40):
        self.ors_client = ors.Client(key=api_key)
        self.cache_file = cache_file
        self.route_cache = {}
        self.requests_per_minute = requests_per_minute
        self.request_interval = 60.0 / requests_per_minute
        self.last_request_time = 0.0
        self.api_request_count = 0
        
        self._load_cache()
    
    def get_route_segment(self, lat1: float, lon1: float, 
                          lat2: float, lon2: float) -> Optional[Dict]:
        """
        Get route segment data with caching
        
        Returns:
            {
                'distance': float (km),
                'duration': float (minutes),
                'geometry': List[Tuple[lat, lon]]
            }
        """
        cache_key = f"{lat1:.6f},{lon1:.6f}_{lat2:.6f},{lon2:.6f}"
        
        # Check cache
        if cache_key in self.route_cache:
            return self.route_cache[cache_key]
        
        # Rate limiting
        self._rate_limit()
        
        try:
            # API call
            coords = [[lon1, lat1], [lon2, lat2]]
            route_response = self.ors_client.directions(
                coordinates=coords,
                profile='driving-car',
                format='geojson',
                geometry='true',
                instructions=False
            )
            
            if route_response and 'features' in route_response:
                feature = route_response['features'][0]
                properties = feature['properties']
                geometry_coords = feature['geometry']['coordinates']
                
                # Convert [lon, lat] to [lat, lon]
                geometry_latlon = [(coord[1], coord[0]) for coord in geometry_coords]
                
                segment_data = {
                    'distance': properties['summary']['distance'] / 1000,  # m to km
                    'duration': properties['summary']['duration'] / 60,     # s to min
                    'geometry': geometry_latlon
                }
                
                # Cache result
                self.route_cache[cache_key] = segment_data
                self.api_request_count += 1
                
                return segment_data
                
        except Exception as e:
            print(f"⚠️ API error: {e}")
            # Fallback to straight-line distance
            return self._fallback_route(lat1, lon1, lat2, lon2)
        
        return None
    
    def _fallback_route(self, lat1: float, lon1: float, 
                        lat2: float, lon2: float) -> Dict:
        """Fallback calculation using haversine distance"""
        distance_km = self._haversine_distance(lat1, lon1, lat2, lon2)
        
        # Apply road distance multiplier (roads aren't straight lines)
        road_distance = distance_km * 1.3
        
        # Assume 40 km/h average speed in city
        duration_min = (road_distance / 40) * 60
        
        return {
            'distance': road_distance,
            'duration': duration_min,
            'geometry': [(lat1, lon1), (lat2, lon2)]
        }
    
    def _haversine_distance(self, lat1: float, lon1: float, 
                           lat2: float, lon2: float) -> float:
        """Calculate great-circle distance between two points in km"""
        R = 6371  # Earth radius in km
        
        lat1_rad = math.radians(lat1)
        lat2_rad = math.radians(lat2)
        delta_lat = math.radians(lat2 - lat1)
        delta_lon = math.radians(lon2 - lon1)
        
        a = math.sin(delta_lat/2)**2 + \
            math.cos(lat1_rad) * math.cos(lat2_rad) * math.sin(delta_lon/2)**2
        c = 2 * math.asin(math.sqrt(a))
        
        return R * c
    
    def _rate_limit(self):
        """Implement rate limiting"""
        current_time = time.time()
        time_since_last = current_time - self.last_request_time
        
        if time_since_last < self.request_interval:
            sleep_time = self.request_interval - time_since_last
            time.sleep(sleep_time)
        
        self.last_request_time = time.time()
    
    def _load_cache(self):
        """Load cached routes from file"""
        if os.path.exists(self.cache_file):
            try:
                with open(self.cache_file, 'r') as f:
                    self.route_cache = json.load(f)
                print(f"✅ Loaded {len(self.route_cache)} cached routes")
            except Exception as e:
                print(f"⚠️ Cache load error: {e}")
                self.route_cache = {}
        else:
            self.route_cache = {}
    
    def save_cache(self):
        """Save route cache to file"""
        try:
            if len(self.route_cache) > 10000:
                items = list(self.route_cache.items())
                self.route_cache = dict(items[-5000:])
            
            with open(self.cache_file, 'w') as f:
                json.dump(self.route_cache, f, separators=(',', ':'))
            
            print(f"✅ Saved {len(self.route_cache)} routes to cache")
        except Exception as e:
            print(f"⚠️ Cache save error: {e}")