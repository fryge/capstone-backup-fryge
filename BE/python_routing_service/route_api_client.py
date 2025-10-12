import os
import requests
from typing import List, Dict, Tuple, Optional
import logging
import json

logger = logging.getLogger(__name__)

class RouteAPIClient:
    def __init__(self):
        self.api_key = os.getenv('ORS_API_KEY')
        if not self.api_key:
            logger.warning("⚠️ ORS_API_KEY not set - API calls will fail")
        
        self.base_url = "https://api.openrouteservice.org/v2"
        self.headers = {
            'Authorization': self.api_key,
            'Content-Type': 'application/json'
        }
        self.cache = {}
        
    def get_route(
        self,
        start: Tuple[float, float],
        end: Tuple[float, float],
        profile: str = 'driving-car'
    ) -> Optional[Dict]:
        """
        Get route between two points
        
        Args:
            start: (longitude, latitude) tuple
            end: (longitude, latitude) tuple
            profile: ORS profile (driving-car, driving-hgv, etc.)
        """
        cache_key = f"{start}_{end}_{profile}"
        
        if cache_key in self.cache:
            logger.info(f"✅ Cache hit for route {start} -> {end}")
            return self.cache[cache_key]
        
        url = f"{self.base_url}/directions/{profile}"
        
        payload = {
            "coordinates": [list(start), list(end)],
            "instructions": False
        }
        
        try:
            logger.info(f"🔍 Fetching route: {start} -> {end}")
            response = requests.post(url, json=payload, headers=self.headers, timeout=10)
            
            if response.status_code == 401:
                logger.error(f"⚠️ API error: 401 - Check your ORS_API_KEY")
                return None
            
            response.raise_for_status()
            data = response.json()
            
            self.cache[cache_key] = data
            return data
            
        except requests.exceptions.RequestException as e:
            logger.error(f"⚠️ API error: {e}")
            return None
    
    def get_distance_duration(
        self,
        start: Tuple[float, float],
        end: Tuple[float, float],
        profile: str = 'driving-car'
    ) -> Tuple[float, float]:
        """
        Get distance (km) and duration (minutes) between two points
        """
        route = self.get_route(start, end, profile)
        
        if not route or 'routes' not in route or len(route['routes']) == 0:
            logger.warning(f"⚠️ No route found, using straight-line distance")
            # Fallback to straight-line distance
            from route_calculator import RouteCalculator
            calc = RouteCalculator()
            distance = calc.calculate_haversine_distance(start, end)
            duration = (distance / 40) * 60  # Assume 40 km/h average
            return distance, duration
        
        segment = route['routes'][0]['summary']
        distance_km = segment['distance'] / 1000
        duration_min = segment['duration'] / 60
        
        return distance_km, duration_min
    
    def get_route_segment(
        self,
        start: Tuple[float, float],
        end: Tuple[float, float],
        profile: str = 'driving-car'
    ) -> Dict:
        """
        Get a single route segment with geometry, distance, and duration
        
        Args:
            start: (longitude, latitude) tuple
            end: (longitude, latitude) tuple
            profile: ORS profile (driving-car, driving-hgv, etc.)
            
        Returns:
            Dict with keys: distance_km, duration_min, geometry
        """
        route = self.get_route(start, end, profile)
        
        if not route or 'routes' not in route or len(route['routes']) == 0:
            logger.warning(f"⚠️ No route found for segment {start} -> {end}")
            # Fallback to straight-line
            from route_calculator import RouteCalculator
            calc = RouteCalculator()
            distance = calc.calculate_haversine_distance(start, end)
            duration = (distance / 40) * 60  # Assume 40 km/h
            
            return {
                'distance_km': distance,
                'duration_min': duration,
                'geometry': [list(start), list(end)]  # Straight line
            }
        
        route_data = route['routes'][0]
        summary = route_data['summary']
        geometry = route_data['geometry']['coordinates']
        
        return {
            'distance_km': summary['distance'] / 1000,
            'duration_min': summary['duration'] / 60,
            'geometry': geometry
        }
    
    def get_route_geometry(
        self,
        coordinates: List[Tuple[float, float]],
        profile: str = 'driving-car'
    ) -> Optional[List[List[float]]]:
        """
        Get full route geometry for multiple waypoints
        """
        if len(coordinates) < 2:
            return None
            
        url = f"{self.base_url}/directions/{profile}"
        
        payload = {
            "coordinates": [list(coord) for coord in coordinates],
            "instructions": False
        }
        
        try:
            logger.info(f"🗺️ Fetching route geometry for {len(coordinates)} waypoints")
            response = requests.post(url, json=payload, headers=self.headers, timeout=15)
            
            if response.status_code == 401:
                logger.error(f"⚠️ API error: 401 - Check your ORS_API_KEY")
                return None
                
            response.raise_for_status()
            data = response.json()
            
            if 'routes' in data and len(data['routes']) > 0:
                return data['routes'][0]['geometry']['coordinates']
            
            return None
            
        except requests.exceptions.RequestException as e:
            logger.error(f"⚠️ API error: {e}")
            return None
    
    def save_cache(self, filepath: str = 'route_cache.json'):
        """Save cache to file"""
        with open(filepath, 'w') as f:
            json.dump(self.cache, f)
        logger.info(f"✅ Saved {len(self.cache)} routes to cache")
    
    def load_cache(self, filepath: str = 'route_cache.json'):
        """Load cache from file"""
        try:
            with open(filepath, 'r') as f:
                self.cache = json.load(f)
            logger.info(f"✅ Loaded {len(self.cache)} routes from cache")
        except FileNotFoundError:
            logger.info("ℹ️ No cache file found, starting fresh")