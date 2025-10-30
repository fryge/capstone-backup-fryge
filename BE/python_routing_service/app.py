from flask import Flask, request, jsonify
from flask_cors import CORS
import os
from dotenv import load_dotenv
from route_optimizer import RouteOptimizer
from route_api_client import RouteAPIClient
from route_data_models import Route, Stop, Depot

load_dotenv()

# Check if API key is set
if not os.getenv('ORS_API_KEY'):
    print("⚠️ WARNING: ORS_API_KEY not set in environment variables")
    print("Please add ORS_API_KEY to your .env file")
    
app = Flask(__name__)
CORS(app)

# Initialize API client (gets API key from environment automatically)
api_client = RouteAPIClient()

depot = Depot(latitude=14.5378, longitude=120.9983, name="Depot")
optimizer = RouteOptimizer(api_client, depot)

@app.route('/health', methods=['GET'])
def health_check():
    return jsonify({
        'status': 'healthy', 
        'service': 'routing',
        'api_key_configured': bool(os.getenv('ORS_API_KEY'))
    })

@app.route('/optimize-routes', methods=['POST'])
def optimize_routes():
    """Main optimization endpoint"""
    try:
        # Get JSON data from request
        data = request.json
        clusters = data.get('clusters', [])
        
        routes = []
        
        # Process each cluster
        for cluster in clusters:
            # Convert to Stop objects
            stops = [
                Stop(
                    latitude=s['latitude'],
                    longitude=s['longitude'],
                    stop_number=s['stop_number'],
                    service_time_minutes=s.get('service_time_minutes', 15)
                )
                for s in cluster['stops']
            ]
            
            # Create Route object
            route = Route(
                route_id=cluster['cluster_id'],
                vehicle_id=cluster['vehicle_id'],
                stops=stops
            )
            routes.append(route)
        
        # Optimize all routes
        results = optimizer.optimize_multiple_routes(
            routes, 
            optimize_order=True
        )
        
        # Calculate summary statistics
        summary = {
            'total_routes': len(results),
            'total_distance_km': sum(r['total_distance_km'] for r in results),
            'total_duration_minutes': sum(r['total_duration_minutes'] for r in results),
            'total_service_time_minutes': sum(r['total_service_time_minutes'] for r in results),
            'total_stops': sum(r.get('number_of_stops', 0) for r in results),
            'total_savings_km': sum(r.get('savings_km', 0) for r in results),
            'average_savings_percent': sum(r.get('savings_percent', 0) for r in results) / len(results) if results else 0
        }
        
        # Save cache to disk
        api_client.save_cache()
        
        # Return results with summary
        return jsonify({
            'status': 'success', 
            'routes': results,
            'summary': summary
        })
        
    except Exception as e:
        # Return error
        return jsonify({'status': 'error', 'message': str(e)}), 500
    
if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True)