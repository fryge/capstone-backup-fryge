"""
Predictive Insights Tab Analytics
Computes feature importance and prediction model coefficients
"""
import sys
from pathlib import Path
import json
import numpy as np

# Add parent directory to path for imports
sys.path.insert(0, str(Path(__file__).parent.parent))

from utils.data_loader import load_data, safe_json_serialize

def generate():
    """Generate predictive insights analytics"""
    combined_data, ice_data, ev_data = load_data()
    
    # 1. Feature Importance (correlation with energy consumption)
    features = {
        'Distance': 'Distance(km)',
        'Elevation Gain': 'Elevation Gain(m)',
        'Slope': 'Slope Percent',
        'Duration': 'Duration (min)',
    }
    
    feature_importance = []
    for feature_name, column_name in features.items():
        correlation = abs(float(combined_data[column_name].corr(combined_data['Energy (kWh)'])))
        impact_score = correlation * 100  # Convert to 0-100 scale
        
        feature_importance.append({
            'name': feature_name,
            'impact': impact_score,
            'correlation': correlation,
            'category': 'Route' if feature_name in ['Distance', 'Elevation Gain', 'Slope'] else 'External'
        })
    
    # Sort by impact
    feature_importance.sort(key=lambda x: x['impact'], reverse=True)
    
    # 2. Linear Regression Model for Energy Prediction Calculator
    try:
        from sklearn.linear_model import LinearRegression
        from sklearn.model_selection import train_test_split
        from sklearn.metrics import r2_score, mean_absolute_error
        
        # Prepare data for both vehicle types
        models = {}
        
        for vehicle_type, data in [('ICE', ice_data), ('EV', ev_data), ('Combined', combined_data)]:
            # Select features
            X = data[['Distance(km)', 'Elevation Gain(m)', 'Slope Percent']].fillna(0)
            y = data['Energy (kWh)']
            
            # Train model
            X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)
            model = LinearRegression()
            model.fit(X_train, y_train)
            
            # Evaluate
            y_pred = model.predict(X_test)
            r2 = r2_score(y_test, y_pred)
            mae = mean_absolute_error(y_test, y_pred)
            
            models[vehicle_type.lower()] = {
                'intercept': float(model.intercept_),
                'coefficients': {
                    'distance': float(model.coef_[0]),
                    'elevation': float(model.coef_[1]),
                    'slope': float(model.coef_[2])
                },
                'metrics': {
                    'r2_score': float(r2),
                    'mean_absolute_error': float(mae)
                }
            }
    except ImportError:
        # Fallback if sklearn not available
        models = {
            'combined': {
                'intercept': 0.0,
                'coefficients': {
                    'distance': float(combined_data['Energy (kWh)'].mean() / combined_data['Distance(km)'].mean()),
                    'elevation': 0.001,
                    'slope': 0.01
                },
                'metrics': {
                    'r2_score': 0.0,
                    'mean_absolute_error': 0.0
                }
            }
        }
    
    # 3. Scenario Comparison
    # Current scenario (actual averages)
    current_scenario = {
        'name': 'Current Fleet',
        'avg_energy': float(combined_data['Energy (kWh)'].mean()),
        'avg_emissions': float(combined_data['Emissions (kg CO2)'].mean()),
        'avg_distance': float(combined_data['Distance(km)'].mean()),
        'avg_duration': float(combined_data['Duration (min)'].mean())
    }
    
    # Optimized scenario (best performing routes - top 10%)
    threshold = combined_data['energy_per_km'].quantile(0.1)
    optimized_routes = combined_data[combined_data['energy_per_km'] <= threshold]
    
    optimized_scenario = {
        'name': 'Optimized Routes',
        'avg_energy': float(optimized_routes['Energy (kWh)'].mean()),
        'avg_emissions': float(optimized_routes['Emissions (kg CO2)'].mean()),
        'avg_distance': float(optimized_routes['Distance(km)'].mean()),
        'avg_duration': float(optimized_routes['Duration (min)'].mean()),
        'improvement_percent': float(
            ((current_scenario['avg_energy'] - optimized_routes['Energy (kWh)'].mean()) / 
             current_scenario['avg_energy'] * 100) if current_scenario['avg_energy'] > 0 else 0
        )
    }
    
    # Worst-case scenario (bottom 10% efficiency)
    threshold_worst = combined_data['energy_per_km'].quantile(0.9)
    worst_routes = combined_data[combined_data['energy_per_km'] >= threshold_worst]
    
    worst_case_scenario = {
        'name': 'Worst Case Routes',
        'avg_energy': float(worst_routes['Energy (kWh)'].mean()),
        'avg_emissions': float(worst_routes['Emissions (kg CO2)'].mean()),
        'avg_distance': float(worst_routes['Distance(km)'].mean()),
        'avg_duration': float(worst_routes['Duration (min)'].mean())
    }
    
    # 4. Model Performance Summary
    model_summary = {
        'total_data_points': len(combined_data),
        'ice_data_points': len(ice_data),
        'ev_data_points': len(ev_data),
        'features_analyzed': len(features),
        'prediction_accuracy': models.get('combined', {}).get('metrics', {}).get('r2_score', 0) * 100
    }
    
    # Compile results
    analytics = {
        'feature_importance': feature_importance,
        'prediction_models': models,
        'scenarios': {
            'current': current_scenario,
            'optimized': optimized_scenario,
            'worst_case': worst_case_scenario
        },
        'model_summary': model_summary
    }
    
    # Save to output directory
    output_path = Path(__file__).parent.parent / 'output' / 'predictive_insights_analytics.json'
    with open(output_path, 'w') as f:
        json.dump(analytics, f, indent=2, default=safe_json_serialize)
    
    return analytics

if __name__ == "__main__":
    generate()
    print("✓ predictive_insights_analytics.json generated")
