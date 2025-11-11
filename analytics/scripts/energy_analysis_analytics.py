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
        ice_row = cat_data[cat_data['vehicle_type'] == 'ice']
        ev_row = cat_data[cat_data['vehicle_type'] == 'ev']
        
        energy_by_distance_data.append({
            'category': category,
            'ice_energy': round(float(ice_row['Energy (kWh)'].iloc[0]), 3) if not ice_row.empty else 0,
            'ev_energy': round(float(ev_row['Energy (kWh)'].iloc[0]), 3) if not ev_row.empty else 0,
            'ice_energy_per_km': round(float(ice_row['energy_per_km'].iloc[0]), 3) if not ice_row.empty else 0,
            'ev_energy_per_km': round(float(ev_row['energy_per_km'].iloc[0]), 3) if not ev_row.empty else 0
        })
    
    # 2. Energy by Elevation Gain
    elevation_bins = [-0.001, 50, 150, 300, float('inf')]
    elevation_labels = ['Flat (0-50m gain)', 'Low Rise (50-150m)', 'Moderate (150-300m)', 'High Climb (300m+)']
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
        ice_row = cat_data[cat_data['vehicle_type'] == 'ice']
        ev_row = cat_data[cat_data['vehicle_type'] == 'ev']
        
        energy_by_elevation_data.append({
            'category': category,
            'ice_energy': round(float(ice_row['Energy (kWh)'].iloc[0]), 3) if not ice_row.empty else 0,
            'ev_energy': round(float(ev_row['Energy (kWh)'].iloc[0]), 3) if not ev_row.empty else 0,
            'ice_energy_per_km': round(float(ice_row['energy_per_km'].iloc[0]), 3) if not ice_row.empty else 0,
            'ev_energy_per_km': round(float(ev_row['energy_per_km'].iloc[0]), 3) if not ev_row.empty else 0
        })
    
    # 4. Energy by Slope Category (already computed in data_loader)
    energy_by_slope = combined_data.groupby(['slope_category', 'vehicle_type']).agg({
        'Energy (kWh)': 'mean',
        'energy_per_km': 'mean'
    }).reset_index()
    
    energy_by_slope_data = []
    for slope in energy_by_slope['slope_category'].unique():
        slope_data = energy_by_slope[energy_by_slope['slope_category'] == slope]
        ice_row = slope_data[slope_data['vehicle_type'] == 'ice']
        ev_row = slope_data[slope_data['vehicle_type'] == 'ev']
        
        energy_by_slope_data.append({
            'slope_category': slope,
            'ice_energy': round(float(ice_row['Energy (kWh)'].iloc[0]), 3) if not ice_row.empty else 0,
            'ev_energy': round(float(ev_row['Energy (kWh)'].iloc[0]), 3) if not ev_row.empty else 0,
            'ice_energy_per_km': round(float(ice_row['energy_per_km'].iloc[0]), 3) if not ice_row.empty else 0,
            'ev_energy_per_km': round(float(ev_row['energy_per_km'].iloc[0]), 3) if not ev_row.empty else 0
        })
    
    # 5. Summary Statistics
    # Calculate high consumption routes count
    mean_energy = combined_data['Energy (kWh)'].mean()
    std_energy = combined_data['Energy (kWh)'].std()
    high_consumption_threshold = mean_energy + (2 * std_energy) # Mean + 2 standard deviations as threshold

    high_consumption_routes_count_ev = ev_data[ev_data['Energy (kWh)'] > high_consumption_threshold].shape[0]
    high_consumption_routes_count_ice = ice_data[ice_data['Energy (kWh)'] > high_consumption_threshold].shape[0]
    high_consumption_routes_count_all = combined_data[combined_data['Energy (kWh)'] > high_consumption_threshold].shape[0]

    summary = {
        "total_trips_ev": int(ev_data.shape[0]),
        "total_trips_ice": int(ice_data.shape[0]),
        "total_trips_all": int(combined_data.shape[0]),
        "average_energy_consumption_ev": ev_data['Energy (kWh)'].mean() if not ev_data.empty else 0,
        "average_energy_consumption_ice": ice_data['Energy (kWh)'].mean() if not ice_data.empty else 0,
        "average_energy_consumption_all": combined_data['Energy (kWh)'].mean() if not combined_data.empty else 0,
        "total_energy_consumption_ev": ev_data['Energy (kWh)'].sum(),
        "total_energy_consumption_ice": ice_data['Energy (kWh)'].sum(),
        "total_energy_consumption_all": combined_data['Energy (kWh)'].sum(),
        "peak_energy_consumption_ev": ev_data['Energy (kWh)'].max() if not ev_data.empty else 0,
        "peak_energy_consumption_ice": ice_data['Energy (kWh)'].max() if not ice_data.empty else 0,
        "peak_energy_consumption_all": combined_data['Energy (kWh)'].max() if not combined_data.empty else 0,
        "high_consumption_routes_count_ev": high_consumption_routes_count_ev,
        "high_consumption_routes_count_ice": high_consumption_routes_count_ice,
        "high_consumption_routes_count_all": high_consumption_routes_count_all,
        "high_consumption_threshold": high_consumption_threshold,
    }
    
    # Calculate energy_efficiency_improvement
    average_energy_per_km_ice = ice_data['energy_per_km'].mean() if not ice_data.empty else 0
    average_energy_per_km_ev = ev_data['energy_per_km'].mean() if not ev_data.empty else 0

    if average_energy_per_km_ice != 0:
        energy_efficiency_improvement = ((average_energy_per_km_ice - average_energy_per_km_ev) / average_energy_per_km_ice) * 100
    else:
        energy_efficiency_improvement = 0.0
    summary['energy_efficiency_improvement'] = round(energy_efficiency_improvement, 2)
    
    def generate_insights(combined_data, ice_data, ev_data, summary):
        insights = {}

        # Insight 1: Slope Efficiency Advantage
        # Compare EV vs ICE energy_per_km in steepest uphill slope category
        steep_slope_ev = combined_data[(combined_data['slope_category'] == 'Steep (>10%)') & (combined_data['vehicle_type'] == 'ev')]['energy_per_km'].mean()
        steep_slope_ice = combined_data[(combined_data['slope_category'] == 'Steep (>10%)') & (combined_data['vehicle_type'] == 'ice')]['energy_per_km'].mean()

        if not pd.isna(steep_slope_ev) and not pd.isna(steep_slope_ice) and steep_slope_ice > 0:
            if steep_slope_ev < steep_slope_ice:
                insights['slope_efficiency_advantage'] = "EVs are more energy efficient than ICE vehicles on steep uphill slopes due to regenerative braking."
            else:
                insights['slope_efficiency_advantage'] = "ICE vehicles are comparable or more efficient than EVs on steep uphill slopes."
        else:
            insights['slope_efficiency_advantage'] = "Data is insufficient to compare EV and ICE efficiency on steep slopes."

        # Insight 2: Elevation Impact Hotspot
        # Identify elevation category where EVs consume more energy than ICE, if any.
        if not ev_data.empty and not ice_data.empty:
            ev_energy_by_elevation = ev_data.groupby('elevation_category')['Energy (kWh)'].mean()
            ice_energy_by_elevation = ice_data.groupby('elevation_category')['Energy (kWh)'].mean()

            if not ev_energy_by_elevation.empty and not ice_energy_by_elevation.empty:
                ev_hotspot_category = None
                max_ev_consumption_in_hotspot = -1

                for category in ev_energy_by_elevation.index:
                    ev_consumption = ev_energy_by_elevation.get(category, 0)
                    ice_consumption = ice_energy_by_elevation.get(category, 0)

                    if ev_consumption > ice_consumption:
                        if ev_consumption > max_ev_consumption_in_hotspot:
                            max_ev_consumption_in_hotspot = ev_consumption
                            ev_hotspot_category = category
                
                if ev_hotspot_category:
                    insights['elevation_impact_hotspot'] = f"EVs face higher energy consumption in '{ev_hotspot_category}' profiles compared to ICE vehicles."
                else:
                    insights['elevation_impact_hotspot'] = "EVs demonstrate consistent energy performance across various elevation profiles, often outperforming ICE vehicles, indicating strong adaptability."
            else:
                insights['elevation_impact_hotspot'] = "Data is insufficient for EV elevation impact comparison."
        else:
            insights['elevation_impact_hotspot'] = "Data is insufficient for EV or ICE elevation impact."

        # Insight 3: High Consumption Segment Driver
        # Determine if distance or elevation is a stronger driver for high consumption segments (overall)
        high_consumption_segments = combined_data[combined_data['Energy (kWh)'] > summary['high_consumption_threshold']]

        if not high_consumption_segments.empty:
            avg_distance_high_consumption = high_consumption_segments['Distance(km)'].mean()
            avg_elevation_high_consumption = high_consumption_segments['Elevation Gain(m)'].mean()

            avg_distance_all = combined_data['Distance(km)'].mean()
            avg_elevation_all = combined_data['Elevation Gain(m)'].mean()

            distance_factor = avg_distance_high_consumption / avg_distance_all
            elevation_factor = avg_elevation_high_consumption / avg_elevation_all

            if distance_factor > elevation_factor:
                insights['high_consumption_segment_driver'] = "Longer distances are a primary factor contributing to higher energy consumption."
            else:
                insights['high_consumption_segment_driver'] = "Higher elevation gains are a primary factor contributing to higher energy consumption."
        else:
            insights['high_consumption_segment_driver'] = "Data is insufficient to determine primary drivers for high consumption segments."
        return insights

    insights = generate_insights(combined_data, ice_data, ev_data, summary)

    # Compile results
    analytics = {
        'summary': summary,
        'insights': insights,
        'energy_by_distance': energy_by_distance_data,
        'energy_by_elevation': energy_by_elevation_data,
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
