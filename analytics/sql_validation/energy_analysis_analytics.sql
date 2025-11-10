-- Avg Energy Use for EV
SELECT AVG(energy_kwh) FROM ev_data;

-- Avg Energy Use for ICE
SELECT AVG(energy_kwh) FROM ice_data;

-- Avg Energy Use Combined
SELECT AVG(energy_kwh) FROM (
    SELECT energy_kwh FROM ev_data
    UNION ALL
    SELECT energy_kwh FROM ice_data
) AS combined_energy_data;

-- Peak Consumption for EV
SELECT MAX(energy_kwh) FROM ev_data;

-- Peak Consumption for ICE
SELECT MAX(energy_kwh) FROM ice_data;

-- Peak Consumption Combined
SELECT MAX(energy_kwh) FROM (
    SELECT energy_kwh FROM ev_data
    UNION ALL
    SELECT energy_kwh FROM ice_data
) AS combined_energy_data;

-- Efficiency Score
WITH Filtered_EV AS (
    SELECT energy_kwh, distance_km, stop_number, emissions_kg_co2
    FROM ev_data
    WHERE CAST(stop_number AS INTEGER) > 0 -- Exclude starting points (preprocess filter)
      AND energy_kwh IS NOT NULL -- Drop incomplete data (preprocess filter)
      AND emissions_kg_co2 IS NOT NULL -- Drop incomplete data (preprocess filter)
      AND distance_km IS NOT NULL -- Drop incomplete data (preprocess filter)
),
Filtered_ICE AS (
    SELECT energy_kwh, distance_km, stop_number, emissions_kg_co2
    FROM ice_data
    WHERE CAST(stop_number AS INTEGER) > 0 -- Exclude starting points (preprocess filter)
      AND energy_kwh IS NOT NULL -- Drop incomplete data (preprocess filter)
      AND emissions_kg_co2 IS NOT NULL -- Drop incomplete data (preprocess filter)
      AND distance_km IS NOT NULL -- Drop incomplete data (preprocess filter)
),
EV_EnergyPerKm AS (
    SELECT
        CASE WHEN distance_km = 0 THEN 0.0 ELSE energy_kwh / distance_km END AS energy_per_km
    FROM Filtered_EV
),
ICE_EnergyPerKm AS (
    SELECT
        CASE WHEN distance_km = 0 THEN 0.0 ELSE energy_kwh / distance_km END AS energy_per_km
    FROM Filtered_ICE
)
SELECT
    ROUND(
        ((SELECT AVG(energy_per_km) FROM ICE_EnergyPerKm) - (SELECT AVG(energy_per_km) FROM EV_EnergyPerKm))
        / (SELECT AVG(energy_per_km) FROM ICE_EnergyPerKm)
        * 100,
        1 -- Match dashboard's 1-decimal rounding
    ) AS energy_efficiency_improvement;

-- HCR for EV
WITH Filtered_EV AS (
    SELECT energy_kwh, distance_km, CAST(stop_number AS INTEGER) AS stop_number, emissions_kg_co2
    FROM ev_data
    WHERE CAST(stop_number AS INTEGER) > 0
      AND energy_kwh IS NOT NULL
      AND emissions_kg_co2 IS NOT NULL
      AND distance_km IS NOT NULL
),
Filtered_ICE AS (
    SELECT energy_kwh, distance_km, CAST(stop_number AS INTEGER) AS stop_number, emissions_kg_co2
    FROM ice_data
    WHERE CAST(stop_number AS INTEGER) > 0
      AND energy_kwh IS NOT NULL
      AND emissions_kg_co2 IS NOT NULL
      AND distance_km IS NOT NULL
),
Combined_Filtered_Data AS (
    SELECT energy_kwh FROM Filtered_EV
    UNION ALL
    SELECT energy_kwh FROM Filtered_ICE
),
Energy_Stats AS (
    SELECT
        AVG(energy_kwh) AS mean_energy,
        STDDEV_SAMP(energy_kwh) AS std_energy
    FROM Combined_Filtered_Data
),
Threshold AS (
    SELECT
        mean_energy + (2 * std_energy) AS high_consumption_threshold
    FROM Energy_Stats
)
SELECT
    COUNT(*) AS high_consumption_routes_count_ev
FROM Filtered_EV, Threshold
WHERE Filtered_EV.energy_kwh > Threshold.high_consumption_threshold;

