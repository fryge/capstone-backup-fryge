"""
Carbon Emissions Tab Analytics
Computes emissions data for the Carbon Emissions dashboard tab
"""
import sys
from pathlib import Path
import json

# Add parent directory to path for imports
sys.path.insert(0, str(Path(__file__).parent.parent))

from utils.data_loader import load_data, safe_json_serialize

def generate():
    """Generate carbon emissions analytics"""
    combined_data, ice_data, ev_data = load_data()
    
    # 1. Total Emissions by Vehicle Type
    total_emissions_ice = float(ice_data['Emissions (kg CO2)'].sum())
    total_emissions_ev = float(ev_data['Emissions (kg CO2)'].sum())
    total_emissions_combined = float(combined_data['Emissions (kg CO2)'].sum())
    
    pollution_prevented = total_emissions_ice - total_emissions_ev
    reduction_percentage = (pollution_prevented / total_emissions_ice * 100) if total_emissions_ice > 0 else 0
    
    # 2. Emissions Intensity (per km)
    total_distance_ice = float(ice_data['Distance(km)'].sum())
    total_distance_ev = float(ev_data['Distance(km)'].sum())
    total_distance_combined = float(combined_data['Distance(km)'].sum())
    
    emissions_intensity_ice = total_emissions_ice / total_distance_ice if total_distance_ice > 0 else 0
    emissions_intensity_ev = total_emissions_ev / total_distance_ev if total_distance_ev > 0 else 0
    emissions_intensity_combined = total_emissions_combined / total_distance_combined if total_distance_combined > 0 else 0
    
    # 3. Emissions by Road Type
    emissions_by_road = combined_data.groupby(['Road_Type', 'vehicle_type']).agg({
        'Emissions (kg CO2)': 'mean',
        'emissions_per_km': 'mean'
    }).reset_index()
    
    emissions_by_road_data = []
    for road_type in emissions_by_road['Road_Type'].unique():
        road_data = emissions_by_road[emissions_by_road['Road_Type'] == road_type]
        ice_row = road_data[road_data['vehicle_type'] == 'ICE']
        ev_row = road_data[road_data['vehicle_type'] == 'EV']
        
        emissions_by_road_data.append({
            'road_type': road_type,
            'ice_emissions': float(ice_row['Emissions (kg CO2)'].iloc[0]) if len(ice_row) > 0 else 0,
            'ev_emissions': float(ev_row['Emissions (kg CO2)'].iloc[0]) if len(ev_row) > 0 else 0,
            'ice_emissions_per_km': float(ice_row['emissions_per_km'].iloc[0]) if len(ice_row) > 0 else 0,
            'ev_emissions_per_km': float(ev_row['emissions_per_km'].iloc[0]) if len(ev_row) > 0 else 0,
        })
    
    # 4. Emissions by Slope Category
    emissions_by_slope = combined_data.groupby(['slope_category', 'vehicle_type']).agg({
        'Emissions (kg CO2)': 'mean',
        'emissions_per_km': 'mean'
    }).reset_index()
    
    emissions_by_slope_data = []
    for slope in emissions_by_slope['slope_category'].unique():
        slope_data = emissions_by_slope[emissions_by_slope['slope_category'] == slope]
        ice_row = slope_data[slope_data['vehicle_type'] == 'ICE']
        ev_row = slope_data[slope_data['vehicle_type'] == 'EV']
        
        emissions_by_slope_data.append({
            'slope_category': slope,
            'ice_emissions': float(ice_row['Emissions (kg CO2)'].iloc[0]) if len(ice_row) > 0 else 0,
            'ev_emissions': float(ev_row['Emissions (kg CO2)'].iloc[0]) if len(ev_row) > 0 else 0,
            'ice_emissions_per_km': float(ice_row['emissions_per_km'].iloc[0]) if len(ice_row) > 0 else 0,
            'ev_emissions_per_km': float(ev_row['emissions_per_km'].iloc[0]) if len(ev_row) > 0 else 0,
        })
    
    # 5. Monthly Emissions Trend
    monthly_emissions = combined_data.groupby(['month', 'vehicle_type']).agg({
        'Emissions (kg CO2)': 'sum'
    }).reset_index()
    
    monthly_trend = []
    for _, row in monthly_emissions.iterrows():
        monthly_trend.append({
            'month': row['month'],
            'vehicle_type': row['vehicle_type'],
            'emissions': float(row['Emissions (kg CO2)'])
        })
    
    # 6. Vehicle Comparison Table (top emitters)
    vehicle_emissions = combined_data.groupby(['Vehicle Plate', 'vehicle_type']).agg({
        'Emissions (kg CO2)': 'sum',
        'Distance(km)': 'sum',
        'emissions_per_km': 'mean'
    }).reset_index()
    
    top_emitters = vehicle_emissions.nlargest(10, 'Emissions (kg CO2)')
    vehicle_comparison = []
    for _, row in top_emitters.iterrows():
        vehicle_comparison.append({
            'vehicle_plate': row['Vehicle Plate'],
            'vehicle_type': row['vehicle_type'],
            'total_emissions': float(row['Emissions (kg CO2)']),
            'total_distance': float(row['Distance(km)']),
            'emissions_per_km': float(row['emissions_per_km'])
        })
    
    # 7. GLEC Compliance (assuming GLEC framework standard is 0.15 kg CO2/km for light vehicles)
    glec_standard = 0.15  # kg CO2/km
    glec_compliance_score = max(0, min(100, (1 - (emissions_intensity_combined / glec_standard)) * 100))
    
    # Compile results
    analytics = {
        'summary': {
            'total_emissions_ice': total_emissions_ice,
            'total_emissions_ev': total_emissions_ev,
            'total_emissions_combined': total_emissions_combined,
            'pollution_prevented_kg': pollution_prevented,
            'reduction_percentage': reduction_percentage,
            'emissions_intensity_ice': emissions_intensity_ice,
            'emissions_intensity_ev': emissions_intensity_ev,
            'emissions_intensity_combined': emissions_intensity_combined,
            'glec_compliance_score': glec_compliance_score
        },
        'emissions_by_road_type': emissions_by_road_data,
        'emissions_by_slope': emissions_by_slope_data,
        'monthly_trend': monthly_trend,
        'vehicle_comparison': vehicle_comparison
    }
    
    # Save to output directory
    output_path = Path(__file__).parent.parent.parent / 'public' / 'analytics' / 'carbon_emissions_analytics.json'
    with open(output_path, 'w') as f:
        json.dump(analytics, f, indent=2, default=safe_json_serialize)
    
    return analytics

if __name__ == "__main__":
    generate()
    print("✓ carbon_emissions_analytics.json generated")
