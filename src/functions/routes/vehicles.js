// src/functions/routes/vehicles.js
import { Router } from "express";
import { pool } from "../db.js";

const router = Router();

// factors (override via env if needed)
const GRID = Number(process.env.GRID_EF_KG_PER_KWH || 0.7); // kg CO2e/kWh
const TREE = Number(process.env.TREE_ABSORB_KG_PER_YEAR || 22); // kg/year per tree

// change if your date column differs (or set ROUTES_DATE_COL env)
const DATE_COL = process.env.ROUTES_DATE_COL || "route_date"; // ok if missing/null

// GET /api/emissions/vehicles -> per-vehicle aggregates
router.get("/vehicles", async (req, res) => {
    const { from, to } = req.query;

    // Optional date filters
    const params = [GRID];
    let dateFilter = "";
    if (from) {
        params.push(from);
        dateFilter += ` AND (${DATE_COL} >= $${params.length} OR (${DATE_COL} IS NULL AND created_at >= $${params.length}))`;
    }
    if (to) {
        params.push(to);
        dateFilter += ` AND (${DATE_COL} < $${params.length} OR (${DATE_COL} IS NULL AND created_at < $${params.length}))`;
    }

    // Prefer joining to vehicles for plate/registration when IDs differ.
    // Match strategy:
    //   1) routes.plate_no -> vehicles.plate_no
    //   2) lower(routes.vehicle_id) = lower(vehicles.vehicle_id)
    //   3) lower(routes.vehicle_id) = lower(vehicles.registration)
    const sql = `
    WITH r AS (
      SELECT 
        vehicle_id, 
        total_distance_km, 
        total_energy_used_kwh
      FROM routes 
      WHERE 1=1 ${dateFilter}
    )
    SELECT
      -- final plate label preference: registration -> vehicle_id
      COALESCE(v.registration, r.vehicle_id::text, 'Unknown') AS plate_no,
      COALESCE(SUM(CASE WHEN r.total_distance_km IS NOT NULL THEN r.total_distance_km ELSE 0 END),0)::float8 AS distance_km,
      -- ICE emissions: Calculate what ICE emissions would have been for ALL routes of this vehicle with distance
      COALESCE(SUM(CASE WHEN r.total_distance_km IS NOT NULL THEN (r.total_distance_km / 5.0) * 2.68 * 1000 ELSE 0 END), 0)::float8 AS ice_g,
      -- EV emissions: Only from routes with both distance and energy data
      COALESCE(SUM(CASE WHEN r.total_energy_used_kwh IS NOT NULL AND r.total_distance_km IS NOT NULL THEN r.total_energy_used_kwh * $1 * 1000 ELSE 0 END), 0)::float8 AS ev_g
    FROM r
    LEFT JOIN vehicles v
      ON (
        (r.vehicle_id IS NOT NULL AND v.vehicle_id IS NOT NULL AND lower(trim(r.vehicle_id::text)) = lower(trim(v.vehicle_id)))
        OR (r.vehicle_id IS NOT NULL AND v.registration IS NOT NULL AND lower(trim(r.vehicle_id::text)) = lower(trim(v.registration)))
      )
    GROUP BY COALESCE(v.registration, r.vehicle_id::text, 'Unknown')
    ORDER BY 1;
  `;

    try {
        const { rows } = await pool.query(sql, params);

        const data = rows.map((r) => {
            const prevented_g = Math.max((r.ice_g || 0) - (r.ev_g || 0), 0);
            // tree absorption is kg/year; prevented is grams
            const trees = Math.round((prevented_g / 1000 / TREE) * 10) / 10; // 1 decimal
            const riskBand =
                prevented_g > 15000
                    ? "Low"
                    : prevented_g >= 10000
                    ? "Medium"
                    : "High";

            return {
                plateNo: r.plate_no,
                distance: Number(r.distance_km || 0),
                iceCO2: Math.round(r.ice_g || 0),
                evCO2: Math.round(r.ev_g || 0),
                prevented: Math.round(prevented_g),
                trees,
                riskBand,
            };
        });

        res.json({ vehicles: data });
    } catch (err) {
        console.error("vehicles route error", err);
        res.status(500).json({ error: "failed_to_compute_vehicles" });
    }
});