-- HCR for ICE
WITH Filtered_EV AS (
    SELECT energy_kwh, distance_km, CAST(stop_number AS INTEGER) AS stop_number, emissions_kg_co2
    FROM ev_data
    WHERE CAST(stop_number AS INTEGER) > 0
      AND energy_kwh IS NOT NULL
      AND emissions_kg_co2 IS NOT NULL
      AND distance_km IS NOT NULL
),
Filtered_ICE AS (
    SELECT energy_kwh, distance_km, CAST(stop_number AS INTEGER) AS stop_number, emissions_kg_co2
    FROM ice_data
    WHERE CAST(stop_number AS INTEGER) > 0
      AND energy_kwh IS NOT NULL
      AND emissions_kg_co2 IS NOT NULL
      AND distance_km IS NOT NULL
),
Combined_Filtered_Data AS (
    SELECT energy_kwh FROM Filtered_EV
    UNION ALL
    SELECT energy_kwh FROM Filtered_ICE
),
Energy_Stats AS (
    SELECT
        AVG(energy_kwh) AS mean_energy,
        STDDEV_SAMP(energy_kwh) AS std_energy
    FROM Combined_Filtered_Data
),
Threshold AS (
    SELECT
        mean_energy + (2 * std_energy) AS high_consumption_threshold
    FROM Energy_Stats
)
SELECT
    COUNT(*) AS high_consumption_routes_count_ice
FROM Filtered_ICE, Threshold
WHERE Filtered_ICE.energy_kwh > Threshold.high_consumption_threshold;

-- HCR Combined
WITH Filtered_EV AS (
    SELECT energy_kwh, distance_km, CAST(stop_number AS INTEGER) AS stop_number, emissions_kg_co2
    FROM ev_data
    WHERE CAST(stop_number AS INTEGER) > 0
      AND energy_kwh IS NOT NULL
      AND emissions_kg_co2 IS NOT NULL
      AND distance_km IS NOT NULL
),
Filtered_ICE AS (
    SELECT energy_kwh, distance_km, CAST(stop_number AS INTEGER) AS stop_number, emissions_kg_co2
    FROM ice_data
    WHERE CAST(stop_number AS INTEGER) > 0
      AND energy_kwh IS NOT NULL
      AND emissions_kg_co2 IS NOT NULL
      AND distance_km IS NOT NULL
),
Combined_Filtered_Data AS (
    SELECT energy_kwh FROM Filtered_EV
    UNION ALL
    SELECT energy_kwh FROM Filtered_ICE
),
Energy_Stats AS (
    SELECT
        AVG(energy_kwh) AS mean_energy,
        STDDEV_SAMP(energy_kwh) AS std_energy
    FROM Combined_Filtered_Data
),
Threshold AS (
    SELECT
        mean_energy + (2 * std_energy) AS high_consumption_threshold
    FROM Energy_Stats
)
SELECT
    COUNT(*) AS high_consumption_routes_count_all
FROM Combined_Filtered_Data, Threshold
WHERE Combined_Filtered_Data.energy_kwh > Threshold.high_consumption_threshold;

-- Energy Used by Segment Distance
-- Energy Use by Segment Distance
WITH Filtered_EV AS (
    SELECT
        energy_kwh,
        distance_km,
        CAST(stop_number AS INTEGER) AS stop_number,
        CASE WHEN distance_km = 0 THEN 0.0 ELSE energy_kwh / distance_km END AS energy_per_km
    FROM ev_data
    WHERE CAST(stop_number AS INTEGER) > 0
      AND energy_kwh IS NOT NULL
      AND emissions_kg_co2 IS NOT NULL
      AND distance_km IS NOT NULL
),
Filtered_ICE AS (
    SELECT
        energy_kwh,
        distance_km,
        CAST(stop_number AS INTEGER) AS stop_number,
        CASE WHEN distance_km = 0 THEN 0.0 ELSE energy_kwh / distance_km END AS energy_per_km
    FROM ice_data
    WHERE CAST(stop_number AS INTEGER) > 0
      AND energy_kwh IS NOT NULL
      AND emissions_kg_co2 IS NOT NULL
      AND distance_km IS NOT NULL
),
Combined_Data_Categorized AS (
    SELECT
        energy_kwh,
        distance_km,
        energy_per_km,
        'ev' AS vehicle_type,
        CASE
            WHEN distance_km > 0 AND distance_km <= 5 THEN '0-5km'
            WHEN distance_km > 5 AND distance_km <= 10 THEN '5-10km'
            WHEN distance_km > 10 AND distance_km <= 20 THEN '10-20km'
            WHEN distance_km > 20 AND distance_km <= 50 THEN '20-50km'
            WHEN distance_km > 50 THEN '50km+'
            ELSE 'Unknown'
        END AS distance_category
    FROM Filtered_EV
    UNION ALL
    SELECT
        energy_kwh,
        distance_km,
        energy_per_km,
        'ice' AS vehicle_type,
        CASE
            WHEN distance_km > 0 AND distance_km <= 5 THEN '0-5km'
            WHEN distance_km > 5 AND distance_km <= 10 THEN '5-10km'
            WHEN distance_km > 10 AND distance_km <= 20 THEN '10-20km'
            WHEN distance_km > 20 AND distance_km <= 50 THEN '20-50km'
            WHEN distance_km > 50 THEN '50km+'
            ELSE 'Unknown'
        END AS distance_category
    FROM Filtered_ICE
)
SELECT
    distance_category,
    ROUND(AVG(CASE WHEN vehicle_type = 'ice' THEN energy_kwh ELSE NULL END), 3) AS ice_energy,
    ROUND(AVG(CASE WHEN vehicle_type = 'ev' THEN energy_kwh ELSE NULL END), 3) AS ev_energy,
    ROUND(AVG(CASE WHEN vehicle_type = 'ice' THEN energy_per_km ELSE NULL END), 3) AS ice_energy_per_km,
    ROUND(AVG(CASE WHEN vehicle_type = 'ev' THEN energy_per_km ELSE NULL END), 3) AS ev_energy_per_km
