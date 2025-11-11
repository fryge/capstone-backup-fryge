# route_api_client.py - Fixed version
import requests
import polyline as poly
import logging
import json
import os
from typing import List, Dict, Any, Optional

logger = logging.getLogger(__name__)

class RouteAPIClient:
    def __init__(self):
        self.base_url = "http://router.project-osrm.org/route/v1/driving"
        self.cache_file = "route_cache.json"
        self.route_cache = self._load_cache()
    
    def _load_cache(self) -> Dict:
        """Load route cache from file"""
        try:
            if os.path.exists(self.cache_file):
                with open(self.cache_file, 'r') as f:
                    cache = json.load(f)
                    logger.info(f"✅ Loaded {len(cache)} routes from cache")
                    return cache
        except Exception as e:
            logger.error(f"Error loading cache: {e}")
        return {}
    
    def _save_cache(self):
        """Save route cache to file"""
        try:
            with open(self.cache_file, 'w') as f:
                json.dump(self.route_cache, f)
        except Exception as e:
            logger.error(f"Error saving cache: {e}")
    
    def _get_cache_key(self, locations: List[tuple]) -> str:
        """Generate cache key from locations"""
        return str([(round(lng, 6), round(lat, 6)) for lng, lat in locations])
    
    def get_optimized_route(self, locations: List[tuple]) -> Optional[Dict[str, Any]]:
        """
        Get optimized route from OSRM with proper road routing
        """
        try:
            if len(locations) < 2:
                logger.error("Need at least 2 locations for routing")
                return None
            
            # Generate coordinates string for OSRM
            coordinates = ";".join([f"{lng},{lat}" for lng, lat in locations])
            
            # OSRM API URL for route optimization
            url = f"{self.base_url}/{coordinates}"
            params = {
                'overview': 'full',
                'geometries': 'polyline6',
                'steps': 'true',
                'annotations': 'true'
            }
            
            logger.info(f"🚗 Fetching route from OSRM: {len(locations)} stops")
            response = requests.get(url, params=params, timeout=30)
            
            if response.status_code != 200:
                logger.error(f"OSRM API error: {response.status_code}")
                return None
            
            data = response.json()
            
            if data.get('code') != 'Ok':
                logger.error(f"OSRM routing error: {data.get('message', 'Unknown error')}")
                return None
            
            routes = data.get('routes', [])
            if not routes:
                logger.error("No routes found in OSRM response")
                return None
            
            route = routes[0]
            waypoints = data.get('waypoints', [])
            
            # Decode geometry
            geometry_polyline = route.get('geometry', '')
            if geometry_polyline:
                try:
                    decoded_geometry = poly.decode(geometry_polyline)
                    # Convert geometry to [lng, lat] format
                    geometry = [[lng, lat] for lat, lng in decoded_geometry]
                except Exception as e:
                    logger.error(f"Error decoding geometry: {e}")
                    geometry = []
            else:
                geometry = []
            
            # Process legs for distance and duration between stops
            legs = route.get('legs', [])
            
            result = {
                'geometry': geometry,
                'distance': route.get('distance', 0),
                'duration': route.get('duration', 0),
                'waypoints': waypoints,
                'legs': legs
            }
            
            logger.info(f"✅ Route fetched: {len(geometry)} road points, {route['distance']/1000:.1f}km, {route['duration']/60:.1f}min")
            return result
            
        except Exception as e:
            logger.error(f"Error fetching route from OSRM: {e}")
            return None
    
    def get_route_between_points(self, start: tuple, end: tuple) -> Optional[Dict[str, Any]]:
        """Get route between two points"""
        return self.get_optimized_route([start, end])