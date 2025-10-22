-- Safe reset (run if the tables already exist)
DROP TABLE IF EXISTS public.ev_stops;
DROP TABLE IF EXISTS public.ice_stops;

-- Import of datasets
-- Only for Justine (kasi iba ung directory nio)
COPY public.ev_stops
FROM 'D:/2021 downloads for school/UST/4ISB/1st Sem/CAPSTONE2/Mober System/capstone/analytics/data/ev_stops_master_updated-2.csv'
CSV HEADER QUOTE '"' ESCAPE '"' DELIMITER ',';

COPY public.ice_stops
FROM 'D:/2021 downloads for school/UST/4ISB/1st Sem/CAPSTONE2/Mober System/capstone/analytics/data/ice_stops_master_updated-2.csv'
CSV HEADER QUOTE '"' ESCAPE '"' DELIMITER ',';


-- EV
CREATE TABLE public.ev_stops (
  "date_id" TEXT,
  "Driver Name" TEXT,
  "Stop Number" TEXT,
  "Arrive at" TEXT,
  "Start at" TEXT,
  "Finish by" TEXT,
  "Duration" TEXT,
  "Distance(km)" TEXT,
  "Load" TEXT,
  "Driver Phone_normalized" TEXT,
  "Latitude_new" TEXT,
  "Longitude_new" TEXT,
  "display_name" TEXT,
  "geocode_status" TEXT,
  "same long lat?" TEXT,
  "google_status" TEXT,
  "google_error" TEXT,
  "Street / Road Name" TEXT,
  "House / Building Number or Name" TEXT,
  "Barangay / Village / Estate" TEXT,
  "City / Municipality" TEXT,
  "Province / Metro Area" TEXT,
  "Postal Code" TEXT,
  "vehicle_used" TEXT,
  "total_distance" TEXT,
  "Road Type" TEXT,
  "Surface Type" TEXT,
  "Steepness Category" TEXT,
  "Slope (%)" TEXT,
  "Elevation Gain (m)" TEXT,
  "Elevation Loss (m)" TEXT,
  "Energy (kWh)" TEXT,
  "Emissions (kg CO2)" TEXT,
  "Duration (min)" TEXT,
  "Type" TEXT
);

-- ICE  (same structure; different table name)
CREATE TABLE public.ice_stops (
  "date_id" TEXT,
  "Driver Name" TEXT,
  "Stop Number" TEXT,
  "Arrive at" TEXT,
  "Start at" TEXT,
  "Finish by" TEXT,
  "Duration" TEXT,
  "Distance(km)" TEXT,
  "Load" TEXT,
  "Driver Phone_normalized" TEXT,
  "Latitude_new" TEXT,
  "Longitude_new" TEXT,
  "display_name" TEXT,
  "geocode_status" TEXT,
  "same long lat?" TEXT,
  "google_status" TEXT,
  "google_error" TEXT,
  "Street / Road Name" TEXT,
  "House / Building Number or Name" TEXT,
  "Barangay / Village / Estate" TEXT,
  "City / Municipality" TEXT,
  "Province / Metro Area" TEXT,
  "Postal Code" TEXT,
  "vehicle_used" TEXT,
  "total_distance" TEXT,
  "Road Type" TEXT,
  "Surface Type" TEXT,
  "Steepness Category" TEXT,
  "Slope (%)" TEXT,
  "Elevation Gain (m)" TEXT,
  "Elevation Loss (m)" TEXT,
  "Energy (kWh)" TEXT,
  "Emissions (kg CO2)" TEXT,
  "Duration (min)" TEXT,
  "Type" TEXT
);


-- Mober FD Analytics Validation
SELECT * FROM ev_stops;
SELECT * FROM ice_stops;

-- Carbon Emissions Page
-- Total CO₂e
SELECT SUM("Emissions (kg CO2)"::NUMERIC) FROM ev_stops;
SELECT SUM("Emissions (kg CO2)"::NUMERIC) FROM ice_stops;

SELECT
    (SELECT SUM("Emissions (kg CO2)"::NUMERIC) FROM ev_stops) +
    (SELECT SUM("Emissions (kg CO2)"::NUMERIC) FROM ice_stops) AS total_co2e_all;

