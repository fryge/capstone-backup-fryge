"""
Energy Analysis Tab Analytics
Computes energy consumption patterns across different categories
"""
import sys
from pathlib import Path
import json
import pandas as pd

# Add parent directory to path for imports
sys.path.insert(0, str(Path(__file__).parent.parent))

from utils.data_loader import load_data, safe_json_serialize

def generate():
    """Generate energy analysis analytics"""
    combined_data, ice_data, ev_data, combined_data_raw, ice_data_raw, ev_data_raw = load_data()
    
    # Calculate energy_per_km for all relevant dataframes, handling division by zero
    for df in [combined_data, ice_data, ev_data]:
        df['energy_per_km'] = df.apply(
            lambda row: row['Energy (kWh)'] / row['Distance(km)'] if row['Distance(km)'] != 0 else 0,
            axis=1
        )

    combined_data['vehicle_type'] = combined_data['vehicle_type'].str.strip().str.lower()
    
    # 1. Energy by Segment Distance
    distance_bins = [0, 5, 10, 20, 50, float('inf')]
    distance_labels = ['0-5km', '5-10km', '10-20km', '20-50km', '50km+']
    combined_data['distance_category'] = pd.cut(
        combined_data['Distance(km)'], 
        bins=distance_bins, 
        labels=distance_labels
    )
    
    energy_by_distance = combined_data.groupby(['distance_category', 'vehicle_type']).agg({
        'Energy (kWh)': 'mean',
        'energy_per_km': 'mean'
    }).reset_index()
    
    energy_by_distance_data = []
    for category in distance_labels:
        cat_data = energy_by_distance[energy_by_distance['distance_category'] == category]
        ice_row = cat_data[cat_data['vehicle_type'] == 'ICE']
        ev_row = cat_data[cat_data['vehicle_type'] == 'EV']
        
        energy_by_distance_data.append({
            'category': category,
            'ice_energy': float(ice_row['Energy (kWh)'].iloc[0]) if len(ice_row) > 0 else 0,
            'ev_energy': float(ev_row['Energy (kWh)'].iloc[0]) if len(ev_row) > 0 else 0,
            'ice_energy_per_km': float(ice_row['energy_per_km'].iloc[0]) if len(ice_row) > 0 else 0,
            'ev_energy_per_km': float(ev_row['energy_per_km'].iloc[0]) if len(ev_row) > 0 else 0
        })
    
    # 2. Energy by Elevation Gain
    elevation_bins = [0, 50, 100, 200, float('inf')]
    elevation_labels = ['0-50m', '50-100m', '100-200m', '200m+']
    combined_data['elevation_category'] = pd.cut(
        combined_data['Elevation Gain(m)'], 
        bins=elevation_bins, 
        labels=elevation_labels
    )
    
    energy_by_elevation = combined_data.groupby(['elevation_category', 'vehicle_type']).agg({
        'Energy (kWh)': 'mean',
        'energy_per_km': 'mean'
    }).reset_index()
    
    energy_by_elevation_data = []
    for category in elevation_labels:
        cat_data = energy_by_elevation[energy_by_elevation['elevation_category'] == category]
        ice_row = cat_data[cat_data['vehicle_type'] == 'ICE']
        ev_row = cat_data[cat_data['vehicle_type'] == 'EV']
        
        energy_by_elevation_data.append({
            'category': category,
            'ice_energy': float(ice_row['Energy (kWh)'].iloc[0]) if len(ice_row) > 0 else 0,
            'ev_energy': float(ev_row['Energy (kWh)'].iloc[0]) if len(ev_row) > 0 else 0,
            'ice_energy_per_km': float(ice_row['energy_per_km'].iloc[0]) if len(ice_row) > 0 else 0,
            'ev_energy_per_km': float(ev_row['energy_per_km'].iloc[0]) if len(ev_row) > 0 else 0
        })
    
    # 3. Energy by Road Surface/Type
    energy_by_road = combined_data.groupby(['Road_Type', 'vehicle_type']).agg({
        'Energy (kWh)': 'mean',
        'energy_per_km': 'mean',
        'Distance(km)': 'count'  # Number of segments
    }).reset_index()
    
    energy_by_road_data = []
    for road_type in energy_by_road['Road_Type'].unique():
        road_data = energy_by_road[energy_by_road['Road_Type'] == road_type]
        ice_row = road_data[road_data['vehicle_type'] == 'ICE']
        ev_row = road_data[road_data['vehicle_type'] == 'EV']
        
        energy_by_road_data.append({
            'road_type': road_type,
            'ice_energy': float(ice_row['Energy (kWh)'].iloc[0]) if len(ice_row) > 0 else 0,
            'ev_energy': float(ev_row['Energy (kWh)'].iloc[0]) if len(ev_row) > 0 else 0,
            'ice_energy_per_km': float(ice_row['energy_per_km'].iloc[0]) if len(ice_row) > 0 else 0,
            'ev_energy_per_km': float(ev_row['energy_per_km'].iloc[0]) if len(ev_row) > 0 else 0,
            'segment_count': int(ice_row['Distance(km)'].iloc[0]) if len(ice_row) > 0 else 0
        })
    
    # 4. Energy by Slope Category (already computed in data_loader)
    energy_by_slope = combined_data.groupby(['slope_category', 'vehicle_type']).agg({
        'Energy (kWh)': 'mean',
        'energy_per_km': 'mean'
    }).reset_index()
    
    energy_by_slope_data = []
    for slope in energy_by_slope['slope_category'].unique():
        slope_data = energy_by_slope[energy_by_slope['slope_category'] == slope]
        ice_row = slope_data[slope_data['vehicle_type'] == 'ICE']
        ev_row = slope_data[slope_data['vehicle_type'] == 'EV']
        
        energy_by_slope_data.append({
            'slope_category': slope,
            'ice_energy': float(ice_row['Energy (kWh)'].iloc[0]) if len(ice_row) > 0 else 0,
            'ev_energy': float(ev_row['Energy (kWh)'].iloc[0]) if len(ev_row) > 0 else 0,
            'ice_energy_per_km': float(ice_row['energy_per_km'].iloc[0]) if len(ice_row) > 0 else 0,
            'ev_energy_per_km': float(ev_row['energy_per_km'].iloc[0]) if len(ev_row) > 0 else 0
        })
    
    # 5. Summary Statistics
    summary = {
        'total_energy_ice': float(ice_data['Energy (kWh)'].sum()),
        'total_energy_ev': float(ev_data['Energy (kWh)'].sum()),
        'total_energy_all': float(combined_data['Energy (kWh)'].sum()),
        'avg_energy_ice':  float(ice_data_raw['Energy (kWh)'].mean()),
        'avg_energy_ev': float(ev_data_raw['Energy (kWh)'].mean()),
        'avg_energy_all': float(combined_data_raw['Energy (kWh)'].mean()),
        'avg_energy_per_km_ice': float(ice_data['energy_per_km'].mean()),
        'avg_energy_per_km_ev': float(ev_data['energy_per_km'].mean()),
        'avg_energy_per_km_all': float(combined_data['energy_per_km'].mean()),
        'energy_efficiency_improvement': float(
            ((ice_data['energy_per_km'].mean() - ev_data['energy_per_km'].mean()) / 
             ice_data['energy_per_km'].mean() * 100) if ice_data['energy_per_km'].mean() > 0 else 0
        ),
        'high_consumption_routes_percentage_ev': float(
            (ev_data[ev_data['Energy (kWh)'] > 50].shape[0] / ev_data.shape[0] * 100) if ev_data.shape[0] > 0 else 0
        ),
        'high_consumption_routes_percentage_ice': float(
            (ice_data[ice_data['Energy (kWh)'] > 50].shape[0] / ice_data.shape[0] * 100) if ice_data.shape[0] > 0 else 0
        ),
        'high_consumption_routes_percentage_all': float(
            (combined_data[combined_data['Energy (kWh)'] > 50].shape[0] / combined_data.shape[0] * 100) if combined_data.shape[0] > 0 else 0
        )
    }
    
    # Compile results
    analytics = {
        'summary': summary,
        'energy_by_distance': energy_by_distance_data,
        'energy_by_elevation': energy_by_elevation_data,
        'energy_by_road_type': energy_by_road_data,
        'energy_by_slope': energy_by_slope_data
    }
    
    # Save to output directory
    output_path = Path(__file__).parent.parent.parent / 'public' / 'analytics' / 'energy_analysis_analytics.json'
    with open(output_path, 'w') as f:
        json.dump(analytics, f, indent=2, default=safe_json_serialize)
    
    return analytics

if __name__ == "__main__":
    generate()
    print("✓ energy_analysis_analytics.json generated")
