from flask import Flask, request, jsonify
from flask_cors import CORS
import os
from route_optimizer import RouteOptimizer
from route_api_client import RouteAPIClient
from route_data_models import Route, Stop, Depot

app = Flask(__name__)
CORS(app)

api_client = RouteAPIClient(
    api_key=os.getenv('ORS_API_KEY', ''),
    cache_file="route_cache.json"
)

depot = Depot(latitude=14.5378, longitude=120.9983, name="Depot")
optimizer = RouteOptimizer(api_client, depot)

@app.route('/health', methods=['GET'])
def health_check():
    return jsonify({'status': 'healthy', 'service': 'routing'})

@app.route('/optimize-routes', methods=['POST'])
def optimize_routes():
    try:
        data = request.json
        clusters = data.get('clusters', [])
        
        routes = []
        for cluster in clusters:
            stops = [
                Stop(
                    latitude=s['latitude'],
                    longitude=s['longitude'],
                    stop_number=s['stop_number'],
                    service_time_minutes=s.get('service_time_minutes', 15)
                )
                for s in cluster['stops']
            ]
            
            route = Route(
                route_id=cluster['cluster_id'],
                vehicle_id=cluster['vehicle_id'],
                stops=stops
            )
            routes.append(route)
        
        results = optimizer.optimize_multiple_routes(routes, optimize_order=True)
        
        api_client.save_cache()
        
        return jsonify({'status': 'success', 'routes': results})
        
    except Exception as e:
        return jsonify({'status': 'error', 'message': str(e)}), 500

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000)