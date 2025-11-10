-- Safe reset (run if the tables already exist)
DROP TABLE IF EXISTS public.ev_data;
DROP TABLE IF EXISTS public.ice_data;

-- Create Tables
CREATE TABLE ev_data (
    trip_id TEXT,
    date_id TEXT,
    driver_name TEXT,
    stop_number TEXT,
    trip_total_duration_min NUMERIC,
    duration_min NUMERIC,
    arrive_at TEXT,
    start_at TEXT,
    finish_by TEXT,
    duration TEXT,
    distance_km NUMERIC,
    load TEXT,
    driver_phone_normalized TEXT,
    latitude_new NUMERIC,
    longitude_new NUMERIC,
    display_name TEXT,
    geocode_status TEXT,
    same_long_lat TEXT,
    google_status TEXT,
    google_error TEXT,
    street_road_name TEXT,
    house_building_name TEXT,
    barangay_estate TEXT,
    city_municipality TEXT,
    province_metro TEXT,
    postal_code TEXT,
    vehicle_used TEXT,
    total_distance NUMERIC,
    road_type TEXT,
    surface_type TEXT,
    steepness_category TEXT,
    slope_pct NUMERIC,
    elevation_gain_m NUMERIC,
    elevation_loss_m NUMERIC,
    energy_kwh NUMERIC,
    emissions_kg_co2 NUMERIC,
    type_label TEXT,
    trip_key TEXT
);

CREATE TABLE ice_data (
    trip_id TEXT,
    date_id TEXT,
    driver_name TEXT,
    stop_number TEXT,
    trip_total_duration_min NUMERIC,
    duration_min NUMERIC,
    arrive_at TEXT,
    start_at TEXT,
    finish_by TEXT,
    duration TEXT,
    distance_km NUMERIC,
    load TEXT,
    driver_phone_normalized TEXT,
    latitude_new NUMERIC,
    longitude_new NUMERIC,
    display_name TEXT,
    geocode_status TEXT,
    same_long_lat TEXT,
    google_status TEXT,
    google_error TEXT,
    street_road_name TEXT,
    house_building_name TEXT,
    barangay_estate TEXT,
    city_municipality TEXT,
    province_metro TEXT,
    postal_code TEXT,
    vehicle_used TEXT,
    total_distance NUMERIC,
    road_type TEXT,
    surface_type TEXT,
    steepness_category TEXT,
    slope_pct NUMERIC,
    elevation_gain_m NUMERIC,
    elevation_loss_m NUMERIC,
    energy_kwh NUMERIC,
    emissions_kg_co2 NUMERIC,
    type_label TEXT,
    trip_key TEXT
);

-- Tester (Select All)
SELECT * FROM ev_data;
SELECT * FROM ice_data;

-- Total CO2e for EV
SELECT SUM(emissions_kg_co2) AS total_emissions_ev
FROM ev_data;

-- Total CO2e for ICE
SELECT SUM(emissions_kg_co2) AS total_emissions_ice
FROM ice_data;

-- Total CO2e Combined (assuming combined is sum of EV and ICE)
SELECT
    (SELECT SUM(emissions_kg_co2) FROM ev_data) +
    (SELECT SUM(emissions_kg_co2) FROM ice_data) AS total_emissions_combined;

-- Pollution Prevented for EV
SELECT
    GREATEST(0,
        (SELECT SUM(distance_km) FROM ev_data) *
        (CASE WHEN (SELECT SUM(distance_km) FROM ice_data) > 0 THEN (SELECT SUM(emissions_kg_co2) FROM ice_data) / (SELECT SUM(distance_km) FROM ice_data) ELSE 0 END)
        - (SELECT SUM(emissions_kg_co2) FROM ev_data)
    ) AS pollution_prevented_ev_contextual;

