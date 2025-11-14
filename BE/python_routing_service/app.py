# app.py - Fixed version with proper route optimization
from flask import Flask, request, jsonify
from flask_cors import CORS
import requests
import os
import json
import logging
from typing import List, Dict, Any
import polyline as poly
from route_api_client import RouteAPIClient
import math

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

# Add this near your other functions at the top of app.py
def add_depot_to_coordinates(coordinates: List[Dict]) -> List[Dict]:
    """Add depot as starting point to all routes"""
    depot_coord = {
        'lat': 14.5328302,
        'lng': 120.9824917,
        'address': 'Mober Depot',
        'city': 'Manila'
    }
    
    # Check if first coordinate is already the depot
    if coordinates and coordinates[0].get('lat') == depot_coord['lat'] and coordinates[0].get('lng') == depot_coord['lng']:
        return coordinates
    
    # Add depot as first coordinate
    return [depot_coord] + coordinates

def calculate_distance(lat1, lon1, lat2, lon2):
    """Calculate distance between two coordinates in km"""
    R = 6371  # Earth radius in km
    
    dlat = math.radians(lat2 - lat1)
    dlon = math.radians(lon2 - lon1)
    
    a = (math.sin(dlat/2) * math.sin(dlat/2) + 
         math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) * 
         math.sin(dlon/2) * math.sin(dlon/2))
    
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1-a))
    return R * c

def find_nearest_neighbor(current_point, remaining_points):
    """Find nearest neighbor for TSP optimization"""
    if not remaining_points:
        return None, float('inf')
    
    min_distance = float('inf')
    nearest_point = None
    nearest_index = -1
    
    for i, point in enumerate(remaining_points):
        distance = calculate_distance(
            current_point['lat'], current_point['lng'],
            point['lat'], point['lng']
        )
        if distance < min_distance:
            min_distance = distance
            nearest_point = point
            nearest_index = i
    
    return nearest_point, nearest_index, min_distance

def optimize_route_sequence(coordinates: List[Dict]) -> Dict[str, Any]:
    """
    Optimize route sequence using actual road routing with TSP optimization
    """
    try:
        if not validate_coordinates(coordinates):
            raise ValueError("Invalid coordinates provided")
        
        if len(coordinates) < 2:
            raise ValueError("Need at least 2 coordinates for routing")
        
        logger.info(f"🔍 Optimizing route with {len(coordinates)} stops")
        
        # Step 1: Simple TSP optimization using nearest neighbor
        if len(coordinates) > 2:
            optimized_coords = []
            remaining_coords = coordinates.copy()
            
            # Start with first point
            current_point = remaining_coords.pop(0)
            optimized_coords.append(current_point)
            
            while remaining_coords:
                nearest_point, nearest_index, distance = find_nearest_neighbor(current_point, remaining_coords)
                if nearest_point:
                    optimized_coords.append(nearest_point)
                    remaining_coords.pop(nearest_index)
                    current_point = nearest_point
        else:
            optimized_coords = coordinates
        
        # Step 2: Get actual road routing for the optimized sequence
        locations = [(coord['lng'], coord['lat']) for coord in optimized_coords]
        
        logger.info(f"🚗 Getting road routing for {len(locations)} optimized stops")
        optimized_route = route_client.get_optimized_route(locations)
        
        if not optimized_route:
            logger.warning("Failed to get road routing, using straight lines")
            # Fallback: use optimized sequence with straight lines
            return create_fallback_route(optimized_coords)
        
        # Step 3: Create optimized stops with proper sequencing
        optimized_stops = []
        waypoints = optimized_route.get('waypoints', [])
        legs = optimized_route.get('legs', [])
        
        # Create optimized stops in the correct sequence
        for i, (coord, waypoint) in enumerate(zip(optimized_coords, waypoints)):
            optimized_stops.append({
                'stop_order': i + 1,
                'latitude': waypoint['location'][1] if waypoint else coord['lat'],
                'longitude': waypoint['location'][0] if waypoint else coord['lng'],
                'address': coord.get('address', f'Stop {i+1}'),
                'city': coord.get('city', ''),
                'estimated_service_time': 0,  # 5 minutes per stop
                'estimated_distance_km': 0,
                'estimated_time_min': 0
            })
        
        # Calculate leg distances and times
        total_distance = 0
        total_duration = 0

           # ADDED: LOG PER-STOP VALUES
        logger.info("📊 PER-STOP DISTANCE AND TIME CALCULATIONS:")
        
        for i, leg in enumerate(legs):
            leg_distance = leg.get('distance', 0) / 1000  # Convert to km
            leg_duration = leg.get('duration', 0) / 60    # Convert to minutes
            
            if i < len(optimized_stops) - 1:
                optimized_stops[i + 1]['estimated_distance_km'] = round(leg_distance, 2)
                optimized_stops[i + 1]['estimated_time_min'] = round(leg_duration, 2)
            
            total_distance += leg_distance
            total_duration += leg_duration
        
        # Add service time to total duration
        total_duration += len(optimized_stops) * 5
        
        # LOG FINAL VALUES
        logger.info(f"📈 FINAL TOTALS: {total_distance:.2f} km, {total_duration:.2f} min")
        logger.info(f"📦 PER-STOP BREAKDOWN:")
        for i, stop in enumerate(optimized_stops):
            logger.info(f"  Stop {stop['stop_order']}: {stop['estimated_distance_km']} km, {stop['estimated_time_min']} min, Energy: {stop['estimated_distance_km'] * 0.2:.2f} kWh")

        logger.info(f"✅ Route optimized: {total_distance:.1f}km, {total_duration:.1f}min, {len(optimized_route.get('geometry', []))} road points")
        
        return {
            'optimized_stops': optimized_stops,
            'total_distance_km': round(total_distance, 2),
            'total_duration_minutes': round(total_duration, 2),
            'geometry': optimized_route.get('geometry', []),
            'simulation_complete': True,
            'message': 'Route optimized successfully with road routing'
        }
        
    except Exception as e:
        logger.error(f"Route optimization error: {str(e)}")
        raise

