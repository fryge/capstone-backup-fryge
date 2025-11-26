// functions/routes/intensity.js
import { Router } from "express";
import { pool } from "../db.js";

const router = Router();

/**
 * GET /api/emissions/intensity
 * Response: { total_km, total_kg, kg_per_km }
 */
const DATE_COL = process.env.ROUTES_DATE_COL || "route_date";

router.get("/intensity", async (req, res) => {
    try {
        const GRID = Number(process.env.GRID_EF_KG_PER_KWH || 0.7); // PH grid EF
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
      SELECT
        COALESCE(SUM(CASE WHEN total_distance_km IS NOT NULL THEN total_distance_km ELSE 0 END), 0) AS total_km,
        COALESCE(SUM(
          CASE
            -- EV: routes with both distance and energy data
            WHEN total_energy_used_kwh IS NOT NULL 
                 AND total_distance_km IS NOT NULL 
            THEN total_energy_used_kwh * $1
            -- ICE: routes with distance but no energy data (baseline comparison)
            WHEN total_distance_km IS NOT NULL 
                 AND total_energy_used_kwh IS NULL
            THEN (total_distance_km / 5.0) * 2.68
            ELSE 0
          END
        ), 0) AS total_kg
      FROM routes
      WHERE 1=1 ${dateFilter};
    `;
        const { rows } = await pool.query(sql, params);
        const total_km = Number(rows[0]?.total_km ?? 0);
        const total_kg = Number(rows[0]?.total_kg ?? 0);
        const kg_per_km = total_km > 0 ? total_kg / total_km : 0;

        res.json({ total_km, total_kg, kg_per_km });
    } catch (err) {
        console.error(err);
        res.status(500).json({
            error: "Failed to compute emissions intensity",
        });
    }
});

export default router;