-- Pollution Prevented
SELECT
    (SELECT SUM("Distance(km)"::NUMERIC) FROM ev_stops) * 0.231 -
    (SELECT SUM("Emissions (kg CO2)"::NUMERIC) FROM ev_stops) AS pollution_prevented_ev_contextual;
SELECT
    (SELECT SUM("Emissions (kg CO2)"::NUMERIC) FROM ice_stops) -
    (SELECT SUM("Distance(km)"::NUMERIC) FROM ice_stops) *
    (SELECT SUM("Emissions (kg CO2)"::NUMERIC) / SUM("Distance(km)"::NUMERIC) FROM ev_stops) AS pollution_prevented_ice_contextual;

SELECT
    (SELECT SUM("Emissions (kg CO2)"::NUMERIC) FROM ice_stops) -
    (SELECT SUM("Emissions (kg CO2)"::NUMERIC) FROM ev_stops) AS pollution_prevented_all;
	
-- Emissions Intensity
SELECT
    SUM("Emissions (kg CO2)"::NUMERIC)
    /
    SUM("Distance(km)"::NUMERIC)
FROM ev_stops
AS emission_intensity_ev;
SELECT
    SUM("Emissions (kg CO2)"::NUMERIC)
    /
    SUM("Distance(km)"::NUMERIC)
FROM ice_stops
AS emission_intensity_ice;

SELECT
    ((SELECT SUM("Emissions (kg CO2)"::NUMERIC) FROM ev_stops) + (SELECT SUM("Emissions (kg CO2)"::NUMERIC) FROM ice_stops))
    /
    ((SELECT SUM("Distance(km)"::NUMERIC) FROM ev_stops) + (SELECT SUM("Distance(km)"::NUMERIC) FROM ice_stops))
AS emission_intensity_all;

-- GLEC Compliance
SELECT
    ((0.231 - (SUM("Emissions (kg CO2)"::NUMERIC) / SUM("Distance(km)"::NUMERIC))) / 0.231) * 100 AS "GLEC Compliance EV"
FROM
    ev_stops
WHERE
    "Distance(km)" IS NOT NULL AND "Distance(km)"::NUMERIC <> 0;

SELECT
    ((0.231 - (SUM("Emissions (kg CO2)"::NUMERIC) / SUM("Distance(km)"::NUMERIC))) / 0.231) * 100 AS "GLEC Compliance ICE"
FROM
    ice_stops
WHERE
    "Distance(km)" IS NOT NULL AND "Distance(km)"::NUMERIC <> 0;

SELECT
    ((0.231 - (SUM(total_emissions) / SUM(total_distance))) / 0.231) * 100 AS "GLEC Compliance ALL"
FROM (
    SELECT
        SUM("Emissions (kg CO2)"::NUMERIC) AS total_emissions,
        SUM("Distance(km)"::NUMERIC) AS total_distance
    FROM
        ev_stops
    WHERE
        "Distance(km)" IS NOT NULL AND "Distance(km)"::NUMERIC <> 0
    UNION ALL
    SELECT
        SUM("Emissions (kg CO2)"::NUMERIC) AS total_emissions,
        SUM("Distance(km)"::NUMERIC) AS total_distance
    FROM
        ice_stops
    WHERE
        "Distance(km)" IS NOT NULL AND "Distance(km)"::NUMERIC <> 0
) AS combined_data;

-- Carbon Emission Comparison: EV vs ICE
SELECT
    TO_CHAR(TO_DATE(
        CASE
            WHEN LENGTH(date_id) = 7 THEN '0' || date_id
            ELSE date_id
        END,
    'MMDDYYYY'), 'YYYY-MM') AS year_month,
    'EV' AS vehicle_type,
    ROUND(SUM("Emissions (kg CO2)"::NUMERIC), 3) AS total_emissions
FROM
    ev_stops
GROUP BY
    TO_CHAR(TO_DATE(
        CASE
            WHEN LENGTH(date_id) = 7 THEN '0' || date_id
            ELSE date_id
        END,
    'MMDDYYYY'), 'YYYY-MM')