def create_fallback_route(coordinates: List[Dict]) -> Dict[str, Any]:
    """Create fallback route when road routing fails"""
    logger.info("Using fallback route with straight lines")
    
    optimized_stops = []
    total_distance = 0
    
    for i, coord in enumerate(coordinates):
        optimized_stops.append({
            'stop_number': i + 1,
            'latitude': coord['lat'],
            'longitude': coord['lng'],
            'address': coord.get('address', f'Stop {i+1}'),
            'city': coord.get('city', ''),
            'estimated_service_time': 5,
            'estimated_distance_km': 0,
            'estimated_time_min': 0
        })
        
        # Calculate straight-line distance between stops
        if i > 0:
            prev_coord = coordinates[i - 1]
            distance = calculate_distance(
                prev_coord['lat'], prev_coord['lng'],
                coord['lat'], coord['lng']
            )
            optimized_stops[i]['estimated_distance_km'] = round(distance, 2)
            optimized_stops[i]['estimated_time_min'] = round(distance * 2, 2)  # Estimate 2 min per km
            total_distance += distance
    
    # Estimate total duration (2 minutes per km + service time)
    total_duration = total_distance * 2 + len(coordinates) * 5
    
    return {
        'optimized_stops': optimized_stops,
        'total_distance_km': round(total_distance, 2),
        'total_duration_minutes': round(total_duration, 2),
        'geometry': [],  # No road geometry for fallback
        'simulation_complete': True,
        'message': 'Route created with straight-line distances (road routing unavailable)'
    }

