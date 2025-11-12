"""
Shared utility functions for loading and preprocessing data
"""
import pandas as pd
from pathlib import Path
import numpy as np

def map_new_to_old_columns(df):
    """
    Map new column names from v2 datasets to old format expected by analytics scripts
    
    Args:
        df: DataFrame with new v2 column names
        
    Returns:
        DataFrame with old column names
    """
    column_mapping = {
        'trip_id': 'trip_id',
        'date_id': 'date_id',
        'driver_name': 'Driver Name',
        'stop_number': 'Stop Number',
        'trip_total_duration_min': 'trip_total_duration_min',
        'duration_min': 'Duration (min)',
        'arrive_at': 'Arrive at',
        'start_at': 'Start at',
        'finish_by': 'Finish by',
        'duration': 'Duration',
        'distance_km': 'Distance(km)',
        'load': 'Load',
        'driver_phone_normalized': 'Driver Phone_normalized',
        'latitude_new': 'Latitude_new',
        'longitude_new': 'Longitude_new',
        'display_name': 'display_name',
        'geocode_status': 'geocode_status',
        'same_long_lat': 'same long lat?',
        'google_status': 'google_status',
        'google_error': 'google_error',
        'street_road_name': 'Street / Road Name',
        'house_building_name': 'House / Building Number or Name',
        'barangay_estate': 'Barangay / Village / Estate',
        'city_municipality': 'City / Municipality',
        'province_metro': 'Province / Metro Area',
        'postal_code': 'Postal Code',
        'vehicle_used': 'vehicle_used',
        'total_distance': 'total_distance',
        'road_type': 'Road Type',
        'surface_type': 'Surface Type',
        'steepness_category': 'Steepness Category',
        'slope_pct': 'Slope (%)',
        'elevation_gain_m': 'Elevation Gain (m)',
        'elevation_loss_m': 'Elevation Loss (m)',
        'energy_kwh': 'Energy (kWh)',
        'emissions_kg_co2': 'Emissions (kg CO2)',
        'type_label': 'Type',
        'trip_key': 'trip_key'
    }
    
    # Rename columns
    df_renamed = df.rename(columns=column_mapping)
    
    return df_renamed

def load_data():
    """
    Load both ICE and EV datasets and return combined dataframe
    
    Returns:
        tuple: (combined_df, ice_df, ev_df)
    """
    # File paths - use new datasets
    ice_file = Path(__file__).parent.parent / 'data' / 'ICE_v2.csv'
    ev_file = Path(__file__).parent.parent / 'data' / 'EV_v2.csv'
    
    # Load datasets with low_memory=False to avoid dtype warnings
    ice_data_raw = pd.read_csv(ice_file, low_memory=False)
    ev_data_raw = pd.read_csv(ev_file, low_memory=False)
    
    # Map new column names to old format for consistency with analytics scripts
    ice_data_raw = map_new_to_old_columns(ice_data_raw)
    ev_data_raw = map_new_to_old_columns(ev_data_raw)
    
    # Add vehicle type identifier
    ice_data_raw['vehicle_type'] = 'ICE'
    ev_data_raw['vehicle_type'] = 'EV'
    
    # Combine datasets
    combined_data_raw = pd.concat([ice_data_raw, ev_data_raw], ignore_index=True)
    
    # Load datasets with low_memory=False to avoid dtype warnings
    ice_data = preprocess_data(ice_data_raw.copy())
    ev_data = preprocess_data(ev_data_raw.copy())
    
    # Combine datasets
    combined_data = pd.concat([ice_data, ev_data], ignore_index=True)
    
    return combined_data, ice_data, ev_data, combined_data_raw, ice_data_raw, ev_data_raw