-- Pollution Prevented for ICE
SELECT
    GREATEST(0,
        (SELECT SUM(emissions_kg_co2) FROM ice_data)
        - (
            (SELECT SUM(distance_km) FROM ice_data) *
            (CASE WHEN (SELECT SUM(distance_km) FROM ev_data) > 0 THEN (SELECT SUM(emissions_kg_co2) FROM ev_data) / (SELECT SUM(distance_km) FROM ev_data) ELSE 0 END)
        )
    ) AS pollution_prevented_ice_contextual;

-- Pollution Prevented Combined
SELECT
    (SELECT SUM(emissions_kg_co2) FROM ice_data) -
    (SELECT SUM(emissions_kg_co2) FROM ev_data) AS pollution_prevented_kg;

-- Reduction Percentage (ALL filter)
SELECT
    CASE
        WHEN (SELECT SUM(emissions_kg_co2) FROM ice_data) > 0 THEN
            ((SELECT SUM(emissions_kg_co2) FROM ice_data) - (SELECT SUM(emissions_kg_co2) FROM ev_data)) * 100.0 / (SELECT SUM(emissions_kg_co2) FROM ice_data)
        ELSE 0
    END AS reduction_percentage;

-- Emission Intensity for EV
SELECT
    CASE
        WHEN SUM(distance_km) > 0 THEN SUM(emissions_kg_co2) / SUM(distance_km)
        ELSE 0
    END AS emissions_intensity_ev
FROM ev_data;

-- Emission Intensity for ICE
SELECT
    CASE
        WHEN SUM(distance_km) > 0 THEN SUM(emissions_kg_co2) / SUM(distance_km)
        ELSE 0
    END AS emissions_intensity_ice
FROM ice_data;

-- Emission Intensity Combined
SELECT
    CASE
        WHEN (SELECT SUM(distance_km) FROM ev_data) + (SELECT SUM(distance_km) FROM ice_data) > 0 THEN
            ((SELECT SUM(emissions_kg_co2) FROM ev_data) + (SELECT SUM(emissions_kg_co2) FROM ice_data)) /
            ((SELECT SUM(distance_km) FROM ev_data) + (SELECT SUM(distance_km) FROM ice_data))
        ELSE 0
    END AS emissions_intensity_combined;

-- GLEC Compliance for EV
SELECT
    GREATEST(0, LEAST(100, (1 - (
        CASE
            WHEN SUM(distance_km) > 0 THEN SUM(emissions_kg_co2) / SUM(distance_km)
            ELSE 0
        END / 0.231
    )) * 100)) AS glec_compliance_score_ev
FROM ev_data;

-- GLEC Compliance for ICE
SELECT
    GREATEST(0, LEAST(100, (1 - (
        CASE
            WHEN SUM(distance_km) > 0 THEN SUM(emissions_kg_co2) / SUM(distance_km)
            ELSE 0
        END / 0.231
    )) * 100)) AS glec_compliance_score_ice
FROM ice_data;

-- GLEC Compliance Combined
SELECT
    GREATEST(0, LEAST(100, (1 - (
        CASE
            WHEN (SELECT SUM(distance_km) FROM ev_data) + (SELECT SUM(distance_km) FROM ice_data) > 0 THEN
                ((SELECT SUM(emissions_kg_co2) FROM ev_data) + (SELECT SUM(emissions_kg_co2) FROM ice_data)) /
                ((SELECT SUM(distance_km) FROM ev_data) + (SELECT SUM(distance_km) FROM ice_data))
            ELSE 0
        END / 0.231
    )) * 100)) AS glec_compliance_score_all;

-- Energy Efficiency for EV
SELECT
    CASE
        WHEN SUM(energy_kwh) > 0 THEN SUM(distance_km) / SUM(energy_kwh)
        ELSE 0
    END AS ev_efficiency
FROM ev_data;

-- Energy Efficiency for ICE
SELECT
    CASE
        WHEN SUM(emissions_kg_co2) > 0 THEN SUM(distance_km) / (SUM(emissions_kg_co2) / 2.31)
        ELSE 0
    END AS ice_efficiency
FROM ice_data;

