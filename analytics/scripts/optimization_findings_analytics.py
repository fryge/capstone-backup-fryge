"""
Optimization Findings Tab Analytics
Computes algorithm recommendations and sensitivity analysis
"""
import sys
from pathlib import Path
import json
import numpy as np

# Add parent directory to path for imports
sys.path.insert(0, str(Path(__file__).parent.parent))

from utils.data_loader import load_data, safe_json_serialize

def generate():
    """Generate optimization findings analytics"""
    combined_data, ice_data, ev_data, combined_data_raw, ice_data_raw, ev_data_raw = load_data()
    
    # 1. Algorithm Performance Comparison (EV vs ICE)
    ice_performance = {
        'vehicle_type': 'ICE',
        'avg_energy_per_km': float(ice_data['energy_per_km'].mean()),
        'avg_emissions_per_km': float(ice_data['emissions_per_km'].mean()),
        'avg_cost_per_route': float(ice_data['cost_per_route'].mean()),
        'total_routes': len(ice_data['route_id'].unique()),
        'avg_efficiency': float(ice_data['Distance(km)'].sum() / ice_data['Energy (kWh)'].sum()) if ice_data['Energy (kWh)'].sum() > 0 else 0,
        'best_conditions': ['Highway driving', 'Steady speeds', 'Minimal stops'],
        'worst_conditions': ['Stop-and-go traffic', 'Short trips', 'Frequent acceleration']
    }
    
    ev_performance = {
        'vehicle_type': 'EV',
        'avg_energy_per_km': float(ev_data['energy_per_km'].mean()),
        'avg_emissions_per_km': float(ev_data['emissions_per_km'].mean()),
        'avg_cost_per_route': float(ev_data['cost_per_route'].mean()),
        'total_routes': len(ev_data['route_id'].unique()),
        'avg_efficiency': float(ev_data['Distance(km)'].sum() / ev_data['Energy (kWh)'].sum()) if ev_data['Energy (kWh)'].sum() > 0 else 0,
        'best_conditions': ['Flat terrain', 'Regenerative braking opportunities', 'Moderate speeds'],
        'worst_conditions': ['Steep inclines', 'High speeds', 'Extreme temperatures']
    }
    
    # 2. Routing Factor Recommendations
    # Calculate which factors have strongest correlation with efficiency
    correlations = {
        'elevation_gain': abs(float(combined_data['Elevation Gain(m)'].corr(combined_data['energy_per_km']))),
        'slope': abs(float(combined_data['Slope Percent'].corr(combined_data['energy_per_km']))),
        'distance': abs(float(combined_data['Distance(km)'].corr(combined_data['Energy (kWh)']))),
    }
    
    # Determine priority factors for each vehicle type
    ice_priority_factors = [
        {
            'factor': 'Distance Optimization',
            'importance': 'High',
            'recommendation': 'Minimize total travel distance to reduce fuel consumption',
            'impact_score': correlations['distance'] * 100
        },
        {
            'factor': 'Traffic Avoidance',
            'importance': 'High',
            'recommendation': 'Avoid congested routes to maintain steady speeds',
            'impact_score': 85
        },
        {
            'factor': 'Road Quality',
            'importance': 'Medium',
            'recommendation': 'Prefer highways and primary roads for better fuel efficiency',
            'impact_score': 65
        }
    ]
    
    ev_priority_factors = [
        {
            'factor': 'Elevation Gain',
            'importance': 'High',
            'recommendation': 'Minimize uphill segments; EVs are sensitive to elevation changes',
            'impact_score': correlations['elevation_gain'] * 100
        },
        {
            'factor': 'Regenerative Braking',
            'importance': 'High',
            'recommendation': 'Prefer routes with controlled descents to recover energy',
            'impact_score': correlations['slope'] * 100
        },
        {
            'factor': 'Distance Optimization',
            'importance': 'Medium',
            'recommendation': 'Balance distance with range limitations',
            'impact_score': correlations['distance'] * 80
        }
    ]
    
    routing_factors = {
        'ice': ice_priority_factors,
        'ev': ev_priority_factors
    }
    
    # 3. Sensitivity Analysis (how much energy changes when factors change)
    baseline_energy = float(combined_data['Energy (kWh)'].mean())
    
    # Calculate energy change for +10% and -10% changes in each factor
    sensitivity = []
    
    for factor_name, column in [
        ('Distance', 'Distance(km)'),
        ('Elevation Gain', 'Elevation Gain(m)'),
        ('Slope', 'Slope Percent')
    ]:
        # Get routes with high values (90th percentile) vs low values (10th percentile)
        high_threshold = combined_data[column].quantile(0.9)
        low_threshold = combined_data[column].quantile(0.1)
        
        high_routes = combined_data[combined_data[column] >= high_threshold]
        low_routes = combined_data[combined_data[column] <= low_threshold]
        
        high_energy = float(high_routes['Energy (kWh)'].mean())
        low_energy = float(low_routes['Energy (kWh)'].mean())
        
        sensitivity_score = ((high_energy - low_energy) / baseline_energy * 100) if baseline_energy > 0 else 0
        
        sensitivity.append({
            'factor': factor_name,
            'energy_increase_high': high_energy,
            'energy_decrease_low': low_energy,
            'sensitivity_percent': float(sensitivity_score),
            'recommendation': 'Critical factor' if sensitivity_score > 20 else 'Moderate factor' if sensitivity_score > 10 else 'Minor factor'
        })
    
    # 4. Optimization Opportunities
    # Find routes with high improvement potential (high energy per km but common routes)
    route_frequency = combined_data.groupby('route_id').size().reset_index(name='frequency')
    route_efficiency = combined_data.groupby('route_id')['energy_per_km'].mean().reset_index()
    
    route_analysis = route_frequency.merge(route_efficiency, on='route_id')
    
    # High frequency + high energy per km = optimization opportunity
    high_frequency_threshold = route_analysis['frequency'].quantile(0.75)
    high_energy_threshold = route_analysis['energy_per_km'].quantile(0.75)
    
    optimization_opportunities = route_analysis[
        (route_analysis['frequency'] >= high_frequency_threshold) &
        (route_analysis['energy_per_km'] >= high_energy_threshold)
    ]
    
    opportunities = []
    for _, route in optimization_opportunities.head(5).iterrows():
        route_details = combined_data[combined_data['route_id'] == route['route_id']].iloc[0]
        opportunities.append({
            'route_id': route['route_id'],
            'origin': route_details['Origin'],
            'destination': route_details['Destination'],
            'frequency': int(route['frequency']),
            'current_energy_per_km': float(route['energy_per_km']),
            'potential_savings_percent': float(
                ((route['energy_per_km'] - route_efficiency['energy_per_km'].quantile(0.25)) / 
                 route['energy_per_km'] * 100) if route['energy_per_km'] > 0 else 0
            )
        })
    
    # 5. Trade-off Analysis (Radar Chart Data)
    tradeoff_metrics = {
        'ice': {
            'energy_efficiency': min(100, ice_performance['avg_efficiency'] * 10),
            'emissions': max(0, 100 - ice_performance['avg_emissions_per_km'] * 100),
            'cost': max(0, 100 - ice_performance['avg_cost_per_route'] * 10),
            'reliability': 85,  # ICE generally more predictable range
            'infrastructure': 95  # More refueling stations
        },
        'ev': {
            'energy_efficiency': min(100, ev_performance['avg_efficiency'] * 10),
            'emissions': max(0, 100 - ev_performance['avg_emissions_per_km'] * 100),
            'cost': max(0, 100 - ev_performance['avg_cost_per_route'] * 10),
            'reliability': 75,  # Range anxiety factor
            'infrastructure': 60  # Fewer charging stations
        }
    }
    
    # Compile results
    analytics = {
        'algorithm_comparison': {
            'ice': ice_performance,
            'ev': ev_performance
        },
        'routing_factors': routing_factors,
        'sensitivity_analysis': sensitivity,
        'optimization_opportunities': opportunities,
        'tradeoff_metrics': tradeoff_metrics,
        'summary': {
            'recommended_vehicle_type': 'EV' if ev_performance['avg_energy_per_km'] < ice_performance['avg_energy_per_km'] else 'ICE',
            'total_optimization_potential': float(sum([opp['potential_savings_percent'] for opp in opportunities])),
            'most_sensitive_factor': max(sensitivity, key=lambda x: abs(x['sensitivity_percent']))['factor'] if sensitivity else 'N/A'
        }
    }
    
    # Save to output directory
    output_path = Path(__file__).parent.parent / 'output' / 'optimization_findings_analytics.json'
    with open(output_path, 'w') as f:
        json.dump(analytics, f, indent=2, default=safe_json_serialize)
    
    return analytics

if __name__ == "__main__":
    generate()
    print("✓ optimization_findings_analytics.json generated")