FROM Combined_Data_Categorized
GROUP BY distance_category
ORDER BY
    CASE distance_category
        WHEN '0-5km' THEN 1
        WHEN '5-10km' THEN 2
        WHEN '10-20km' THEN 3
        WHEN '20-50km' THEN 4
        WHEN '50km+' THEN 5
        ELSE 6
    END;

-- Energy Used by Elevation Profile
WITH Filtered_EV AS (
    SELECT
        energy_kwh,
        distance_km,
        elevation_gain_m,
        CAST(stop_number AS INTEGER) AS stop_number,
        CASE WHEN distance_km = 0 THEN 0.0 ELSE energy_kwh / distance_km END AS energy_per_km
    FROM ev_data
    WHERE CAST(stop_number AS INTEGER) > 0
      AND energy_kwh IS NOT NULL
      AND emissions_kg_co2 IS NOT NULL
      AND distance_km IS NOT NULL
      AND elevation_gain_m IS NOT NULL
),
Filtered_ICE AS (
    SELECT
        energy_kwh,
        distance_km,
        elevation_gain_m,
        CAST(stop_number AS INTEGER) AS stop_number,
        CASE WHEN distance_km = 0 THEN 0.0 ELSE energy_kwh / distance_km END AS energy_per_km
    FROM ice_data
    WHERE CAST(stop_number AS INTEGER) > 0
      AND energy_kwh IS NOT NULL
      AND emissions_kg_co2 IS NOT NULL
      AND distance_km IS NOT NULL
      AND elevation_gain_m IS NOT NULL
),
Combined_Data_Categorized AS (
    SELECT
        energy_kwh,
        elevation_gain_m,
        energy_per_km,
        'ev' AS vehicle_type,
        CASE
            WHEN elevation_gain_m >= 0 AND elevation_gain_m <= 50 THEN 'Flat (0-50m gain)'
            WHEN elevation_gain_m > 50 AND elevation_gain_m <= 150 THEN 'Low Rise (50-150m)'
            WHEN elevation_gain_m > 150 AND elevation_gain_m <= 300 THEN 'Moderate (150-300m)'
            WHEN elevation_gain_m > 300 THEN 'High Climb (300m+)'
            ELSE 'Unknown'
        END AS elevation_category
    FROM Filtered_EV
    UNION ALL
    SELECT
        energy_kwh,
        elevation_gain_m,
        energy_per_km,
        'ice' AS vehicle_type,
        CASE
            WHEN elevation_gain_m >= 0 AND elevation_gain_m <= 50 THEN 'Flat (0-50m gain)'
            WHEN elevation_gain_m > 50 AND elevation_gain_m <= 150 THEN 'Low Rise (50-150m)'
            WHEN elevation_gain_m > 150 AND elevation_gain_m <= 300 THEN 'Moderate (150-300m)'
            WHEN elevation_gain_m > 300 THEN 'High Climb (300m+)'
            ELSE 'Unknown'
        END AS elevation_category
    FROM Filtered_ICE
)
SELECT
    elevation_category,
    ROUND(AVG(CASE WHEN vehicle_type = 'ice' THEN energy_kwh ELSE NULL END), 3) AS ice_energy,
    ROUND(AVG(CASE WHEN vehicle_type = 'ev' THEN energy_kwh ELSE NULL END), 3) AS ev_energy,
    ROUND(AVG(CASE WHEN vehicle_type = 'ice' THEN energy_per_km ELSE NULL END), 3) AS ice_energy_per_km,
    ROUND(AVG(CASE WHEN vehicle_type = 'ev' THEN energy_per_km ELSE NULL END), 3) AS ev_energy_per_km
