import json
from datetime import datetime
from pathlib import Path
import sys
import pandas as pd

sys.path.append(str(Path(__file__).parent.parent))
from utils.data_loader import load_data, safe_json_serialize


def generate():
    """Generate overview analytics JSON"""

    # ===== LOAD DATA =====
    combined_data, ice_data, ev_data, combined_data_raw, ice_data_raw, ev_data_raw = load_data()

    # ===== EXECUTIVE SUMMARY =====
    total_routes = len(combined_data_raw)
    total_ice_routes = len(ice_data_raw)
    total_ev_routes = len(ev_data_raw)
    ice_distance_count = ice_data_raw['total_distance'].apply(lambda x: pd.notnull(x) and x != "").sum()
    ev_distance_count = ev_data_raw['total_distance'].apply(lambda x: pd.notnull(x) and x != "").sum()

    avg_energy_ice = ice_data_raw['Energy (kWh)'].mean()
    avg_energy_ev = ev_data_raw['Energy (kWh)'].mean()
    energy_savings_pct = ((avg_energy_ice - avg_energy_ev) / avg_energy_ice) * 100

    total_energy_ice = ice_data_raw['Energy (kWh)'].sum()
    total_energy_ev = ev_data_raw['Energy (kWh)'].sum()

    total_emissions_ice = ice_data_raw['Emissions (kg CO2)'].sum()
    total_emissions_ev = ev_data_raw['Emissions (kg CO2)'].sum()
    ave_emissions_ice = ice_data_raw['Emissions (kg CO2)'].mean()
    ave_emissions_ev = ev_data_raw['Emissions (kg CO2)'].mean()
    emissions_reduction = total_emissions_ice - total_emissions_ev
    emissions_reduction_pct = (emissions_reduction / total_emissions_ice) * 100

    # Carbon emissions contextual calculations (matching carbon_emissions_analytics.py)
    # EV contextual pollution prevented: If EV trips were driven by ICE with ICE fleet intensity
    total_distance_ev_raw = ev_data_raw['Distance(km)'].sum()
    total_distance_ice_raw = ice_data_raw['Distance(km)'].sum()
    
    if total_distance_ice_raw > 0:
        emissions_intensity_ice_for_context = total_emissions_ice / total_distance_ice_raw
        pollution_prevented_ev_contextual = max(0.0, (total_distance_ev_raw * emissions_intensity_ice_for_context) - total_emissions_ev)
    else:
        pollution_prevented_ev_contextual = 0.0

    # ICE contextual potential savings: If ICE trips were driven by EVs with EV fleet intensity
    if total_distance_ev_raw > 0:
        hypothetical_ev_for_ice = total_distance_ice_raw * (total_emissions_ev / total_distance_ev_raw)
        pollution_prevented_ice_contextual = max(0.0, total_emissions_ice - hypothetical_ev_for_ice)
    else:
        pollution_prevented_ice_contextual = 0.0

    fleet_avg_efficiency_ev = ev_data['energy_per_km'].mean()
    fleet_avg_efficiency_ice = ice_data['energy_per_km'].mean()
    
    # For ICE vehicles, convert from liters per km to kWh/km equivalent
    # 1 liter of gasoline ≈ 8.76 kWh of energy
    # If energy_per_km for ICE is in liters per km, convert to kWh per km
    # For EV, energy_per_km is already in kWh per km
    ice_efficiency_kwh_per_km = fleet_avg_efficiency_ice * 8.76  # Convert L/km to kWh/km

    total_distance_traveled = combined_data['Distance(km)'].sum()
    avg_distance_per_route = combined_data['Distance(km)'].mean()

    # ===== KEY PERFORMANCE INDICATORS =====
    most_efficient = combined_data.loc[combined_data['energy_per_km'].idxmin()]
    highest_energy = combined_data.loc[combined_data['Energy (kWh)'].idxmax()]
    longest_distance = combined_data.loc[combined_data['Distance(km)'].idxmax()]

    # Most frequent route
    route_counts = combined_data['route_pair'].value_counts()
    most_frequent_route = route_counts.index[0]
    most_frequent_count = route_counts.iloc[0]

    # ===== VEHICLE COMPARISON =====
    vehicle_comparison = (
        combined_data.groupby('vehicle_type')
        .agg({
            'Energy (kWh)': 'mean',
            'Distance(km)': 'mean',
            'Emissions (kg CO2)': 'mean',
            'Duration (min)': 'mean',
            'energy_per_km': 'mean'
        })
        .round(2)
        .reset_index()
    )

    # ===== MONTHLY TREND =====
    monthly_avg = combined_data.groupby(['month', 'vehicle_type'])['Energy (kWh)'].mean().reset_index()
    monthly_avg['month'] = monthly_avg['month'].astype(str)

    # ===== TOP ROUTES BY ENERGY EFFICIENCY =====
    top_efficient_routes = (
        combined_data.groupby('route_pair')
        .agg({
            'energy_per_km': 'mean',
            'Distance(km)': 'mean',
            'vehicle_type': 'first'
        })
        .sort_values('energy_per_km')
        .head(10)
        .reset_index()
        .round(3)
    )

    # ===== TOP PREDICTIVE DRIVERS =====
    predictive_drivers = []

    # Numerical features correlation
    numerical_features = [
        'Distance(km)',
        'Duration (min)',
        'Speed (km/h)',
        'Slope (%)',
        'Elevation Gain (m)'
    ]

    for feature in numerical_features:
        if feature in combined_data.columns and combined_data[feature].dtype in ['int64', 'float64']:
            correlation = combined_data['Energy (kWh)'].corr(combined_data[feature])
            if not pd.isna(correlation):
                predictive_drivers.append({
                    "driver": feature,
                    "type": "numerical",
                    "impact": round(float(correlation), 3)
                })

    # Categorical features impact
    categorical_features = [
        'Road_Type',
        'time_of_day',
        'vehicle_type',
        'slope_category',
        'elevation_category',
        'distance_category'
    ]

    for feature in categorical_features:
        if feature in combined_data.columns:
            mean_energy_by_category = combined_data.groupby(feature)['Energy (kWh)'].mean()
            if not mean_energy_by_category.empty:
                impact_range = mean_energy_by_category.max() - mean_energy_by_category.min()
                predictive_drivers.append({
                    "driver": feature,
                    "type": "categorical",
                    "impact": round(float(impact_range), 3),
                    "details": mean_energy_by_category.round(2).to_dict()
                })

    # Sort drivers by absolute impact for ranking
    predictive_drivers_sorted = sorted(predictive_drivers, key=lambda x: abs(x['impact']), reverse=True)

    # ===== ALGORITHM PERFORMANCE =====
    avg_energy_efficiency_ev = ev_data['energy_per_km'].mean()
    avg_energy_efficiency_ice = ice_data['energy_per_km'].mean()

    algorithm_performance = {
        "ev_algorithm_efficiency": round(float(avg_energy_efficiency_ev), 3),
        "ice_algorithm_efficiency": round(float(avg_energy_efficiency_ice), 3),
        "efficiency_difference": round(float(avg_energy_efficiency_ice - avg_energy_efficiency_ev), 3)
    }

    # ===== VEHICLE TYPE ANALYSIS =====
    vehicle_type_analysis = {}

    for v_type in combined_data['vehicle_type'].unique():
        v_type_data = combined_data[combined_data['vehicle_type'] == v_type]
        vehicle_type_analysis[v_type] = {
            "average_energy_per_km": round(float(v_type_data['energy_per_km'].mean()), 3),
            "average_distance_km": round(float(v_type_data['Distance(km)'].mean()), 2),
            "average_duration_min": round(float(v_type_data['Duration (min)'].mean()), 2),
            "total_routes": int(len(v_type_data))
        }

        # Add top categorical impacts for this vehicle type
        type_specific_impacts = []
        for feature in ['Road_Type', 'time_of_day', 'slope_category', 'distance_category']:
            if feature in v_type_data.columns:
                mean_energy_by_category = v_type_data.groupby(feature)['Energy (kWh)'].mean()
                if not mean_energy_by_category.empty:
                    impact_range = mean_energy_by_category.max() - mean_energy_by_category.min()
                    type_specific_impacts.append({
                        "driver": feature,
                        "impact": round(float(impact_range), 3),
                        "details": mean_energy_by_category.round(2).to_dict()
                    })

        vehicle_type_analysis[v_type]["top_impact_factors"] = sorted(
            type_specific_impacts, key=lambda x: abs(x['impact']), reverse=True
        )

    # ===== BUILD OUTPUT =====
    output = {
        "generated_at": datetime.now().isoformat(),
        "data_source": "ICE_v2.csv, EV_v2.csv",
        "executive_summary": {
            "total_routes": int(ice_distance_count) + int(ev_distance_count),
            "total_ice_routes": ice_distance_count,
            "total_ev_routes": ev_distance_count,
            "total_ice_emissions": total_emissions_ice,
            "total_ev_emissions": total_emissions_ev,
            "total_energy_ice": total_energy_ice,
            "total_energy_ev": total_energy_ev,
            "avg_emissions_ice": round(float(ave_emissions_ice), 6),
            "avg_emissions_ev": round(float(ave_emissions_ev), 6),
            "avg_energy_ice": round(float(avg_energy_ice), 6),
            "avg_energy_ev": round(float(avg_energy_ev), 6),
            "energy_savings_percent": round(float(energy_savings_pct), 1),
            "emissions_reduction_kg": round(float(emissions_reduction), 3),
            "pollution_prevented_ev_contextual": round(float(pollution_prevented_ev_contextual), 3),
            "pollution_prevented_ice_contextual": round(float(pollution_prevented_ice_contextual), 3),
            "emissions_reduction_percent": round(float(emissions_reduction_pct), 1),
            "fleet_avg_efficiency_ev": round(float(fleet_avg_efficiency_ev), 3),
            "fleet_avg_efficiency_ice": round(float(fleet_avg_efficiency_ice), 3),
            "total_distance_km": round(float(total_distance_traveled), 2),
            "avg_distance_per_route": round(float(avg_distance_per_route), 2)
        },
        "kpis": {
            "most_efficient_route": {
                "route": str(most_efficient['route_pair']),
                "from": str(most_efficient['City / Municipality']),
                "to": str(most_efficient['display_name']),
                "energy_per_km": round(float(most_efficient['energy_per_km']), 3),
                "total_energy": round(float(most_efficient['Energy (kWh)']), 2),
                "distance": round(float(most_efficient['Distance(km)']), 2),
                "vehicle_type": str(most_efficient['vehicle_type']),
                "driver": str(most_efficient['Driver Name'])
            },
            "highest_energy_route": {
                "route": str(highest_energy['route_pair']),
                "energy_kwh": round(float(highest_energy['Energy (kWh)']), 2),
                "distance_km": round(float(highest_energy['Distance(km)']), 2),
                "vehicle_type": str(highest_energy['vehicle_type']),
                "driver": str(highest_energy['Driver Name'])
            },
            "longest_distance_route": {
                "route": str(longest_distance['route_pair']),
                "distance_km": round(float(longest_distance['Distance(km)']), 2),
                "energy_kwh": round(float(longest_distance['Energy (kWh)']), 2),
                "vehicle_type": str(longest_distance['vehicle_type'])
            },
            "most_frequent_route": {
                "route": str(most_frequent_route),
                "count": int(most_frequent_count)
            }
        },
        "vehicle_comparison": vehicle_comparison.to_dict(orient='records'),
        "monthly_trend": monthly_avg.to_dict(orient='records'),
        "top_efficient_routes": top_efficient_routes.to_dict(orient='records'),
        "top_predictive_drivers": predictive_drivers_sorted,
        "algorithm_performance": algorithm_performance,
        "vehicle_type_analysis": vehicle_type_analysis
    }

    # ===== WRITE OUTPUT =====
    output_path = Path(__file__).parent.parent.parent / 'public' / 'analytics' / 'overview_analytics.json'
    with open(output_path, 'w') as f:
        json.dump(output, f, indent=2, default=safe_json_serialize)

    return output


if __name__ == "__main__":
    generate()
    print("✅ Overview analytics generated successfully!")
