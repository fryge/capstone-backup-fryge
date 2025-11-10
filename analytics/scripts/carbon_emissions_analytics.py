"""
Carbon Emissions Tab Analytics
Computes emissions data for the Carbon Emissions dashboard tab
"""
import sys
from pathlib import Path
import json
import pandas as pd

# Add parent directory to path for imports
sys.path.insert(0, str(Path(__file__).parent.parent))

from utils.data_loader import load_data, safe_json_serialize

def generate():
    """Generate carbon emissions analytics"""
    combined_data, ice_data, ev_data, combined_data_raw, ice_data_raw, ev_data_raw = load_data()
    combined_data['vehicle_type'] = combined_data['vehicle_type'].str.strip().str.lower()

    # 1. Total Emissions by Vehicle Type
    # Filter out rows where 'Distance(km)' is not positive for combined data
    combined_data_filtered = combined_data_raw[combined_data_raw['Distance(km)'] > 0]
    
    # Calculate per-trip emission ranges for Vehicle Emissions Legend
    ice_trips = ice_data_raw[ice_data_raw['Emissions (kg CO2)'] > 0]
    ev_trips = ev_data_raw[ev_data_raw['Emissions (kg CO2)'] > 0]
    
    ice_emission_min = float(ice_trips['Emissions (kg CO2)'].quantile(0.10))
    ice_emission_max = float(ice_trips['Emissions (kg CO2)'].quantile(0.90))
    ev_emission_min = float(ev_trips['Emissions (kg CO2)'].quantile(0.10))
    ev_emission_max = float(ev_trips['Emissions (kg CO2)'].quantile(0.90))

    total_emissions_ice = float(ice_data_raw['Emissions (kg CO2)'].sum())
    total_emissions_ev = float(ev_data_raw['Emissions (kg CO2)'].sum())
    total_emissions_combined = float(combined_data_filtered['Emissions (kg CO2)'].sum())
    
    pollution_prevented = total_emissions_ice - total_emissions_ev
    reduction_percentage = (pollution_prevented / total_emissions_ice * 100) if total_emissions_ice > 0 else 0
    
    # Pollution Prevented (contextual, potential savings views)
    # Prepare raw totals used for contextual comparisons
    total_distance_ev_raw = float(ev_data_raw['Distance(km)'].sum())
    total_distance_ice_raw = float(ice_data_raw['Distance(km)'].sum())
    total_emissions_ev_raw = float(ev_data_raw['Emissions (kg CO2)'].sum())
    total_emissions_ice_raw = float(ice_data_raw['Emissions (kg CO2)'].sum())

    # EV contextual pollution prevented:
    # "If our EV trips were driven by ICE with our ICE fleet’s intensity, how much would we have emitted extra?"
    emissions_intensity_ice_for_context = (total_emissions_ice / total_distance_ice_raw) if total_distance_ice_raw > 0 else 0
    pollution_prevented_ev_contextual = max(0.0, (total_distance_ev_raw * emissions_intensity_ice_for_context) - total_emissions_ev_raw)

    # ICE contextual potential savings:
    # "If our ICE trips were driven by EVs with our EV fleet’s intensity, how much could have been saved?"
    if total_distance_ev_raw > 0:
        hypothetical_ev_for_ice = total_distance_ice_raw * (total_emissions_ev_raw / total_distance_ev_raw)
        pollution_prevented_ice_contextual = max(0.0, total_emissions_ice_raw - hypothetical_ev_for_ice)
    else:
        pollution_prevented_ice_contextual = 0.0
    
    # 2. Emissions Intensity (per km)
    total_distance_ice = float(ice_data_raw['Distance(km)'].sum())
    total_distance_ev = float(ev_data_raw['Distance(km)'].sum())
    total_distance_combined = float(combined_data_filtered['Distance(km)'].sum())
    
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
    monthly_emissions_ice = ice_data_raw.groupby(pd.to_datetime(ice_data_raw['date_id'], format='%m%d%Y').dt.strftime('%Y-%m')).agg(
        emissions=('Emissions (kg CO2)', 'sum')
    ).reset_index().rename(columns={'date_id': 'month'})
    monthly_emissions_ice['vehicle_type'] = 'ice'

    monthly_emissions_ev = ev_data_raw.groupby(pd.to_datetime(ev_data_raw['date_id'], format='%m%d%Y').dt.strftime('%Y-%m')).agg(
        emissions=('Emissions (kg CO2)', 'sum')
    ).reset_index().rename(columns={'date_id': 'month'})
    monthly_emissions_ev['vehicle_type'] = 'ev'

    monthly_emissions = pd.concat([monthly_emissions_ice, monthly_emissions_ev], ignore_index=True)
    
    # Sort by year_month to ensure correct chronological order
    monthly_emissions['month'] = pd.to_datetime(monthly_emissions['month'])
    monthly_emissions = monthly_emissions.sort_values(by='month').reset_index(drop=True)
    monthly_emissions['month'] = monthly_emissions['month'].dt.strftime('%Y-%m')
    
    monthly_trend = []
    for _, row in monthly_emissions.iterrows():
        monthly_trend.append({
            'month': row['month'],
            'vehicle_type': row['vehicle_type'],
            'emissions': float(row['emissions'])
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
    
    # 7. Per-Vehicle Emissions Data
    # Group by vehicle_used (plate number) and calculate emissions
    ev_per_vehicle = ev_data_raw.groupby('vehicle_used').agg({
        'Distance(km)': 'sum',
        'Emissions (kg CO2)': 'sum'
    }).reset_index()
    
    ice_per_vehicle = ice_data_raw.groupby('vehicle_used').agg({
        'Distance(km)': 'sum',
        'Emissions (kg CO2)': 'sum'
    }).reset_index()
    
    # Merge EV and ICE data
    per_vehicle_data = []
    all_vehicles = set(ev_per_vehicle['vehicle_used'].tolist() + ice_per_vehicle['vehicle_used'].tolist())
    
    for vehicle in all_vehicles:
        ev_row = ev_per_vehicle[ev_per_vehicle['vehicle_used'] == vehicle]
        ice_row = ice_per_vehicle[ice_per_vehicle['vehicle_used'] == vehicle]
        
        distance = float(ev_row['Distance(km)'].iloc[0]) if len(ev_row) > 0 else (float(ice_row['Distance(km)'].iloc[0]) if len(ice_row) > 0 else 0)
        ev_emissions_kg = float(ev_row['Emissions (kg CO2)'].iloc[0]) if len(ev_row) > 0 else 0
        ice_emissions_kg = float(ice_row['Emissions (kg CO2)'].iloc[0]) if len(ice_row) > 0 else 0
        
        # Calculate prevented emissions and trees saved
        prevented_kg = ice_emissions_kg - ev_emissions_kg
        trees_saved = round(prevented_kg / 22) if prevented_kg > 0 else 0  # 22 kg CO2 per tree per year
        
        # Determine actual vehicle type based on emissions data
        actual_vehicle_type = "EV" if ev_emissions_kg > 0 else "ICE"

        # Calculate emissions intensity for EV and ICE separately
        per_vehicle_emissions_intensity_ev = (ev_emissions_kg / distance) if distance > 0 else 0
        per_vehicle_emissions_intensity_ice = (ice_emissions_kg / distance) if distance > 0 else 0

        # Risk bands based on comparison to 0.231 kg/km standard
        def calculate_risk_band(intensity):
            if intensity > 0.25:  # Worse than industry standard
                return "High"
            elif intensity > 0.15:  # Within acceptable range
                return "Medium"
            else:  # Better than industry standard
                return "Low"
        
        risk_band_ev = calculate_risk_band(per_vehicle_emissions_intensity_ev)
        risk_band_ice = calculate_risk_band(per_vehicle_emissions_intensity_ice)

        per_vehicle_data.append({
            'vehicle_plate': vehicle,
            'total_distance': distance,
            'ice_emissions_kg': ice_emissions_kg,
            'ev_emissions_kg': ev_emissions_kg,
            'prevented_kg': prevented_kg,
            'trees_saved': trees_saved,
            'risk_band_ev': risk_band_ev,
            'risk_band_ice': risk_band_ice,
            'actual_vehicle_type': actual_vehicle_type
        })
    
    # 8. GLEC Compliance (assuming GLEC framework standard is 0.231 kg CO2/km for light vehicles - Philippines baseline)
    glec_standard = 0.231  # kg CO2/km (Philippines baseline)
    
    glec_compliance_score_ev = max(0, min(100, (1 - (emissions_intensity_ev / glec_standard)) * 100))
    glec_compliance_score_ice = max(0, min(100, (1 - (emissions_intensity_ice / glec_standard)) * 100))
    glec_compliance_score_all = max(0, min(100, (1 - (emissions_intensity_combined / glec_standard)) * 100))

    # 8. Energy Efficiency
    ev_efficiency = ev_data_raw['Distance(km)'].sum() / ev_data_raw['Energy (kWh)'].sum() if ev_data_raw['Energy (kWh)'].sum() > 0 else 0
    ice_efficiency = ice_data_raw['Distance(km)'].sum() / (ice_data_raw['Emissions (kg CO2)'].sum() / 2.31) if ice_data_raw['Emissions (kg CO2)'].sum() > 0 else 0
    
    # Compile results
    analytics = {
        'summary': {
            'total_emissions_ice': total_emissions_ice,
            'total_emissions_ev': total_emissions_ev,
            'total_emissions_combined': total_emissions_combined,
            'pollution_prevented_kg': pollution_prevented,
            'reduction_percentage': reduction_percentage,
            'pollution_prevented_ev_contextual': pollution_prevented_ev_contextual,
            'pollution_prevented_ice_contextual': pollution_prevented_ice_contextual,
            'emissions_intensity_ice': emissions_intensity_ice,
            'emissions_intensity_ev': emissions_intensity_ev,
            'emissions_intensity_combined': emissions_intensity_combined,
            'glec_compliance_score_ev': glec_compliance_score_ev,
            'glec_compliance_score_ice': glec_compliance_score_ice,
            'glec_compliance_score_all': glec_compliance_score_all,
            'ev_efficiency': ev_efficiency,
            'ice_efficiency': ice_efficiency
        },
        'vehicle_emission_ranges': {
            'ice_min_kg': ice_emission_min,
            'ice_max_kg': ice_emission_max,
            'ev_min_kg': ev_emission_min,
            'ev_max_kg': ev_emission_max
        },
        'risk_band_thresholds': {
            'high': 0.25,  # kg CO2/km
            'medium': 0.15,  # kg CO2/km
            'low': 0.0  # kg CO2/km
        },
        'emissions_by_road_type': emissions_by_road_data,
        'emissions_by_slope': emissions_by_slope_data,
        'monthly_trend': monthly_trend,
        'per_vehicle_data': per_vehicle_data
    }
    
    # Save to output directory
    output_path = Path(__file__).parent.parent.parent / 'public' / 'analytics' / 'carbon_emissions_analytics.json'
    with open(output_path, 'w') as f:
        json.dump(analytics, f, indent=2, default=safe_json_serialize)
    
    return analytics

if __name__ == "__main__":
    generate()
    print("✓ carbon_emissions_analytics.json generated")