def preprocess_data(df):
    """
    Clean and add derived columns to dataframe
    
    Args:
        df: Raw dataframe from CSV
        
    Returns:
        DataFrame: Processed dataframe with derived metrics
    """
    # Filter out starting points (Stop Number = 0 means no actual route segment)
    df = df[df['Stop Number'] > 0].copy()
    
    # Drop rows with missing critical data
    df = df.dropna(subset=['Energy (kWh)', 'Emissions (kg CO2)', 'Distance(km)'])
    
    # Add derived metrics
    df['energy_per_km'] = df['Energy (kWh)'] / df['Distance(km)'].replace(0, 0.001)
    df['emissions_per_km'] = df['Emissions (kg CO2)'] / df['Distance(km)'].replace(0, 0.001)
    df['cost_per_route'] = df['Energy (kWh)'] * 0.15  # PHP 0.15 per kWh
    
    # Parse date (format: 3012024 = 30-01-2024)
    df['date'] = pd.to_datetime(df['date_id'], format='%m%d%Y', errors='coerce')
    df['month'] = df['date'].dt.to_period('M')
    df['year_month'] = df['date'].dt.strftime('%Y-%m')
    df['week'] = df['date'].dt.isocalendar().week
    
    # Create route identifier and derived location fields
    df['route_pair'] = df['City / Municipality'] + ' → ' + df['display_name']
    df['route_id'] = df['City / Municipality'].astype(str) + '_' + df['display_name'].astype(str) + '_' + df['vehicle_type'].astype(str)
    df['Origin'] = df['City / Municipality']
    df['Destination'] = df['display_name']
    
    # Add coordinate aliases (Lat/Lon for convenience)
    df['Lat'] = df['Latitude_new']
    df['Lon'] = df['Longitude_new']
    
    # Add vehicle plate alias
    df['Vehicle Plate'] = df['vehicle_used']

    # Categorize time of day
    # Handle cases where 'Arrive at' might include 'X days' prefix
    df['Arrive at'] = df['Arrive at'].astype(str).str.replace(r'^\d+ days?, ', '', regex=True)
    df['Arrive at'] = pd.to_datetime(df['Arrive at'], format='%H:%M:%S', errors='coerce').dt.time
    
    def get_time_of_day(time_obj):
        if time_obj.hour < 12:
            return 'Morning'
        elif 12 <= time_obj.hour < 18:
            return 'Afternoon'
        else:
            return 'Evening'

    df['time_of_day'] = df['Arrive at'].apply(get_time_of_day)
    
    # Categorize slope (FIXED: using correct column name with space)
    df['slope_category'] = pd.cut(
        df['Slope (%)'],
        bins=[-float('inf'), -0.001, 2, 5, 10, float('inf')],
        labels=['Decline (<0%)', 'Flat (0-2%)', 'Gentle (2-5%)', 'Moderate (5-10%)', 'Steep (>10%)']
    )
    
    # Categorize elevation gain (FIXED: using correct column name with space)
    df['elevation_category'] = pd.cut(
        df['Elevation Gain (m)'],
        bins=[0, 50, 150, 300, float('inf')],
        labels=['Flat (0-50m gain)', 'Low Rise (50-150m)', 'Moderate (150-300m)', 'High Climb (300m+)']
    )
    
    # Categorize distance
    df['distance_category'] = pd.cut(
        df['Distance(km)'],
        bins=[0, 5, 10, 20, 50, float('inf')],
        labels=['0-5km', '5-10km', '10-20km', '20-50km', '50km+']
    )
    
    # Rename Road Type for convenience (remove space for easier access)
    df['Road_Type'] = df['Road Type']
    
    # Add aliases for other commonly used columns
    df['Slope Percent'] = df['Slope (%)']
    df['Elevation Gain(m)'] = df['Elevation Gain (m)']
    df['duration_min'] = df['Duration (min)']
    
    return df

def safe_json_serialize(obj):
    """
    Convert pandas/numpy types to JSON-serializable Python types
    
    Args:
        obj: Value to serialize
        
    Returns:
        JSON-serializable value
    """
    if pd.isna(obj):
        return None
    if isinstance(obj, np.integer):
        return int(obj)
    elif isinstance(obj, np.floating):
        return float(obj)
    elif isinstance(obj, np.ndarray):
        return obj.tolist()
    elif isinstance(obj, (pd.Period, pd.Timestamp)):
        return str(obj)
    # Fallback for other numpy types that have .item()
    elif hasattr(obj, 'item'):
        return obj.item()
    return obj