FROM Combined_Data_Categorized
GROUP BY elevation_category
ORDER BY
    CASE elevation_category
        WHEN 'Flat (0-50m gain)' THEN 1
        WHEN 'Low Rise (50-150m)' THEN 2
        WHEN 'Moderate (150-300m)' THEN 3
        WHEN 'High Climb (300m+)' THEN 4
        ELSE 5
    END;

-- Energy Use by Slope Category
WITH EV_Categorized AS (
    SELECT
        trip_id,
        CAST(stop_number AS INTEGER) AS stop_number,
        distance_km,
        energy_kwh,
        slope_pct,
        CASE
            WHEN slope_pct < 0 THEN 'Decline (<0%)'
            WHEN slope_pct >= 0 AND slope_pct <= 2 THEN 'Flat (0-2%)'
            WHEN slope_pct > 2 AND slope_pct <= 5 THEN 'Gentle (2-5%)'
            WHEN slope_pct > 5 AND slope_pct <= 10 THEN 'Moderate (5-10%)'
            WHEN slope_pct > 10 THEN 'Steep (>10%)'
            ELSE 'Unknown'
        END AS slope_category,
        CASE
            WHEN distance_km IS NOT NULL AND distance_km != 0 THEN energy_kwh / distance_km
            ELSE 0
        END AS energy_per_km,
        'ev' AS vehicle_type
    FROM
        ev_data
    WHERE
        CAST(stop_number AS INTEGER) > 0
        AND distance_km IS NOT NULL
        AND energy_kwh IS NOT NULL
        AND slope_pct IS NOT NULL
),
ICE_Categorized AS (
    SELECT
        trip_id,
        CAST(stop_number AS INTEGER) AS stop_number,
        distance_km,
        energy_kwh,
        slope_pct,
        CASE
            WHEN slope_pct < 0 THEN 'Decline (<0%)'
            WHEN slope_pct >= 0 AND slope_pct <= 2 THEN 'Flat (0-2%)'
            WHEN slope_pct > 2 AND slope_pct <= 5 THEN 'Gentle (2-5%)'
            WHEN slope_pct > 5 AND slope_pct <= 10 THEN 'Moderate (5-10%)'
            WHEN slope_pct > 10 THEN 'Steep (>10%)'
            ELSE 'Unknown'
        END AS slope_category,
        CASE
            WHEN distance_km IS NOT NULL AND distance_km != 0 THEN energy_kwh / distance_km
            ELSE 0
        END AS energy_per_km,
        'ice' AS vehicle_type
    FROM
        ice_data
    WHERE
        CAST(stop_number AS INTEGER) > 0
        AND distance_km IS NOT NULL
        AND energy_kwh IS NOT NULL
        AND slope_pct IS NOT NULL
),
Combined_Categorized AS (
    SELECT * FROM EV_Categorized
    UNION ALL
    SELECT * FROM ICE_Categorized
)
SELECT
    cc.slope_category,
    ROUND(COALESCE(AVG(CASE WHEN cc.vehicle_type = 'ice' THEN cc.energy_kwh END), 0), 3) AS ice_energy,
    ROUND(COALESCE(AVG(CASE WHEN cc.vehicle_type = 'ev' THEN cc.energy_kwh END), 0), 3) AS ev_energy,
    ROUND(COALESCE(AVG(CASE WHEN cc.vehicle_type = 'ice' THEN cc.energy_per_km END), 0), 3) AS ice_energy_per_km,
    ROUND(COALESCE(AVG(CASE WHEN cc.vehicle_type = 'ev' THEN cc.energy_per_km END), 0), 3) AS ev_energy_per_km
FROM
    Combined_Categorized cc
GROUP BY
    cc.slope_category
ORDER BY
    CASE cc.slope_category
        WHEN 'Decline (<0%)' THEN 1
        WHEN 'Flat (0-2%)' THEN 2
        WHEN 'Gentle (2-5%)' THEN 3
        WHEN 'Moderate (5-10%)' THEN 4
        WHEN 'Steep (>10%)' THEN 5
        ELSE 6
    END;