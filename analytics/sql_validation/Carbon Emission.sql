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

-- 