import { Router } from "express";
import { pool } from "../db.js";

const router = Router();

/**
 * GET /api/emissions/total
 * Sums ALL rows (no date filter).
 * EV:  total_energy_used_kwh  * GRID_EF_KG_PER_KWH (default 0.7)
 * ICE: (total_distance_km / 5) * 2.68
 */
const DATE_COL = process.env.ROUTES_DATE_COL || "route_date";

router.get("/total", async (req, res) => {
    try {
        const GRID = Number(process.env.GRID_EF_KG_PER_KWH || 0.7);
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
      SELECT COALESCE(SUM(
        CASE
          -- EV: routes with both distance and energy data
          WHEN r.total_energy_used_kwh IS NOT NULL 
               AND r.total_distance_km IS NOT NULL 
          THEN r.total_energy_used_kwh * $1
          -- ICE: routes with distance but no energy data (calculate ICE baseline)
          WHEN r.total_distance_km IS NOT NULL 
               AND r.total_energy_used_kwh IS NULL
          THEN (r.total_distance_km / 5.0) * 2.68
          ELSE 0
        END
      ), 0) AS total_kg
      FROM routes r
      WHERE 1=1 ${dateFilter};
    `;
        const { rows } = await pool.query(sql, params);
        res.json({ total_kg: Number(rows[0]?.total_kg ?? 0) });
    } catch (e) {
        console.error(e);
        res.status(500).json({ error: "Failed to compute total emissions" });
    }
});

export default router;
