import pandas as pd
import os
import shutil

def extract_segments(input_file, output_file):
    """Extract segments from trip data and calculate energy/emissions per segment."""
    df = pd.read_csv(input_file, low_memory=False)
    
    segments = []
    segment_id = 1
    
    # Group by Driver Name to process each driver's trip separately
    for driver_name, trip_data in df.groupby('Driver Name'):
        trip_data = trip_data.sort_values('Stop Number')
        
        # Create segments between consecutive stops
        for i in range(len(trip_data) - 1):
            start_stop = trip_data.iloc[i]
            end_stop = trip_data.iloc[i + 1]
            
            # Calculate distance (simplified - you might want to use proper distance calculation)
            distance_km = (
                ((end_stop['Latitude_new'] - start_stop['Latitude_new']) ** 2 +
                 (end_stop['Longitude_new'] - start_stop['Longitude_new']) ** 2) ** 0.5 * 111  # Approximate km conversion
            )
            
            # Calculate energy consumption for this segment
            # Using the Energy (kWh) column which contains the energy for each segment
            energy_kwh = end_stop.get('Energy (kWh)', 0) or 0
            
            # Calculate emissions for this segment
            # Using the Emissions (kg CO2) column which contains the emissions for each segment
            emissions_kg = end_stop.get('Emissions (kg CO2)', 0) or 0
            
            segments.append({
                'segment_id': f"SEG_{segment_id:06d}",
                'trip_id': driver_name,
                'start_lat': start_stop['Latitude_new'],
                'start_lon': start_stop['Longitude_new'],
                'end_lat': end_stop['Latitude_new'],
                'end_lon': end_stop['Longitude_new'],
                'distance_km': round(distance_km, 3),
                'energy_kwh': round(energy_kwh, 3),
                'emissions_kg': round(emissions_kg, 3)
            })
            segment_id += 1
    
    # Create DataFrame and save
    segments_df = pd.DataFrame(segments)
    
    # Create output directory if it doesn't exist
    os.makedirs(os.path.dirname(output_file), exist_ok=True)
    segments_df.to_csv(output_file, index=False)
    print(f"Extracted {len(segments)} segments to {output_file}")

if __name__ == "__main__":
    # Copy data files from old_data_backup to data folder
    if os.path.exists('old_data_backup/ev_stops_master_updated-2.csv'):
        shutil.copy('old_data_backup/ev_stops_master_updated-2.csv', 'data/ev_stops_master_updated-2.csv')
        print("Copied EV data file to data folder")
    
    if os.path.exists('old_data_backup/ice_stops_master_updated-2.csv'):
        shutil.copy('old_data_backup/ice_stops_master_updated-2.csv', 'data/ice_stops_master_updated-2.csv')
        print("Copied ICE data file to data folder")
    
    # Process EV data
    try:
        extract_segments('data/ev_stops_master_updated-2.csv', 'data/EV_segments.csv')
        print("EV segment extraction completed!")
    except Exception as e:
        print(f"Error processing EV data: {e}")
    
    # Process ICE data  
    try:
        extract_segments('data/ice_stops_master_updated-2.csv', 'data/ICE_segments.csv')
        print("ICE segment extraction completed!")
    except Exception as e:
        print(f"Error processing ICE data: {e}")
    
    # Copy segment files to public folder for frontend access
    try:
        if os.path.exists('data/EV_segments.csv'):
            shutil.copy('data/EV_segments.csv', '../public/data/EV_segments.csv')
            print("Copied EV_segments.csv to public folder")
        
        if os.path.exists('data/ICE_segments.csv'):
            shutil.copy('data/ICE_segments.csv', '../public/data/ICE_segments.csv')
            print("Copied ICE_segments.csv to public folder")
    except Exception as e:
        print(f"Note: Could not copy files to public folder: {e}")
        print("You may need to manually copy the segment files to public/data/ folder")