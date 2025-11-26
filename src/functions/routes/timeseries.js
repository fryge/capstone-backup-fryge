// src/functions/routes/timeseries.js
import { Router } from "express";
import { pool } from "../db.js";

const router = Router();

const GRID = Number(process.env.GRID_EF_KG_PER_KWH || 0.7); // kg CO2e/kWh
const TREE = Number(process.env.TREE_ABSORB_KG_PER_YEAR || 22); // kg/year per tree

// CHANGE THIS if your date column is different (e.g. created_at)
const DATE_COL = process.env.ROUTES_DATE_COL || "route_date";

// GET /api/emissions/comparison  -> monthly ICE vs EV emissions (kg)
router.get("/comparison", async (req, res) => {
    const { from, to } = req.query;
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
    WITH norm AS (
      SELECT 
        total_distance_km, 
        total_energy_used_kwh, 
        COALESCE(${DATE_COL}, created_at) AS route_date,
        date_trunc('month', COALESCE(${DATE_COL}, created_at)) AS m
      FROM routes
      WHERE (${DATE_COL} IS NOT NULL OR created_at IS NOT NULL) ${dateFilter}
    )
    SELECT
      to_char(m, 'YYYY-MM') AS month_key,
      -- ICE emissions: Calculate what ICE emissions would have been for ALL routes with distance
      COALESCE(SUM(CASE WHEN total_distance_km IS NOT NULL THEN (total_distance_km / 5.0) * 2.68 ELSE 0 END), 0)::float8 AS ice_kg,
      -- EV emissions: Only from routes with both distance and energy data
      COALESCE(SUM(CASE WHEN total_energy_used_kwh IS NOT NULL AND total_distance_km IS NOT NULL THEN total_energy_used_kwh * $1 ELSE 0 END), 0)::float8 AS ev_kg,
      -- Distance: Sum of all distances for intensity calculation (only non-null)
      COALESCE(SUM(CASE WHEN total_distance_km IS NOT NULL THEN total_distance_km ELSE 0 END), 0)::float8 AS distance_km
    FROM norm
    GROUP BY m
    ORDER BY m;
  `;
    const { rows } = await pool.query(sql, params);
    res.json({ rows });
});

// GET /api/emissions/trees-series -> monthly trees saved (rounded, >=0)
router.get("/trees-series", async (req, res) => {
    const { from, to } = req.query;
    const params = [GRID, TREE];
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
    WITH norm AS (
      SELECT 
        total_distance_km, 
        total_energy_used_kwh, 
        COALESCE(${DATE_COL}, created_at) AS route_date,
        date_trunc('month', COALESCE(${DATE_COL}, created_at)) AS m
      FROM routes
      WHERE (${DATE_COL} IS NOT NULL OR created_at IS NOT NULL) ${dateFilter}
    )
    SELECT
      to_char(m, 'YYYY-MM') AS month_key,
      -- Calculate prevented emissions: ICE baseline - EV actual emissions (only for routes with valid data)
      ROUND(SUM(CASE 
        WHEN total_energy_used_kwh IS NOT NULL AND total_distance_km IS NOT NULL 
        THEN GREATEST((total_distance_km / 5.0) * 2.68 - total_energy_used_kwh * $1, 0) 
        ELSE 0 
      END) / $2) AS trees
    FROM norm
    GROUP BY m
    ORDER BY m;
  `;
    const { rows } = await pool.query(sql, params);
    res.json({ rows });
});

export default router;
