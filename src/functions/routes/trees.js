// functions/routes/trees.js
import { Router } from "express";
import { pool } from "../db.js";

const router = Router();

/**
 * GET /api/emissions/trees
 * Computes:
 *  - pollution_prevented_kg = sum over EV trips of (ICE baseline - EV actual), floored at 0
 *    baseline (ICE)   = (total_distance_km / 5.0) * 2.68
 *    actual (EV)      = total_energy_used_kwh  * GRID_EF_KG_PER_KWH
 *  - trees_saved = ROUND(pollution_prevented_kg / TREE_ABSORB_KG_PER_YEAR)
 */
const DATE_COL = process.env.ROUTES_DATE_COL || "route_date";

router.get("/trees", async (req, res) => {
    try {
        const GRID = Number(process.env.GRID_EF_KG_PER_KWH || 0.7); // PH grid EF
        const TREE = Number(process.env.TREE_ABSORB_KG_PER_YEAR || 22); // kg CO2e/year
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
        COALESCE(SUM(
          CASE
            -- Only calculate for routes with both distance and energy (EV routes)
            WHEN total_energy_used_kwh IS NOT NULL 
                 AND total_distance_km IS NOT NULL 
            THEN GREATEST((total_distance_km / 5.0) * 2.68 - total_energy_used_kwh * $1, 0)
            ELSE 0
          END
        ), 0) AS pollution_prevented_kg
      FROM routes
      WHERE 1=1 ${dateFilter};
    `;

        const { rows } = await pool.query(sql, params);
        const prevented = Number(rows[0]?.pollution_prevented_kg ?? 0);
        const trees_saved = TREE > 0 ? Math.round(prevented / TREE) : 0;

        res.json({
            pollution_prevented_kg: prevented,
            trees_saved,
            factors: { GRID, TREE },
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Failed to compute trees saved" });
    }
});

export default router;