UNION ALL
SELECT
    TO_CHAR(TO_DATE(
        CASE
            WHEN LENGTH(date_id) = 7 THEN '0' || date_id
            ELSE date_id
        END,
    'MMDDYYYY'), 'YYYY-MM') AS year_month,
    'ICE' AS vehicle_type,
    ROUND(SUM("Emissions (kg CO2)"::NUMERIC), 3) AS total_emissions
FROM
    ice_stops
GROUP BY
    TO_CHAR(TO_DATE(
        CASE
            WHEN LENGTH(date_id) = 7 THEN '0' || date_id
            ELSE date_id
        END,
    'MMDDYYYY'), 'YYYY-MM')
ORDER BY
    year_month, vehicle_type;

-- Trees Saved
SELECT
    COALESCE(T1.month, T2.month) AS month,
    SUM(
        CASE
            WHEN (COALESCE(T2.monthly_ice_emissions, 0) - COALESCE(T1.monthly_ev_emissions, 0)) > 0
            THEN ROUND((COALESCE(T2.monthly_ice_emissions, 0) - COALESCE(T1.monthly_ev_emissions, 0)) / 22)
            ELSE 0
        END
    ) AS trees_saved
FROM
    (SELECT
        TO_CHAR(TO_DATE(date_id, 'MMDDYYYY'), 'YYYY-MM') AS month,
        SUM("Emissions (kg CO2)"::NUMERIC) AS monthly_ev_emissions
    FROM
        ev_stops
    GROUP BY
        TO_CHAR(TO_DATE(date_id, 'MMDDYYYY'), 'YYYY-MM')) AS T1
FULL OUTER JOIN
    (SELECT
        TO_CHAR(TO_DATE(date_id, 'MMDDYYYY'), 'YYYY-MM') AS month,
        SUM("Emissions (kg CO2)"::NUMERIC) AS monthly_ice_emissions
    FROM
        ice_stops
    GROUP BY
        TO_CHAR(TO_DATE(date_id, 'MMDDYYYY'), 'YYYY-MM')) AS T2
ON
    T1.month = T2.month
GROUP BY
    COALESCE(T1.month, T2.month)
ORDER BY
    month;

