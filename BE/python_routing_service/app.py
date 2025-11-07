# app.py - Fixed version
from flask import Flask, request, jsonify
from flask_cors import CORS
import requests
import os
import json
import logging
from typing import List, Dict, Any
import polyline as poly
from route_api_client import RouteAPIClient

# Set up logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = Flask(__name__)
CORS(app)

# Initialize route API client
route_client = RouteAPIClient()

def validate_coordinates(coords: List[Dict]) -> bool:
    """Validate coordinate format"""
    if not coords:
        return False
    
    for coord in coords:
        if not isinstance(coord, dict):
            return False
        if 'lat' not in coord or 'lng' not in coord:
            return False
        try:
            lat = float(coord['lat'])
            lng = float(coord['lng'])
            if not (-90 <= lat <= 90) or not (-180 <= lng <= 180):
                return False
        except (ValueError, TypeError):
            return False
    
    return True

def optimize_route_sequence(coordinates: List[Dict]) -> Dict[str, Any]:
    """
    Optimize route sequence using actual road routing
    """
    try:
        if not validate_coordinates(coordinates):
            raise ValueError("Invalid coordinates provided")
        
        # Extract lat/lng pairs
        locations = [(coord['lng'], coord['lat']) for coord in coordinates]
        
        logger.info(f"🔍 Optimizing route with {len(locations)} stops")
        
        # Get optimized route from OSRM
        optimized_route = route_client.get_optimized_route(locations)
        
        if not optimized_route:
            raise ValueError("Failed to get optimized route from routing service")
        
        # Create optimized stops with proper sequence
        optimized_stops = []
        waypoints = optimized_route.get('waypoints', [])
        legs = optimized_route.get('legs', [])
        
        for i, waypoint in enumerate(waypoints):
            if i < len(coordinates):
                original_stop = coordinates[i]
                optimized_stops.append({
                    'stop_number': i + 1,
                    'latitude': waypoint['location'][1],  # lat
                    'longitude': waypoint['location'][0], # lng
                    'address': original_stop.get('address', f'Stop {i+1}'),
                    'city': original_stop.get('city', ''),
                    'estimated_service_time': 5,  # 5 minutes per stop
                    'estimated_distance_km': 0,
                    'estimated_time_min': 0
                })
        
        # Calculate leg distances and times
        total_distance = 0
        total_duration = 0
        
        for i, leg in enumerate(legs):
            leg_distance = leg.get('distance', 0) / 1000  # Convert to km
            leg_duration = leg.get('duration', 0) / 60    # Convert to minutes
            
            if i < len(optimized_stops):
                optimized_stops[i]['estimated_distance_km'] = round(leg_distance, 2)
                optimized_stops[i]['estimated_time_min'] = round(leg_duration, 2)
            
            total_distance += leg_distance
            total_duration += leg_duration
        
        # Add service time to total duration
        total_duration += len(optimized_stops) * 5
        
        return {
            'optimized_stops': optimized_stops,
            'total_distance_km': round(total_distance, 2),
            'total_duration_minutes': round(total_duration, 2),
            'geometry': optimized_route.get('geometry', ''),
            'simulation_complete': True,
            'message': 'Route optimized successfully'
        }
        
    except Exception as e:
        logger.error(f"Route optimization error: {str(e)}")
        raise

@app.route('/optimize-routes', methods=['POST'])
def optimize_routes():
    try:
        data = request.get_json()
        logger.info(f"Received optimization request: {data}")
        
        if not data or 'coordinates' not in data:
            return jsonify({
                'error': 'Missing coordinates in request',
                'simulation_complete': False
            }), 400
        
        coordinates = data['coordinates']
        
        if not isinstance(coordinates, list):
            return jsonify({
                'error': 'Coordinates must be a list',
                'simulation_complete': False
            }), 400
        
        # Optimize the route
        result = optimize_route_sequence(coordinates)
        
        return jsonify(result)
        
    except Exception as e:
        logger.error(f"Optimization error: {str(e)}")
        return jsonify({
            'error': str(e),
            'simulation_complete': False
        }), 500

@app.route('/health', methods=['GET'])
def health_check():
    return jsonify({'status': 'healthy', 'service': 'python-routing'})

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True)