// functions/routes/glec.js
import { Router } from "express";
import { pool } from "../db.js";

const router = Router();

/**
 * GET /api/emissions/glec
 *
 * Weighted score (you already defined):
 *   F1 Emissions Standard (40%): MIN(100, (GLEC_Threshold / Fleet_Intensity) * 100)
 *   F2 Energy Efficiency (30%):  MIN(100, (Fleet_Efficiency / GLEC_Target) * 100)
 *   F3 Reporting Completeness (30%): (Complete_Rows / Total_Rows) * 100
 *   GLEC = 0.4*F1 + 0.3*F2 + 0.3*F3
 *
 * Also returns metrics for the detail cards:
 *   - ev.efficiency_km_per_kwh          (EV Fleet text at top-right of the first two cards)
 *   - ice.intensity_kg_per_km           (ICE Fleet text in the Emissions card)
 *   - totals.intensity_kg_per_km        (Current Fleet in Emission Intensity card)
 *   - refs.industry_avg_intensity       (Industry Avg in Emission Intensity card)
 *   - refs.targets.{glec_threshold, ev_efficiency_target}
 */
const DATE_COL = process.env.ROUTES_DATE_COL || "route_date";

router.get("/glec", async (req, res) => {
    try {
        // Emission factors and targets (env overrides supported)
        const GRID = Number(process.env.GRID_EF_KG_PER_KWH || 0.7); // kg CO2e per kWh
        const GLEC_THRESHOLD = Number(process.env.GLEC_INTENSITY_MAX || 0.5); // kg CO2e per km
        const GLEC_EV_TARGET = Number(process.env.GLEC_EV_TARGET || 3.5); // km per kWh
        const INDUSTRY_AVG = Number(
            process.env.INDUSTRY_AVG_KG_PER_KM || 0.195
        ); // kg/km (for display)

        // Normalize types; compute totals and EV-only aggregates; completeness per-type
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
        SELECT total_distance_km, total_energy_used_kwh
        FROM routes
        WHERE 1=1 ${dateFilter}
      ),
      agg AS (
        SELECT
          COALESCE(SUM(CASE WHEN total_distance_km IS NOT NULL THEN total_distance_km ELSE 0 END), 0)::float8 AS total_km,
          COALESCE(SUM(
            CASE
              -- EV: routes with both distance and energy data
              WHEN total_energy_used_kwh IS NOT NULL AND total_distance_km IS NOT NULL THEN total_energy_used_kwh * $1
              -- ICE: routes with distance but no energy data (baseline comparison)
              WHEN total_distance_km IS NOT NULL AND total_energy_used_kwh IS NULL THEN (total_distance_km / 5.0) * 2.68
              ELSE 0
            END
          ), 0)::float8 AS total_kg,
          -- EV-only aggregates (only with valid data)
          COALESCE(SUM(CASE WHEN total_energy_used_kwh IS NOT NULL AND total_distance_km IS NOT NULL THEN total_distance_km ELSE 0 END), 0)::float8 AS ev_km,
          COALESCE(SUM(CASE WHEN total_energy_used_kwh IS NOT NULL THEN total_energy_used_kwh ELSE 0 END), 0)::float8 AS ev_kwh,
          -- Count all rows for completeness
          COUNT(*)::int AS total_rows,
          SUM(
            CASE
              -- Complete EV routes: have both distance and energy
              WHEN total_energy_used_kwh IS NOT NULL AND total_distance_km IS NOT NULL THEN 1
              -- Complete ICE routes: have distance but no energy
              WHEN total_distance_km IS NOT NULL AND total_energy_used_kwh IS NULL THEN 1
              ELSE 0
            END
          )::int AS complete_rows,
          -- ICE km: routes with distance but no energy (baseline comparison routes)
          COALESCE(SUM(CASE WHEN total_distance_km IS NOT NULL AND total_energy_used_kwh IS NULL THEN total_distance_km ELSE 0 END), 0)::float8 AS ice_km
        FROM norm
      )
      SELECT * FROM agg;
    `;

        const { rows } = await pool.query(sql, params);
        const r = rows[0] || {};

        const total_km = Number(r.total_km || 0);
        const total_kg = Number(r.total_kg || 0);
        const ev_km = Number(r.ev_km || 0);
        const ev_kwh = Number(r.ev_kwh || 0);
        const ice_km = Number(r.ice_km || 0);
        const total_rows = Number(r.total_rows || 0);
        const complete_rows = Number(r.complete_rows || 0);

        // Core metrics: null when no data to prevent misleading non-zero UI
        const fleet_intensity = total_km > 0 ? total_kg / total_km : null; // kg/km
        const ev_eff = ev_kwh > 0 ? ev_km / ev_kwh : null; // km/kWh
        const ev_intensity = ev_km > 0 ? (ev_kwh * GRID) / ev_km : null; // kg CO₂/km for EV
        // Only show ICE intensity when there's actual EV data to compare against
        const ice_intensity = ev_km > 0 ? 2.68 / 5.0 : null; // kg/km

        // Completeness percentage (0..100)
        const completeness_pct =
            total_rows > 0 ? (complete_rows / total_rows) * 100 : 0;

        // Score components
        const f1 =
            fleet_intensity && fleet_intensity > 0
                ? Math.min(100, (GLEC_THRESHOLD / fleet_intensity) * 100)
                : 0;
        const f2 =
            ev_eff && ev_eff > 0
                ? Math.min(100, (ev_eff / GLEC_EV_TARGET) * 100)
                : 0;
        const f3 = Math.max(0, Math.min(100, completeness_pct));

        const glec_pct = f1 * 0.4 + f2 * 0.3 + f3 * 0.3;

        // Helper comparisons for the "Performance vs Industry" text if you want it later
        // Only show industry comparison when there's actual fleet data
        const perf_vs_industry_pct =
            INDUSTRY_AVG > 0 && fleet_intensity && total_km > 0
                ? (1 - fleet_intensity / INDUSTRY_AVG) * 100
                : null;

        res.json({
            // what drives the gauge
            scores: { f1, f2, f3, glec_pct },

            // totals for the page
            totals: {
                total_km,
                total_kg,
                intensity_kg_per_km: fleet_intensity, // "Current Fleet" in the Emission Intensity card
            },

            // EV block for the cards
            ev: {
                ev_km,
                ev_kwh,
                efficiency_km_per_kwh: ev_eff, // "4.2 km/kWh" style number
                intensity_kg_per_km: ev_intensity, // "0.245 kg CO₂/km" style number
            },

            // ICE block for the cards
            ice: {
                ice_km,
                intensity_kg_per_km: ice_intensity, // "0.245 kg CO₂/km" style number
            },

            // completeness shown if you want to surface it
            completeness: { complete_rows, total_rows, pct: f3 },

            // references/targets the UI may display
            refs: {
                industry_avg_intensity: total_km > 0 ? INDUSTRY_AVG : null, // "0.195 kg CO₂/km" - only show when there's data
                targets: {
                    glec_threshold: GLEC_THRESHOLD, // 0.5 kg/km
                    ev_efficiency_target: GLEC_EV_TARGET, // 3.5 km/kWh
                },
                comparisons: {
                    performance_vs_industry_pct: perf_vs_industry_pct, // +57% better ⇒ 57
                },
            },

            // factors used (for transparency/debug)
            factors: { GRID },
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Failed to compute GLEC compliance" });
    }
});

// GET /api/emissions/glec-monthly -> monthly GLEC compliance metrics
router.get("/glec-monthly", async (req, res) => {
    try {
        // Emission factors and targets (env overrides supported)
        const GRID = Number(process.env.GRID_EF_KG_PER_KWH || 0.7); // kg CO2e per kWh
        const GLEC_THRESHOLD = Number(process.env.GLEC_INTENSITY_MAX || 0.5); // kg CO2e per km
        const GLEC_EV_TARGET = Number(process.env.GLEC_EV_TARGET || 3.5); // km per kWh
        const INDUSTRY_AVG = Number(
            process.env.INDUSTRY_AVG_KG_PER_KM || 0.195
        ); // kg/km (for display)

        // Normalize types; compute totals and EV-only aggregates; completeness per-type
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
          date_trunc('month', COALESCE(${DATE_COL}, created_at)) AS month
        FROM routes
        WHERE (${DATE_COL} IS NOT NULL OR created_at IS NOT NULL) ${dateFilter}
      ),
      monthly_agg AS (
        SELECT
          month,
          to_char(month, 'YYYY-MM') AS month_key,
          to_char(month, 'Mon YYYY') AS month_display,
          -- totals (only non-null values)
          COALESCE(SUM(CASE WHEN total_distance_km IS NOT NULL THEN total_distance_km ELSE 0 END), 0)::float8 AS total_km,
          -- Total emissions (EV + ICE) for fleet intensity calculation
          COALESCE(SUM(
            CASE
              -- EV: routes with both distance and energy data
              WHEN total_energy_used_kwh IS NOT NULL AND total_distance_km IS NOT NULL THEN total_energy_used_kwh * $1
              -- ICE: routes with distance but no energy data (baseline comparison)
              WHEN total_distance_km IS NOT NULL AND total_energy_used_kwh IS NULL THEN (total_distance_km / 5.0) * 2.68
              ELSE 0
            END
          ), 0)::float8 AS total_kg,
          -- Total kWh (for display - EV routes only)
          COALESCE(SUM(CASE WHEN total_energy_used_kwh IS NOT NULL THEN total_energy_used_kwh ELSE 0 END), 0)::float8 AS total_kwh,
          -- EV-only (only with valid data)
          COALESCE(SUM(CASE WHEN total_energy_used_kwh IS NOT NULL AND total_distance_km IS NOT NULL THEN total_distance_km ELSE 0 END), 0)::float8 AS ev_km,
          COALESCE(SUM(CASE WHEN total_energy_used_kwh IS NOT NULL THEN total_energy_used_kwh ELSE 0 END), 0)::float8 AS ev_kwh,
          -- completeness (routes with distance data are considered complete)
          COUNT(*) AS total_rows,
          COUNT(CASE WHEN total_distance_km IS NOT NULL THEN 1 END) AS complete_rows
        FROM norm
        GROUP BY month
      )
      SELECT
        month_key,
        month_display,
        total_km,
        total_kg,
        total_kwh,
        ev_km,
        ev_kwh,
        total_rows,
        complete_rows,
        -- Fleet intensity (kg CO₂/km) - total emissions / total distance
        CASE 
          WHEN total_km > 0 THEN total_kg / total_km 
          ELSE NULL 
        END AS fleet_intensity,
        -- EV efficiency (km/kWh) - only when we have valid EV data
        CASE WHEN ev_kwh > 0 AND ev_km > 0 THEN ev_km / ev_kwh ELSE NULL END AS ev_efficiency,
        -- EV intensity (kg CO₂/km) - only when we have valid EV data
        CASE WHEN ev_km > 0 AND ev_kwh > 0 THEN (ev_kwh * $1) / ev_km ELSE NULL END AS ev_intensity,
        -- ICE intensity (fixed formula) - only show when there's EV data
        CASE WHEN ev_km > 0 THEN 2.68 / 5.0 ELSE NULL END AS ice_intensity
      FROM monthly_agg
      ORDER BY month DESC;
`;

        const { rows } = await pool.query(sql, params);

        const monthlyData = rows.map((r) => {
            const fleetIntensity = r.fleet_intensity;
            const evEfficiency = r.ev_efficiency;
            const completenessPct =
                r.total_rows > 0 ? (r.complete_rows / r.total_rows) * 100 : 0;

            // Score components
            const f1 =
                fleetIntensity && fleetIntensity > 0
                    ? Math.min(100, (GLEC_THRESHOLD / fleetIntensity) * 100)
                    : 0;
            const f2 =
                evEfficiency && evEfficiency > 0
                    ? Math.min(100, (evEfficiency / GLEC_EV_TARGET) * 100)
                    : 0;
            const f3 = Math.max(0, Math.min(100, completenessPct));

            const glecPct = f1 * 0.4 + f2 * 0.3 + f3 * 0.3;

            return {
                month: r.month_display,
                monthKey: r.month_key,
                glecPct: Math.round(glecPct * 10) / 10, // 1 decimal
                f1: Math.round(f1 * 10) / 10,
                f2: Math.round(f2 * 10) / 10,
                f3: Math.round(f3 * 10) / 10,
                fleetIntensity: fleetIntensity
                    ? Math.round(fleetIntensity * 1000) / 1000
                    : null,
                evEfficiency: evEfficiency
                    ? Math.round(evEfficiency * 10) / 10
                    : null,
                evIntensity: r.ev_intensity
                    ? Math.round(r.ev_intensity * 1000) / 1000
                    : null,
                iceIntensity: r.ice_intensity
                    ? Math.round(r.ice_intensity * 1000) / 1000
                    : null,
                totalKm: Math.round(r.total_km),
                totalKwh: Math.round(r.total_kwh * 10) / 10,
                completeness: Math.round(completenessPct * 10) / 10,
            };
        });

        res.json({
            monthly: monthlyData,
            targets: {
                glecThreshold: GLEC_THRESHOLD,
                evTarget: GLEC_EV_TARGET,
                industryAvg: INDUSTRY_AVG,
            },
        });
    } catch (err) {
        console.error("glec-monthly route error", err);
        res.status(500).json({
            error: "Failed to compute monthly GLEC compliance",
        });
    }
});

export default router;