@app.route('/optimize-routes', methods=['POST'])
def optimize_routes():
    try:
        data = request.get_json()
        logger.info(f"Received optimization request for {len(data.get('coordinates', []))} stops")
        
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
        
        if len(coordinates) < 2:
            return jsonify({
                'error': 'Need at least 2 coordinates for routing',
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


def optimize_route_sequence(coordinates: List[Dict]) -> Dict[str, Any]:
    """
    Optimize route sequence using actual road routing with TSP optimization
    """
    try:
        if not validate_coordinates(coordinates):
            raise ValueError("Invalid coordinates provided")
        
        if len(coordinates) < 2:
            raise ValueError("Need at least 2 coordinates for routing")
        
        logger.info(f"🔍 Optimizing route with {len(coordinates)} stops")
        
        # Step 1: Simple TSP optimization using nearest neighbor
        if len(coordinates) > 2:
            optimized_coords = []
            remaining_coords = coordinates.copy()
            
            # Start with first point
            current_point = remaining_coords.pop(0)
            optimized_coords.append(current_point)
            
            while remaining_coords:
                nearest_point, nearest_index, distance = find_nearest_neighbor(current_point, remaining_coords)
                if nearest_point:
                    optimized_coords.append(nearest_point)
                    remaining_coords.pop(nearest_index)
                    current_point = nearest_point
        else:
            optimized_coords = coordinates
        
        # Step 2: Get actual road routing for the optimized sequence
        locations = [(coord['lng'], coord['lat']) for coord in optimized_coords]
        
        logger.info(f"🚗 Getting road routing for {len(locations)} optimized stops")
        optimized_route = route_client.get_optimized_route(locations)
        
        if not optimized_route:
            logger.warning("Failed to get road routing, using straight lines")
            # Fallback: use optimized sequence with straight lines
            return create_fallback_route(optimized_coords)
        
        # Step 3: Create optimized stops with proper sequencing
        optimized_stops = []
        waypoints = optimized_route.get('waypoints', [])
        legs = optimized_route.get('legs', [])
        
        # Create optimized stops in the correct sequence
        for i, (coord, waypoint) in enumerate(zip(optimized_coords, waypoints)):
            optimized_stops.append({
                'stop_order': i + 1,
                'latitude': waypoint['location'][1] if waypoint else coord['lat'],
                'longitude': waypoint['location'][0] if waypoint else coord['lng'],
                'address': coord.get('address', f'Stop {i+1}'),
                'city': coord.get('city', ''),
                'estimated_service_time': 5,  # 5 minutes per stop
                'estimated_distance_km': 0,
                'estimated_time_min': 0
            })
        
        # Calculate leg distances and times
        total_distance = 0
        total_duration = 0
        
        # ADDED: LOG PER-STOP VALUES
        logger.info("📊 PER-STOP DISTANCE AND TIME CALCULATIONS:")
        for i, leg in enumerate(legs):
            leg_distance = leg.get('distance', 0) / 1000  # Convert to km
            leg_duration = leg.get('duration', 0) / 60    # Convert to minutes
            
            if i < len(optimized_stops) - 1:
                optimized_stops[i + 1]['estimated_distance_km'] = round(leg_distance, 2)
                optimized_stops[i + 1]['estimated_time_min'] = round(leg_duration, 2)
                
                # LOG EACH STOP'S VALUES
                logger.info(f"  Stop {i + 1}: {leg_distance:.2f} km, {leg_duration:.2f} min")
            
            total_distance += leg_distance
            total_duration += leg_duration
        
        # Add service time to total duration
        total_duration += len(optimized_stops) * 5
        
        # LOG FINAL VALUES
        logger.info(f"📈 FINAL TOTALS: {total_distance:.2f} km, {total_duration:.2f} min")
        logger.info(f"📦 PER-STOP BREAKDOWN:")
        for i, stop in enumerate(optimized_stops):
            logger.info(f"  Stop {stop['stop_order']}: {stop['estimated_distance_km']} km, {stop['estimated_time_min']} min, Energy: {stop['estimated_distance_km'] * 0.2:.2f} kWh")
        
        logger.info(f"✅ Route optimized: {total_distance:.1f}km, {total_duration:.1f}min, {len(optimized_route.get('geometry', []))} road points")
        
        return {
            'optimized_stops': optimized_stops,
            'total_distance_km': round(total_distance, 2),
            'total_duration_minutes': round(total_duration, 2),
            'geometry': optimized_route.get('geometry', []),
            'simulation_complete': True,
            'message': 'Route optimized successfully with road routing'
        }
        
    except Exception as e:
        logger.error(f"Route optimization error: {str(e)}")
        raise

@app.route('/health', methods=['GET'])
def health_check():
    return jsonify({'status': 'healthy', 'service': 'python-routing'})

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True)