// GET /api/emissions/vehicles-monthly -> monthly per-vehicle aggregates
router.get("/vehicles-monthly", async (req, res) => {
    const { from, to } = req.query;

    // Optional date filters
    const params = [GRID];
    let dateFilter = "";
    if (from) {
        params.push(from);
        dateFilter += ` AND (${DATE_COL} >= $${params.length} OR (${DATE_COL} IS NULL AND created_at >= $${params.length}))`;
    }
    if (to) {
        params.push(to);
        dateFilter += ` AND (${DATE_COL} < $${params.length} OR (${DATE_COL} IS NULL AND created_at < $${params.length}))`;
    }

    const sql = `
    WITH r AS (
      SELECT 
        vehicle_id, 
        total_distance_km, 
        total_energy_used_kwh,
        date_trunc('month', COALESCE(${DATE_COL}, created_at)) AS month
      FROM routes 
      WHERE (${DATE_COL} IS NOT NULL OR created_at IS NOT NULL) ${dateFilter}
    )
    SELECT
      -- final plate label preference: registration -> vehicle_id
      COALESCE(v.registration, r.vehicle_id::text, 'Unknown') AS plate_no,
      to_char(r.month, 'YYYY-MM') AS month_key,
      to_char(r.month, 'Mon YYYY') AS month_display,
      COALESCE(SUM(CASE WHEN r.total_distance_km IS NOT NULL THEN r.total_distance_km ELSE 0 END),0)::float8 AS distance_km,
      -- ICE emissions: Calculate what ICE emissions would have been for ALL routes of this vehicle with distance
      COALESCE(SUM(CASE WHEN r.total_distance_km IS NOT NULL THEN (r.total_distance_km / 5.0) * 2.68 * 1000 ELSE 0 END), 0)::float8 AS ice_g,
      -- EV emissions: Only from routes with both distance and energy data
      COALESCE(SUM(CASE WHEN r.total_energy_used_kwh IS NOT NULL AND r.total_distance_km IS NOT NULL THEN r.total_energy_used_kwh * $1 * 1000 ELSE 0 END), 0)::float8 AS ev_g
    FROM r
    LEFT JOIN vehicles v
      ON (
        (r.vehicle_id IS NOT NULL AND v.vehicle_id IS NOT NULL AND lower(trim(r.vehicle_id::text)) = lower(trim(v.vehicle_id)))
        OR (r.vehicle_id IS NOT NULL AND v.registration IS NOT NULL AND lower(trim(r.vehicle_id::text)) = lower(trim(v.registration)))
      )
    GROUP BY COALESCE(v.registration, r.vehicle_id::text, 'Unknown'), r.month
    ORDER BY r.month DESC, plate_no;
  `;

    try {
        const { rows } = await pool.query(sql, params);

        const data = rows.map((r) => {
            const prevented_g = Math.max((r.ice_g || 0) - (r.ev_g || 0), 0);
            // tree absorption is kg/year; prevented is grams
            const trees = Math.round((prevented_g / 1000 / TREE) * 10) / 10; // 1 decimal
            const riskBand =
                prevented_g > 15000
                    ? "Low"
                    : prevented_g >= 10000
                    ? "Medium"
                    : "High";

            return {
                plateNo: r.plate_no,
                month: r.month_display,
                monthKey: r.month_key,
                distance: Number(r.distance_km || 0),
                iceCO2: Math.round(r.ice_g || 0),
                evCO2: Math.round(r.ev_g || 0),
                prevented: Math.round(prevented_g),
                trees,
                riskBand,
            };
        });

        res.json({ vehicles: data });
    } catch (err) {
        console.error("vehicles-monthly route error", err);
        res.status(500).json({ error: "failed_to_compute_vehicles_monthly" });
    }
});

export default router;