-- Carbon Emission Comparison: EV vs ICE (Monthly Trend)
SELECT
    TO_CHAR(TO_DATE(LPAD(date_id, 8, '0'), 'MMDDYYYY'), 'YYYY-MM') AS month,
    'ev' AS vehicle_type,
    SUM(emissions_kg_co2) AS emissions
FROM ev_data
GROUP BY 1
UNION ALL
SELECT
    TO_CHAR(TO_DATE(LPAD(date_id, 8, '0'), 'MMDDYYYY'), 'YYYY-MM') AS month,
    'ice' AS vehicle_type,
    SUM(emissions_kg_co2) AS emissions
FROM ice_data
GROUP BY 1
ORDER BY month, vehicle_type;

-- Trees Saved (ICE vs EV) chart (Monthly Trend)
SELECT
    TO_CHAR(TO_DATE(LPAD(date_id, 8, '0'), 'MMDDYYYY'), 'YYYY-MM') AS month,
    ROUND(GREATEST(0, (SUM(CASE WHEN vehicle_type = 'ice' THEN emissions_kg_co2 ELSE 0 END) -
                       SUM(CASE WHEN vehicle_type = 'ev' THEN emissions_kg_co2 ELSE 0 END)) / 22.0)) AS trees_saved
FROM (
    SELECT
        date_id,
        'ev' AS vehicle_type,
        emissions_kg_co2
    FROM ev_data
    UNION ALL
    SELECT
        date_id,
        'ice' AS vehicle_type,
        emissions_kg_co2
    FROM ice_data
) AS combined_emissions
GROUP BY 1
ORDER BY month;

-- Per-Vehicle Emissions Data (all columns)
WITH ev_summary AS ( 
    SELECT 
        vehicle_used, 
        SUM(distance_km) AS ev_total_distance, 
        SUM(emissions_kg_co2) AS ev_emissions_kg 
    FROM ev_data 
    GROUP BY vehicle_used 
), 
ice_summary AS ( 
    SELECT 
        vehicle_used, 
        SUM(distance_km) AS ice_total_distance, 
        SUM(emissions_kg_co2) AS ice_emissions_kg 
    FROM ice_data 
    GROUP BY vehicle_used 
), 
vehicle_data AS ( 
    SELECT 
        COALESCE(es.vehicle_used, isum.vehicle_used) AS vehicle_plate, 
        COALESCE(es.ev_total_distance, 0) AS ev_distance, 
        COALESCE(isum.ice_total_distance, 0) AS ice_distance, 
        COALESCE(isum.ice_emissions_kg, 0) AS ice_emissions_kg, 
        COALESCE(es.ev_emissions_kg, 0) AS ev_emissions_kg 
    FROM ev_summary AS es 
    FULL OUTER JOIN ice_summary AS isum ON es.vehicle_used = isum.vehicle_used 
) 
SELECT 
    vehicle_plate, 
    ev_distance AS total_distance, -- Uses only EV distance as per carbon_emissions_analytics.py
    ice_emissions_kg, 
    ev_emissions_kg, 
    (ice_emissions_kg - ev_emissions_kg) AS prevented_kg, 
    ROUND(GREATEST(0, (ice_emissions_kg - ev_emissions_kg)) / 22.0) AS trees_saved, -- Changed from FLOOR to ROUND
    CASE 
        WHEN ev_distance > 0 THEN 
            CASE 
                WHEN (ev_emissions_kg / ev_distance) > 0.25 THEN 'High' 
                WHEN (ev_emissions_kg / ev_distance) > 0.15 THEN 'Medium' 
                ELSE 'Low' 
            END 
        ELSE NULL 
    END AS risk_band_ev, 
    CASE 
        WHEN ev_distance > 0 THEN -- Changed from ice_distance to ev_distance to match Python script
            CASE 
                WHEN (ice_emissions_kg / ev_distance) > 0.25 THEN 'High' 
                WHEN (ice_emissions_kg / ev_distance) > 0.15 THEN 'Medium' 
                ELSE 'Low' 
            END 
        ELSE NULL 
    END AS risk_band_ice 
FROM vehicle_data;