-- or (use the 2nd option if the 1st command for Trees Saved doesn't work)

WITH ev_month AS (
  SELECT
    TO_CHAR(
      CASE
        WHEN date_id ~ '^\d{8}$'                       THEN TO_DATE(date_id, 'MMDDYYYY')
        WHEN date_id ~ '^\d{7}$'                       THEN TO_DATE(LPAD(date_id, 8, '0'), 'MMDDYYYY')
        WHEN date_id ~ '^\d{4}-\d{2}-\d{2}$'           THEN TO_DATE(date_id, 'YYYY-MM-DD')
        WHEN date_id ~ '^\d{1,2}/\d{1,2}/\d{4}$'       THEN TO_DATE(date_id, 'MM/DD/YYYY')
        WHEN date_id ~ '^\d{1,2}-\d{1,2}-\d{4}$'       THEN TO_DATE(date_id, 'MM-DD-YYYY')
        ELSE NULL
      END,
      'YYYY-MM'
    ) AS month,
    SUM(NULLIF("Emissions (kg CO2)", '')::NUMERIC) AS monthly_ev_emissions
  FROM public.ev_stops
  GROUP BY 1
),
ice_month AS (
  SELECT
    TO_CHAR(
      CASE
        WHEN date_id ~ '^\d{8}$'                       THEN TO_DATE(date_id, 'MMDDYYYY')
        WHEN date_id ~ '^\d{7}$'                       THEN TO_DATE(LPAD(date_id, 8, '0'), 'MMDDYYYY')
        WHEN date_id ~ '^\d{4}-\d{2}-\d{2}$'           THEN TO_DATE(date_id, 'YYYY-MM-DD')
        WHEN date_id ~ '^\d{1,2}/\d{1,2}/\d{4}$'       THEN TO_DATE(date_id, 'MM/DD/YYYY')
        WHEN date_id ~ '^\d{1,2}-\d{1,2}-\d{4}$'       THEN TO_DATE(date_id, 'MM-DD-YYYY')
        ELSE NULL
      END,
      'YYYY-MM'
    ) AS month,
    SUM(NULLIF("Emissions (kg CO2)", '')::NUMERIC) AS monthly_ice_emissions
  FROM public.ice_stops
  GROUP BY 1
)

SELECT
  COALESCE(e.month, i.month) AS month,
  SUM(
    CASE
      WHEN COALESCE(i.monthly_ice_emissions, 0) - COALESCE(e.monthly_ev_emissions, 0) > 0
        THEN ROUND( (COALESCE(i.monthly_ice_emissions, 0) - COALESCE(e.monthly_ev_emissions, 0)) / 22.0 )
      ELSE 0
    END
  ) AS trees_saved
FROM ev_month e
FULL OUTER JOIN ice_month i
  ON e.month = i.month
WHERE COALESCE(e.month, i.month) IS NOT NULL
GROUP BY COALESCE(e.month, i.month)
ORDER BY month;

-- Per-Vehicle Emissions Data
WITH AggregatedICE AS (
    SELECT
        "vehicle_used",
        SUM("Distance(km)"::NUMERIC) AS ice_total_distance,
        SUM("Emissions (kg CO2)"::NUMERIC) AS ice_emissions_kg
    FROM
        ice_stops
    GROUP BY
        "vehicle_used"
), AggregatedEV AS (
    SELECT
        "vehicle_used",
        SUM("Distance(km)"::NUMERIC) AS ev_total_distance,
        SUM("Emissions (kg CO2)"::NUMERIC) AS ev_emissions_kg
    FROM
        ev_stops
    GROUP BY
        "vehicle_used"
)
SELECT
    COALESCE(ice."vehicle_used", ev."vehicle_used") AS vehicle_plate,
    -- Total distance for the vehicle, prioritizing EV distance if available, otherwise ICE distance
    ROUND(COALESCE(ev.ev_total_distance, ice.ice_total_distance, 0), 3) AS total_distance,
    -- Total ICE emissions for the vehicle
    ROUND(COALESCE(ice.ice_emissions_kg, 0), 3) AS ice_emissions_kg,
    -- Total EV emissions for the vehicle
    ROUND(COALESCE(ev.ev_emissions_kg, 0), 3) AS ev_emissions_kg,
    -- Emissions prevented (ICE emissions - EV emissions)
    ROUND((COALESCE(ice.ice_emissions_kg, 0) - COALESCE(ev.ev_emissions_kg, 0)), 3) AS prevented_kg,
    -- Estimated trees saved (prevented_kg / 22 kg CO2 per tree per year)
    CASE
        WHEN (COALESCE(ice.ice_emissions_kg, 0) - COALESCE(ev.ev_emissions_kg, 0)) > 0
        THEN ROUND((COALESCE(ice.ice_emissions_kg, 0) - COALESCE(ev.ev_emissions_kg, 0)) / 22.0)
        ELSE 0
    END AS trees_saved,
    -- Risk Band EV (actual value): EV CO₂e (kg) / Total Distance (km)
    ROUND(CASE
        WHEN COALESCE(ev.ev_total_distance, ice.ice_total_distance, 0) > 0
        THEN COALESCE(ev.ev_emissions_kg, 0) / COALESCE(ev.ev_total_distance, ice.ice_total_distance, 0)
        ELSE 0
    END, 3) AS risk_band_ev_value,
    -- Risk Band ICE (actual value): ICE CO₂e (kg) / Total Distance (km)
    ROUND(CASE
        WHEN COALESCE(ev.ev_total_distance, ice.ice_total_distance, 0) > 0
        THEN COALESCE(ice.ice_emissions_kg, 0) / COALESCE(ev.ev_total_distance, ice.ice_total_distance, 0)
        ELSE 0
    END, 3) AS risk_band_ice_value
FROM
    AggregatedICE AS ice
FULL OUTER JOIN
    AggregatedEV AS ev
ON
    ice."vehicle_used" = ev."vehicle_used";