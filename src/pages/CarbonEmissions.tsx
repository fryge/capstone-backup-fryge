import { useEffect, useState } from "react";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
    Calendar,
    Download,
    Search,
    Leaf,
    TrendingDown,
    Gauge,
    TreePine,
    Info,
    Zap,
    TrendingUp,
} from "lucide-react";
import { StatCard } from "@/components/ui/stat-card";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { DateRangeDialog } from "@/components/dialogs/DateRangeDialog";
import { CarbonEmissionsExportDialog } from "@/components/dialogs/CarbonEmissionsExportDialog";
import { VehicleDataExportDialog } from "@/components/dialogs/VehicleDataExportDialog";
import {
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Legend,
    ResponsiveContainer,
    Tooltip as RechartsTooltip,
} from "recharts";
import {
    Tooltip,
    TooltipProvider,
    TooltipTrigger,
    TooltipContent,
} from "@/components/ui/tooltip";
import GaugeChart from "react-gauge-chart";
import {
    generateVehicleCSV,
    generateVehicleJSON,
    generateComprehensiveReport,
    downloadFile,
    formatFilename,
    type CarbonEmissionsData,
    type ExportOptions,
    type VehicleExportOptions,
} from "@/lib/exportUtils.ts";

function formatCO2e(kg: number) {
    return kg >= 1000
        ? `${(kg / 1000).toFixed(2)} t`
        : `${kg.toLocaleString(undefined, { maximumFractionDigits: 2 })} kg`;
}

// Always bypass HTTP cache to ensure date-filtered queries return fresh data
const fetchNoCache = (url: string) => fetch(url, { cache: "no-store" });

// ---------------- API URLs ----------------
const API_HOST = window.location.hostname;
const TOTAL_URL = `http://${API_HOST}:3001/api/emissions/total`;
const INTENSITY_URL = `http://${API_HOST}:3001/api/emissions/intensity`;
const TREES_URL = `http://${API_HOST}:3001/api/emissions/trees`;
const GLEC_URL = `http://${API_HOST}:3001/api/emissions/glec`;
const COMPARISON_URL = `http://${API_HOST}:3001/api/emissions/comparison`;
const TREES_SERIES_URL = `http://${API_HOST}:3001/api/emissions/trees-series`;
const VEHICLES_URL = `http://${API_HOST}:3001/api/emissions/vehicles`;
const VEHICLES_MONTHLY_URL = `http://${API_HOST}:3001/api/emissions/vehicles-monthly`;
const GLEC_MONTHLY_URL = `http://${API_HOST}:3001/api/emissions/glec-monthly`;
// ---------------- Types ----------------
type EmissionComparisonPoint = { month: string; ICE: number; EV: number };
type TreesSavedPoint = { month: string; trees: number };

type MonthlyGLECPoint = {
    month: string;
    monthKey: string;
    glecPct: number;
    f1: number;
    f2: number;
    f3: number;
    fleetIntensity: number | null;
    evEfficiency: number | null;
    evIntensity: number | null;
    iceIntensity: number | null;
    totalKm: number;
    totalKwh: number;
    completeness: number;
};

type VehicleRow = {
    plateNo: string;
    month?: string;
    monthKey?: string;
    distance: number;
    iceCO2: number;
    evCO2: number;
    prevented: number;
    trees: number;
    riskBand: string;
};

export default function CarbonEmissions() {
    // ------- Headline cards -------
    const [totalKg, setTotalKg] = useState<number | null>(null);
    const [err, setErr] = useState<string | null>(null);

    const [intensity, setIntensity] = useState<number | null>(null);
    const [intensityErr, setIntensityErr] = useState<string | null>(null);

    const [treesCount, setTreesCount] = useState<number | null>(null);
    const [treesErr, setTreesErr] = useState<string | null>(null);

    // Monthly values for headline cards
    const [monthlyCO2e, setMonthlyCO2e] = useState<number | null>(null);
    const [monthlyPollutionPrevented, setMonthlyPollutionPrevented] = useState<
        number | null
    >(null);
    const [monthlyIntensity, setMonthlyIntensity] = useState<number | null>(
        null
    );

    // ------- GLEC -------
    const [glecPct, setGlecPct] = useState<number | null>(null);
    const [glecErr, setGlecErr] = useState<string | null>(null);

    // Detail card values from /glec
    const [evEff, setEvEff] = useState<number | null>(null); // km/kWh
    const [evInt, setEvInt] = useState<number | null>(null); // kg CO₂/km for EV emissions intensity
    const [iceInt, setIceInt] = useState<number | null>(null); // kg/km   <-- FIXED (was "the const")
    const [fleetInt, setFleetInt] = useState<number | null>(null); // kg/km
    const [industryAvg, setIndustryAvg] = useState<number | null>(null); // kg/km
    const [perfVsIndustry, setPerfVsIndustry] = useState<number | null>(null); // %
    const [glecThreshold, setGlecThreshold] = useState<number>(0.5);
    const [evTarget, setEvTarget] = useState<number>(3.5);

    // ------- Charts (live from API) -------
    const [emissionComparison, setEmissionComparison] = useState<
        EmissionComparisonPoint[]
    >([]);
    const [treesSaved, setTreesSaved] = useState<TreesSavedPoint[]>([]);
    const [monthlyGLEC, setMonthlyGLEC] = useState<MonthlyGLECPoint[]>([]);
    const [dateRangeOpen, setDateRangeOpen] = useState(false);
    const [dateRange, setDateRange] = useState("Select Date Range");
    const [fromIso, setFromIso] = useState<string | null>(null);
    const [toIso, setToIso] = useState<string | null>(null);
    const [preventedKg, setPreventedKg] = useState<number | null>(null);

    // Export dialogs
    const [carbonExportOpen, setCarbonExportOpen] = useState(false);
    const [vehicleExportOpen, setVehicleExportOpen] = useState(false);

    useEffect(() => {
        // Total CO2e
        (async () => {
            try {
                setErr(null);
                const qs = new URLSearchParams();
                if (fromIso) qs.set("from", fromIso);
                if (toIso) qs.set("to", toIso);
                const res = await fetchNoCache(`${TOTAL_URL}?${qs.toString()}`);
                if (!res.ok) throw new Error(`HTTP ${res.status}`);
                const { total_kg } = await res.json();
                setTotalKg(Number(total_kg ?? 0));
            } catch (e: any) {
                setErr(e?.message ?? "Failed to load total emissions");
                setTotalKg(null);
            }
        })();

        // Emission Intensity
        (async () => {
            try {
                setIntensityErr(null);
                const qs = new URLSearchParams();
                if (fromIso) qs.set("from", fromIso);
                if (toIso) qs.set("to", toIso);
                const res = await fetchNoCache(
                    `${INTENSITY_URL}?${qs.toString()}`
                );
                if (!res.ok) throw new Error(`HTTP ${res.status}`);
                const { kg_per_km } = await res.json();
                setIntensity(Number(kg_per_km ?? 0));
            } catch (e: any) {
                setIntensityErr(
                    e?.message ?? "Failed to load emission intensity"
                );
                setIntensity(null);
            }
        })();

        // Pollution Prevented (aggregate) — keep for the separate card
        (async () => {
            try {
                setTreesErr(null);
                const qs = new URLSearchParams();
                if (fromIso) qs.set("from", fromIso);
                if (toIso) qs.set("to", toIso);
                const res = await fetchNoCache(`${TREES_URL}?${qs.toString()}`);
                if (!res.ok) throw new Error(`HTTP ${res.status}`);
                const { pollution_prevented_kg } = await res.json();
                setPreventedKg(
                    Number.isFinite(pollution_prevented_kg)
                        ? Number(pollution_prevented_kg)
                        : 0
                );
            } catch (e: any) {
                setTreesErr(e?.message ?? "Failed to load trees saved");
                setPreventedKg(null);
            }
        })();

        // GLEC + detail metrics
        (async () => {
            try {
                setGlecErr(null);
                const qs = new URLSearchParams();
                if (fromIso) qs.set("from", fromIso);
                if (toIso) qs.set("to", toIso);
                const res = await fetchNoCache(`${GLEC_URL}?${qs.toString()}`);
                if (!res.ok) throw new Error(`HTTP ${res.status}`);
                const data = await res.json();
                const pct = Number(data?.scores?.glec_pct ?? 0);
                setGlecPct(Number.isFinite(pct) ? pct : 0);

                setEvEff(data?.ev?.efficiency_km_per_kwh ?? null);
                setEvInt(data?.ev?.intensity_kg_per_km ?? null);
                setIceInt(data?.ice?.intensity_kg_per_km ?? null);
                setFleetInt(data?.totals?.intensity_kg_per_km ?? null);
                setIndustryAvg(data?.refs?.industry_avg_intensity ?? null);
                setPerfVsIndustry(
                    data?.refs?.comparisons?.performance_vs_industry_pct ?? null
                );
                if (data?.refs?.targets?.glec_threshold != null) {
                    setGlecThreshold(Number(data.refs.targets.glec_threshold));
                }
                if (data?.refs?.targets?.ev_efficiency_target != null) {
                    setEvTarget(Number(data.refs.targets.ev_efficiency_target));
                }
            } catch (e: any) {
                setGlecErr(e?.message ?? "Failed to load GLEC compliance");
                setGlecPct(null);
                setEvEff(null);
                setEvInt(null);
                setIceInt(null);
                setFleetInt(null);
                setIndustryAvg(null);
                setPerfVsIndustry(null);
            }
        })();

        // --------- Charts ---------
        const MONTHS = [
            "Jan",
            "Feb",
            "Mar",
            "Apr",
            "May",
            "Jun",
            "Jul",
            "Aug",
            "Sep",
            "Oct",
            "Nov",
            "Dec",
        ];
        const prettyMonth = (key: string) => {
            const m = parseInt(key.split("-")[1], 10);
            return MONTHS[(m - 1 + 12) % 12] || key;
        };

        // EV vs ICE emissions by month
        (async () => {
            try {
                const qs = new URLSearchParams();
                if (fromIso) qs.set("from", fromIso);
                if (toIso) qs.set("to", toIso);
                const res = await fetchNoCache(
                    `${COMPARISON_URL}?${qs.toString()}`
                );
                if (!res.ok) throw new Error(`HTTP ${res.status}`);
                const { rows } = await res.json();
                const data: EmissionComparisonPoint[] = (rows || []).map(
                    (r: any) => ({
                        month: prettyMonth(r.month_key),
                        ICE: Number(r.ice_kg || 0),
                        EV: Number(r.ev_kg || 0),
                    })
                );
                setEmissionComparison(data);
            } catch (e) {
                console.error("comparison series failed:", e);
                setEmissionComparison([]);
            }
        })();

        // Trees saved by month (rounded per month), sum for headline card
        (async () => {
            try {
                const qs = new URLSearchParams();
                if (fromIso) qs.set("from", fromIso);
                if (toIso) qs.set("to", toIso);
                const res = await fetchNoCache(
                    `${TREES_SERIES_URL}?${qs.toString()}`
                );
                if (!res.ok) throw new Error(`HTTP ${res.status}`);
                const { rows } = await res.json();
                const data: TreesSavedPoint[] = (rows || []).map((r: any) => ({
                    month: prettyMonth(r.month_key),
                    trees: Number(r.trees || 0),
                }));
                setTreesSaved(data);
                // Update headline Trees Saved using the sum of monthly rounded values
                const totalMonthlyTrees = data.reduce(
                    (acc, item) =>
                        acc + (Number.isFinite(item.trees) ? item.trees : 0),
                    0
                );
                setTreesCount(totalMonthlyTrees);

                // Calculate monthly average for Trees Saved
                if (data.length > 0) {
                    const monthlyTrees = totalMonthlyTrees / data.length;
                    setMonthlyPollutionPrevented(monthlyTrees * 22); // Convert trees to kg (22 kg per tree per year)
                } else {
                    // Reset to null when no data for the selected date range
                    setMonthlyPollutionPrevented(null);
                }
            } catch (e) {
                console.error("trees series failed:", e);
                setTreesSaved([]);
                setTreesCount(0);
            }
        })();

        // Calculate monthly averages for headline cards
        (async () => {
            try {
                // Get monthly CO2e data
                const qs = new URLSearchParams();
                if (fromIso) qs.set("from", fromIso);
                if (toIso) qs.set("to", toIso);
                const res = await fetchNoCache(
                    `${COMPARISON_URL}?${qs.toString()}`
                );
                if (!res.ok) throw new Error(`HTTP ${res.status}`);
                const { rows } = await res.json();

                if (rows && rows.length > 0) {
                    // Calculate monthly average CO2e (EV emissions)
                    const monthlyEVEmissions =
                        rows.reduce(
                            (acc: number, r: any) =>
                                acc + (Number(r.ev_kg) || 0),
                            0
                        ) / rows.length;
                    setMonthlyCO2e(monthlyEVEmissions);

                    // Calculate monthly average intensity
                    const monthlyDistance =
                        rows.reduce(
                            (acc: number, r: any) =>
                                acc + (Number(r.distance_km) || 0),
                            0
                        ) / rows.length;
                    const monthlyIntensity =
                        monthlyDistance > 0
                            ? monthlyEVEmissions / monthlyDistance
                            : 0;
                    setMonthlyIntensity(monthlyIntensity);
                } else {
                    // Reset to null when no data for the selected date range
                    setMonthlyCO2e(null);
                    setMonthlyIntensity(null);
                }
            } catch (e) {
                console.error("monthly calculations failed:", e);
                setMonthlyCO2e(null);
                setMonthlyIntensity(null);
            }
        })();

        // Monthly GLEC compliance data
        (async () => {
            try {
                const qs = new URLSearchParams();
                if (fromIso) qs.set("from", fromIso);
                if (toIso) qs.set("to", toIso);
                const res = await fetchNoCache(
                    `${GLEC_MONTHLY_URL}?${qs.toString()}`
                );
                if (!res.ok) throw new Error(`HTTP ${res.status}`);
                const data = await res.json();
                const monthlyData: MonthlyGLECPoint[] = Array.isArray(
                    data?.monthly
                )
                    ? data.monthly
                    : [];
                setMonthlyGLEC(monthlyData);
            } catch (e) {
                console.error("monthly GLEC fetch failed:", e);
                setMonthlyGLEC([]);
            }
        })();
    }, [fromIso, toIso]);

    const totalCO2eText =
        monthlyCO2e === null || monthlyCO2e === 0
            ? "—"
            : formatCO2e(monthlyCO2e);
    const intensityText =
        monthlyIntensity === null
            ? "—"
            : `${monthlyIntensity.toFixed(3)} kg/km`;
    const treesSavedText =
        treesCount === null ? "—" : treesCount.toLocaleString();

    const glecPercent = glecPct ?? 0;
    const glecGauge = Math.max(0, Math.min(1, glecPercent / 100));
    const glecLabel =
        glecPercent >= 90
            ? "Excellent"
            : glecPercent >= 75
            ? "Good"
            : glecPercent >= 60
            ? "Fair"
            : "Needs Improvement";
    // Dynamic bar widths (0-100%) based on targets/thresholds
    const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
    const evEffPct = evEff && evTarget ? clamp01(evEff / evTarget) * 100 : 0;

    // EV Compliance: Show percentage relative to GLEC Standard (100% = meets standard)
    const evCompliancePct =
        evInt && glecThreshold ? clamp01(evInt / glecThreshold) * 100 : 0;

    // ICE Compliance: Show percentage relative to GLEC Standard (100% = meets standard)
    const iceCompliancePct =
        iceInt != null && glecThreshold
            ? clamp01(iceInt / glecThreshold) * 100
            : 0;

    // Fleet Compliance: Show percentage of threshold achieved
    const fleetCompliancePct =
        fleetInt && glecThreshold ? clamp01(glecThreshold / fleetInt) * 100 : 0;

    // Industry Average: Show as reference (50% of bar to indicate it's a baseline)
    const industryRefPct = 50;

    // ICE Efficiency: Calculate from the ICE intensity formula (5.0 km/L baseline)
    // Only show ICE efficiency when there's actual ICE data
    const iceEfficiencyKmPerL = iceInt != null ? 5.0 : null; // From ICE emissions formula: (distance_km / 5.0) * 2.68
    const iceEfficiencyPct = iceEfficiencyKmPerL != null ? 40 : 0; // 5.0 km/L represents baseline ICE efficiency (40% of ideal 12.5 km/L)

    const [searchQuery, setSearchQuery] = useState("");

    // ------- Vehicles (live) -------
    const [vehicles, setVehicles] = useState<VehicleRow[]>([]);
    const [vehiclesErr, setVehiclesErr] = useState<string | null>(null);
    const [page, setPage] = useState(1);
    const PAGE_SIZE = 10;

    const getRiskBadgeVariant = (risk: string) => {
        switch (risk) {
            case "Low":
                return "default";
            case "Medium":
                return "secondary";
            case "High":
                return "destructive";
            default:
                return "default";
        }
    };

    useEffect(() => {
        (async () => {
            try {
                setVehiclesErr(null);
                const qs = new URLSearchParams();
                if (fromIso) qs.set("from", fromIso);
                if (toIso) qs.set("to", toIso);
                const res = await fetchNoCache(
                    `${VEHICLES_MONTHLY_URL}?${qs.toString()}`
                );
                if (!res.ok) throw new Error(`HTTP ${res.status}`);
                const data = await res.json();
                const rows: VehicleRow[] = Array.isArray(data?.vehicles)
                    ? data.vehicles
                    : [];
                setVehicles(rows);
                setPage(1);
            } catch (e: any) {
                console.error("vehicles fetch failed:", e);
                setVehiclesErr(e?.message ?? "Failed to load vehicles");
                setVehicles([]);
            }
        })();
    }, [fromIso, toIso]);

    const filteredVehicles = vehicles.filter(
        (vehicle) =>
            vehicle.plateNo.toLowerCase().includes(searchQuery.toLowerCase()) ||
            (vehicle.month &&
                vehicle.month.toLowerCase().includes(searchQuery.toLowerCase()))
    );
    const totalPages = Math.max(
        1,
        Math.ceil(filteredVehicles.length / PAGE_SIZE)
    );
    const pageSafe = Math.min(Math.max(page, 1), totalPages);
    const startIdx = (pageSafe - 1) * PAGE_SIZE;
    const currentRows = filteredVehicles.slice(startIdx, startIdx + PAGE_SIZE);

    // Export handlers
    const handleCarbonExport = async (options: ExportOptions) => {
        // Determine the actual date range to use
        let exportFromIso = fromIso;
        let exportToIso = toIso;
        let exportDateRange = dateRange;

        if (
            options.dateRange === "custom" &&
            options.startDate &&
            options.endDate
        ) {
            // Use custom date range from dialog
            exportFromIso = options.startDate.toISOString();
            const endDate = new Date(options.endDate);
            endDate.setHours(23, 59, 59, 999); // End of day
            exportToIso = endDate.toISOString();
            exportDateRange = `${options.startDate.toLocaleDateString()} — ${options.endDate.toLocaleDateString()}`;
        } else if (options.dateRange === "last7days") {
            const endDate = new Date();
            const startDate = new Date();
            startDate.setDate(endDate.getDate() - 7);
            exportFromIso = startDate.toISOString();
            exportToIso = endDate.toISOString();
            exportDateRange = "Last 7 Days";
        } else if (options.dateRange === "last30days") {
            const endDate = new Date();
            const startDate = new Date();
            startDate.setDate(endDate.getDate() - 30);
            exportFromIso = startDate.toISOString();
            exportToIso = endDate.toISOString();
            exportDateRange = "Last 30 Days";
        } else if (options.dateRange === "lastquarter") {
            const endDate = new Date();
            const startDate = new Date();
            startDate.setMonth(endDate.getMonth() - 3);
            exportFromIso = startDate.toISOString();
            exportToIso = endDate.toISOString();
            exportDateRange = "Last Quarter";
        }

        // Fetch fresh data with the selected date range
        let exportData: CarbonEmissionsData;

        try {
            // Fetch all required data with the new date range
            const [
                totalRes,
                intensityRes,
                treesRes,
                glecRes,
                comparisonRes,
                treesSeriesRes,
                vehiclesRes,
                monthlyGlecRes,
            ] = await Promise.all([
                fetchNoCache(
                    `${TOTAL_URL}?${new URLSearchParams({
                        ...(exportFromIso && { from: exportFromIso }),
                        ...(exportToIso && { to: exportToIso }),
                    }).toString()}`
                ),
                fetchNoCache(
                    `${INTENSITY_URL}?${new URLSearchParams({
                        ...(exportFromIso && { from: exportFromIso }),
                        ...(exportToIso && { to: exportToIso }),
                    }).toString()}`
                ),
                fetchNoCache(
                    `${TREES_URL}?${new URLSearchParams({
                        ...(exportFromIso && { from: exportFromIso }),
                        ...(exportToIso && { to: exportToIso }),
                    }).toString()}`
                ),
                fetchNoCache(
                    `${GLEC_URL}?${new URLSearchParams({
                        ...(exportFromIso && { from: exportFromIso }),
                        ...(exportToIso && { to: exportToIso }),
                    }).toString()}`
                ),
                fetchNoCache(
                    `${COMPARISON_URL}?${new URLSearchParams({
                        ...(exportFromIso && { from: exportFromIso }),
                        ...(exportToIso && { to: exportToIso }),
                    }).toString()}`
                ),
                fetchNoCache(
                    `${TREES_SERIES_URL}?${new URLSearchParams({
                        ...(exportFromIso && { from: exportFromIso }),
                        ...(exportToIso && { to: exportToIso }),
                    }).toString()}`
                ),
                fetchNoCache(
                    `${VEHICLES_MONTHLY_URL}?${new URLSearchParams({
                        ...(exportFromIso && { from: exportFromIso }),
                        ...(exportToIso && { to: exportToIso }),
                    }).toString()}`
                ),
                fetchNoCache(
                    `${GLEC_MONTHLY_URL}?${new URLSearchParams({
                        ...(exportFromIso && { from: exportFromIso }),
                        ...(exportToIso && { to: exportToIso }),
                    }).toString()}`
                ),
            ]);

            const [
                totalData,
                intensityData,
                treesData,
                glecData,
                comparisonData,
                treesSeriesData,
                vehiclesData,
                monthlyGlecData,
            ] = await Promise.all([
                totalRes.json(),
                intensityRes.json(),
                treesRes.json(),
                glecRes.json(),
                comparisonRes.json(),
                treesSeriesRes.json(),
                vehiclesRes.json(),
                monthlyGlecRes.json(),
            ]);

            // Process the data similar to the main useEffect
            const MONTHS = [
                "Jan",
                "Feb",
                "Mar",
                "Apr",
                "May",
                "Jun",
                "Jul",
                "Aug",
                "Sep",
                "Oct",
                "Nov",
                "Dec",
            ];
            const prettyMonth = (key: string) => {
                const m = parseInt(key.split("-")[1], 10);
                return MONTHS[(m - 1 + 12) % 12] || key;
            };

            const emissionComparison = (comparisonData.rows || []).map(
                (r: any) => ({
                    month: prettyMonth(r.month_key),
                    ICE: Number(r.ice_kg || 0),
                    EV: Number(r.ev_kg || 0),
                })
            );

            const treesSaved = (treesSeriesData.rows || []).map((r: any) => ({
                month: prettyMonth(r.month_key),
                trees: Number(r.trees || 0),
            }));

            const monthlyGLEC = (monthlyGlecData.monthly || []).map(
                (r: any) => ({
                    month: r.month,
                    monthKey: r.monthKey,
                    glecPct: r.glecPct,
                    f1: r.f1,
                    f2: r.f2,
                    f3: r.f3,
                    fleetIntensity: r.fleetIntensity,
                    evEfficiency: r.evEfficiency,
                    evIntensity: r.evIntensity,
                    iceIntensity: r.iceIntensity,
                    totalKm: r.totalKm,
                    totalKwh: r.totalKwh,
                    completeness: r.completeness,
                })
            );

            const vehicles = (vehiclesData.vehicles || []).map((r: any) => ({
                plateNo: r.plateNo,
                month: r.month,
                monthKey: r.monthKey,
                distance: r.distance,
                iceCO2: r.iceCO2,
                evCO2: r.evCO2,
                prevented: r.prevented,
                trees: r.trees,
                riskBand: r.riskBand,
            }));

            // Calculate monthly averages
            const monthlyCO2e =
                emissionComparison.length > 0
                    ? emissionComparison.reduce((acc, r) => acc + r.EV, 0) /
                      emissionComparison.length
                    : null;
            const monthlyPollutionPrevented =
                treesSaved.length > 0
                    ? (treesSaved.reduce((acc, r) => acc + r.trees, 0) /
                          treesSaved.length) *
                      22
                    : null;
            const monthlyIntensity = intensityData.kg_per_km || null;

            exportData = {
                totalCO2e: Number(totalData.total_kg ?? 0),
                monthlyCO2e,
                monthlyPollutionPrevented,
                monthlyIntensity,
                treesCount: treesSaved.reduce((acc, r) => acc + r.trees, 0),
                glecPct: Number(glecData?.scores?.glec_pct ?? 0),
                evEff: glecData?.ev?.efficiency_km_per_kwh ?? null,
                evInt: glecData?.ev?.intensity_kg_per_km ?? null,
                iceInt: glecData?.ice?.intensity_kg_per_km ?? null,
                fleetInt: glecData?.totals?.intensity_kg_per_km ?? null,
                industryAvg: glecData?.refs?.industry_avg_intensity ?? null,
                perfVsIndustry:
                    glecData?.refs?.comparisons?.performance_vs_industry_pct ??
                    null,
                emissionComparison,
                treesSaved,
                monthlyGLEC,
                vehicles,
                dateRange: exportDateRange,
                fromIso: exportFromIso,
                toIso: exportToIso,
                exportTimestamp: new Date().toISOString(),
            };
        } catch (error) {
            console.error("Failed to fetch export data:", error);
            // Fallback to current data if fetch fails
            exportData = {
                totalCO2e: totalKg,
                monthlyCO2e,
                monthlyPollutionPrevented,
                monthlyIntensity,
                treesCount,
                glecPct,
                evEff,
                evInt,
                iceInt,
                fleetInt,
                industryAvg,
                perfVsIndustry,
                emissionComparison,
                treesSaved,
                monthlyGLEC,
                vehicles,
                dateRange: exportDateRange,
                fromIso: exportFromIso,
                toIso: exportToIso,
                exportTimestamp: new Date().toISOString(),
            };
        }

        // Generate CSV based on report type
        let csvContent = "";
        let filename = "";

        switch (options.reportType) {
            case "summary":
                csvContent = generateSummaryCSV(exportData);
                filename = "executive_summary";
                break;
            case "glec":
                csvContent = generateGLECCSV(exportData);
                filename = "glec_compliance_report";
                break;
            case "trends":
                csvContent = generateTrendsCSV(exportData);
                filename = "monthly_trends_analysis";
                break;
            case "vehicles":
                csvContent = generateVehicleSummaryCSV(exportData);
                filename = "vehicle_performance_report";
                break;
            case "comprehensive":
            default:
                csvContent = generateComprehensiveCSV(exportData);
                filename = "comprehensive_analysis";
                break;
        }

        downloadFile(csvContent, formatFilename(filename, "csv"), "text/csv");
    };

    const handleVehicleExport = async (options: VehicleExportOptions) => {
        // Determine the actual date range to use
        let exportFromIso = fromIso;
        let exportToIso = toIso;
        let exportDateRange = dateRange;

        if (
            options.dateRange === "custom" &&
            options.startDate &&
            options.endDate
        ) {
            // Use custom date range from dialog
            exportFromIso = options.startDate.toISOString();
            const endDate = new Date(options.endDate);
            endDate.setHours(23, 59, 59, 999); // End of day
            exportToIso = endDate.toISOString();
            exportDateRange = `${options.startDate.toLocaleDateString()} — ${options.endDate.toLocaleDateString()}`;
        } else if (options.dateRange === "last7days") {
            const endDate = new Date();
            const startDate = new Date();
            startDate.setDate(endDate.getDate() - 7);
            exportFromIso = startDate.toISOString();
            exportToIso = endDate.toISOString();
            exportDateRange = "Last 7 Days";
        } else if (options.dateRange === "last30days") {
            const endDate = new Date();
            const startDate = new Date();
            startDate.setDate(endDate.getDate() - 30);
            exportFromIso = startDate.toISOString();
            exportToIso = endDate.toISOString();
            exportDateRange = "Last 30 Days";
        } else if (options.dateRange === "lastquarter") {
            const endDate = new Date();
            const startDate = new Date();
            startDate.setMonth(endDate.getMonth() - 3);
            exportFromIso = startDate.toISOString();
            exportToIso = endDate.toISOString();
            exportDateRange = "Last Quarter";
        }

        let vehiclesToExport = vehicles;

        // If custom date range is selected, fetch fresh data
        if (
            options.dateRange !== "current" &&
            (exportFromIso !== fromIso || exportToIso !== toIso)
        ) {
            try {
                const vehiclesRes = await fetchNoCache(
                    `${VEHICLES_MONTHLY_URL}?${new URLSearchParams({
                        ...(exportFromIso && { from: exportFromIso }),
                        ...(exportToIso && { to: exportToIso }),
                    }).toString()}`
                );
                const vehiclesData = await vehiclesRes.json();

                vehiclesToExport = (vehiclesData.vehicles || []).map(
                    (r: any) => ({
                        plateNo: r.plateNo,
                        month: r.month,
                        monthKey: r.monthKey,
                        distance: r.distance,
                        iceCO2: r.iceCO2,
                        evCO2: r.evCO2,
                        prevented: r.prevented,
                        trees: r.trees,
                        riskBand: r.riskBand,
                    })
                );
            } catch (error) {
                console.error(
                    "Failed to fetch vehicle data for export:",
                    error
                );
                // Fallback to current data
            }
        } else {
            // Use current filtered data
            vehiclesToExport =
                options.dataScope === "all" ? vehicles : filteredVehicles;
        }

        const metadata = {
            totalVehicles: vehiclesToExport.length,
            filteredVehicles:
                options.dataScope === "all"
                    ? vehiclesToExport.length
                    : filteredVehicles.length,
            searchQuery: searchQuery || undefined,
            dateRange: exportDateRange,
        };

        const content = generateVehicleCSV(vehiclesToExport, options, metadata);
        downloadFile(
            content,
            formatFilename("vehicle_emissions_data", "csv"),
            "text/csv"
        );
    };

    // Helper functions to generate different CSV reports
    const generateSummaryCSV = (data: CarbonEmissionsData): string => {
        const headers = ["Metric", "Value", "Unit"];
        let csvContent = headers.join(",") + "\n";

        csvContent += `"Total CO₂e",${data.totalCO2e || 0},"kg"\n`;
        csvContent += `"Monthly CO₂e",${data.monthlyCO2e || 0},"kg"\n`;
        csvContent += `"Pollution Prevented",${
            data.monthlyPollutionPrevented || 0
        },"kg"\n`;
        csvContent += `"Emission Intensity",${
            data.monthlyIntensity || 0
        },"kg/km"\n`;
        csvContent += `"Trees Saved",${data.treesCount || 0},"count"\n`;
        csvContent += `"GLEC Compliance",${data.glecPct || 0},"%"\n`;

        return csvContent;
    };

    const generateGLECCSV = (data: CarbonEmissionsData): string => {
        const headers = ["GLEC Metric", "Value", "Unit", "Status"];
        let csvContent = headers.join(",") + "\n";

        csvContent += `"Overall Compliance",${data.glecPct || 0},"%","${
            (data.glecPct || 0) >= 75
                ? "Good"
                : (data.glecPct || 0) >= 60
                ? "Fair"
                : "Needs Improvement"
        }"\n`;
        csvContent += `"EV Efficiency",${data.evEff || 0},"km/kWh","${
            (data.evEff || 0) >= 3.5 ? "Target Met" : "Below Target"
        }"\n`;
        csvContent += `"EV Intensity",${data.evInt || 0},"kg CO₂/km","${
            (data.evInt || 0) <= 0.5 ? "Compliant" : "Exceeds Threshold"
        }"\n`;
        csvContent += `"ICE Intensity",${
            data.iceInt || 0
        },"kg CO₂/km","Baseline"\n`;
        csvContent += `"Fleet Intensity",${data.fleetInt || 0},"kg CO₂/km","${
            (data.fleetInt || 0) <= 0.5 ? "Compliant" : "Exceeds Threshold"
        }"\n`;
        csvContent += `"Industry Average",${
            data.industryAvg || 0
        },"kg CO₂/km","Reference"\n`;
        csvContent += `"Performance vs Industry",${
            data.perfVsIndustry || 0
        },"%","${(data.perfVsIndustry || 0) >= 0 ? "Better" : "Worse"}"\n`;

        return csvContent;
    };

    const generateTrendsCSV = (data: CarbonEmissionsData): string => {
        const headers = [
            "Month",
            "EV Emissions (kg)",
            "ICE Emissions (kg)",
            "Trees Saved",
            "GLEC Compliance (%)",
        ];
        let csvContent = headers.join(",") + "\n";

        // Combine emission comparison and trees saved data
        const months = new Set([
            ...data.emissionComparison.map((d) => d.month),
            ...data.treesSaved.map((d) => d.month),
        ]);

        months.forEach((month) => {
            const emissionData = data.emissionComparison.find(
                (d) => d.month === month
            );
            const treesData = data.treesSaved.find((d) => d.month === month);
            const glecData = data.monthlyGLEC.find((d) => d.month === month);

            csvContent += `"${month}",${emissionData?.EV || 0},${
                emissionData?.ICE || 0
            },${treesData?.trees || 0},${glecData?.glecPct || 0}\n`;
        });

        return csvContent;
    };

    const generateVehicleSummaryCSV = (data: CarbonEmissionsData): string => {
        const headers = [
            "Plate Number",
            "Month",
            "Distance (km)",
            "ICE CO₂e (g)",
            "EV CO₂e (g)",
            "Prevented (g)",
            "Trees",
            "Risk Band",
        ];
        let csvContent = headers.join(",") + "\n";

        data.vehicles.forEach((vehicle) => {
            csvContent += `"${vehicle.plateNo}","${vehicle.month || "—"}",${
                vehicle.distance
            },${vehicle.iceCO2},${vehicle.evCO2},${vehicle.prevented},${
                vehicle.trees
            },"${vehicle.riskBand}"\n`;
        });

        return csvContent;
    };

    const generateComprehensiveCSV = (data: CarbonEmissionsData): string => {
        let csvContent = "# Comprehensive Carbon Emissions Report\n";
        csvContent += `# Generated: ${new Date().toISOString()}\n`;
        csvContent += `# Date Range: ${data.dateRange}\n\n`;

        // Summary Section
        csvContent += "# SUMMARY METRICS\n";
        csvContent += "Metric,Value,Unit\n";
        csvContent += `"Total CO₂e",${data.totalCO2e || 0},"kg"\n`;
        csvContent += `"Monthly CO₂e",${data.monthlyCO2e || 0},"kg"\n`;
        csvContent += `"Pollution Prevented",${
            data.monthlyPollutionPrevented || 0
        },"kg"\n`;
        csvContent += `"Emission Intensity",${
            data.monthlyIntensity || 0
        },"kg/km"\n`;
        csvContent += `"Trees Saved",${data.treesCount || 0},"count"\n\n`;

        // GLEC Section
        csvContent += "# GLEC COMPLIANCE\n";
        csvContent += "Metric,Value,Unit,Status\n";
        csvContent += `"Overall Compliance",${data.glecPct || 0},"%","${
            (data.glecPct || 0) >= 75
                ? "Good"
                : (data.glecPct || 0) >= 60
                ? "Fair"
                : "Needs Improvement"
        }"\n`;
        csvContent += `"EV Efficiency",${data.evEff || 0},"km/kWh","${
            (data.evEff || 0) >= 3.5 ? "Target Met" : "Below Target"
        }"\n`;
        csvContent += `"Fleet Intensity",${data.fleetInt || 0},"kg CO₂/km","${
            (data.fleetInt || 0) <= 0.5 ? "Compliant" : "Exceeds Threshold"
        }"\n\n`;

        // Monthly Trends Section
        csvContent += "# MONTHLY TRENDS\n";
        csvContent +=
            "Month,EV Emissions (kg),ICE Emissions (kg),Trees Saved,GLEC Compliance (%)\n";
        const months = new Set([
            ...data.emissionComparison.map((d) => d.month),
            ...data.treesSaved.map((d) => d.month),
        ]);
        months.forEach((month) => {
            const emissionData = data.emissionComparison.find(
                (d) => d.month === month
            );
            const treesData = data.treesSaved.find((d) => d.month === month);
            const glecData = data.monthlyGLEC.find((d) => d.month === month);
            csvContent += `"${month}",${emissionData?.EV || 0},${
                emissionData?.ICE || 0
            },${treesData?.trees || 0},${glecData?.glecPct || 0}\n`;
        });

        csvContent += "\n# VEHICLE DATA\n";
        csvContent +=
            "Plate Number,Month,Distance (km),ICE CO₂e (g),EV CO₂e (g),Prevented (g),Trees,Risk Band\n";
        data.vehicles.forEach((vehicle) => {
            csvContent += `"${vehicle.plateNo}","${vehicle.month || "—"}",${
                vehicle.distance
            },${vehicle.iceCO2},${vehicle.evCO2},${vehicle.prevented},${
                vehicle.trees
            },"${vehicle.riskBand}"\n`;
        });

        return csvContent;
    };

    return (
        <div className="flex-1 space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">
                        Carbon Emissions
                    </h1>
                    <p className="text-muted-foreground">
                        Track and analyze your fleet's environmental impact
                    </p>
                </div>
                <div className="flex gap-2">
                    <Button
                        variant="outline"
                        onClick={() => setDateRangeOpen(true)}
                        size="sm"
                    >
                        <Calendar className="mr-2 h-4 w-4" />
                        {dateRange}
                    </Button>
                    <Button size="sm" onClick={() => setCarbonExportOpen(true)}>
                        <Download className="mr-2 h-4 w-4" />
                        Export Report
                    </Button>
                </div>
            </div>

            {/* ICE Emissions Disclaimer */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <div className="flex items-start gap-3">
                    <Info className="h-5 w-5 text-blue-600 mt-0.5 flex-shrink-0" />
                    <div>
                        <h3 className="text-sm font-semibold text-blue-900 mb-1">
                            About ICE Emissions
                        </h3>
                        <p className="text-sm text-blue-800">
                            <strong>ICE Emissions</strong> represent
                            hypothetical emissions if the same routes were taken
                            by
                            <strong>
                                {" "}
                                Internal Combustion Engine (ICE)
                            </strong>{" "}
                            vehicles. These values are calculated using a{" "}
                            <code className="bg-blue-100 px-1 rounded">
                                {/* (Distance ÷ 5) × 2.68 */}
                                formula
                            </code>{" "}
                            and serve as a comparison baseline to demonstrate
                            the environmental benefits of your electric fleet.
                        </p>
                    </div>
                </div>
            </div>

            {/* Summary Metrics */}
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                <StatCard
                    title="Total CO₂e"
                    value={totalCO2eText}
                    subtitle="Monthly average"
                    icon={<Leaf className="h-6 w-6" />}
                    // trend="down"
                    // trendValue="↓ 18% vs last period"
                    variant="success"
                />
                <StatCard
                    title="Pollution Prevented"
                    value={
                        monthlyPollutionPrevented == null
                            ? "—"
                            : `${monthlyPollutionPrevented.toLocaleString(
                                  undefined,
                                  {
                                      maximumFractionDigits: 0,
                                  }
                              )} kg`
                    }
                    subtitle="Monthly average vs Gas Cars baseline"
                    icon={<TrendingDown className="h-6 w-6" />}
                    variant="success"
                />
                <StatCard
                    title="Emission Intensity"
                    value={intensityText}
                    subtitle="Monthly average CO₂e ÷ Distance"
                    icon={<Gauge className="h-6 w-6" />}
                    variant="default"
                />
                <StatCard
                    title="Trees Saved"
                    value={treesSavedText}
                    subtitle="Sum of monthly (Prevented ÷ 22 kg/year, rounded)"
                    icon={<TreePine className="h-6 w-6" />}
                    // trend="up"
                    // trendValue="↑ 15 this month"
                    variant="success"
                />
            </div>

            {/* GLEC Framework Compliance */}
            <Card>
                <CardHeader>
                    <CardTitle>GLEC Framework Compliance Metrics</CardTitle>
                    <CardDescription>
                        Overall fleet performance against GLEC standards (see
                        monthly trends below)
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-8">
                    {/* Overall Compliance Gauge */}
                    <div className="text-center">
                        <p className="text-base font-semibold mb-1">
                            GLEC Compliance Status
                        </p>
                        <p className="text-sm text-muted-foreground mb-4">
                            Overall fleet performance against GLEC standards
                            (&lt;0.5 kg CO₂/km, EV &gt;3.5 km/kWh)
                        </p>
                        <div className="flex justify-center">
                            <GaugeChart
                                id="glec-gauge"
                                style={{ width: "250px", height: "150px" }}
                                nrOfLevels={3}
                                arcsLength={[0.33, 0.33, 0.34]}
                                colors={["#032A6C", "#F5CD19", "#78C12C"]}
                                percent={glecGauge}
                                arcWidth={0.25}
                                needleColor="#F5CD19"
                                needleLength={0.9}
                                animate={true}
                                animationDuration={1500}
                                hideText={true}
                            />
                        </div>
                        <p className="text-4xl font-bold mt-2">
                            {Math.round(glecPercent)}%
                        </p>
                        <p className="text-base font-medium">{glecLabel}</p>
                    </div>

                    {/* Divider */}
                    <div className="border-t border-border" />

                    {/* Detailed Metrics */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        {/* Emissions Card */}
                        <div className="space-y-3 p-4 rounded-lg bg-white border-2">
                            <div className="flex items-center gap-2 text-sm">
                                <Leaf className="h-4 w-4 text-green-600" />
                                <span className="font-semibold">Emissions</span>
                            </div>
                            <div className="space-y-4">
                                <div className="flex justify-between items-center">
                                    <span className="text-sm text-muted-foreground">
                                        EV Fleet
                                    </span>
                                    <span className="text-sm text-success font-medium">
                                        {evInt == null
                                            ? "—"
                                            : `${evInt.toFixed(3)} kg CO₂/km`}
                                    </span>
                                </div>
                                <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                                    <div
                                        className="h-full bg-success"
                                        style={{ width: `${evCompliancePct}%` }}
                                    />
                                </div>
                                <div className="flex justify-between items-center">
                                    <span className="text-sm text-muted-foreground">
                                        ICE Fleet
                                    </span>
                                    <span className="text-sm font-medium">
                                        {iceInt == null
                                            ? "—"
                                            : `${iceInt.toFixed(3)} kg CO₂/km`}
                                    </span>
                                </div>
                                <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                                    {iceInt != null ? (
                                        <div
                                            className={`h-full ${
                                                iceInt &&
                                                glecThreshold &&
                                                iceInt > glecThreshold
                                                    ? "bg-destructive"
                                                    : "bg-[#032A6C]"
                                            }`}
                                            style={{
                                                width: `${iceCompliancePct}%`,
                                            }}
                                        />
                                    ) : (
                                        <div
                                            className="h-full bg-gray-200"
                                            style={{ width: "0%" }}
                                        />
                                    )}
                                </div>
                                <div className="text-sm text-muted-foreground">
                                    GLEC Standard: &lt;0.5 kg CO₂/km
                                </div>
                            </div>
                        </div>

                        {/* Energy Efficiency Card */}
                        <div className="space-y-3 p-4 rounded-lg bg-white border-2">
                            <div className="flex items-center gap-2 text-sm">
                                <Zap className="h-4 w-4 text-yellow-500" />
                                <span className="font-semibold">
                                    Energy Efficiency
                                </span>
                            </div>
                            <div className="space-y-4">
                                <div className="flex justify-between items-center">
                                    <span className="text-sm text-muted-foreground">
                                        EV
                                    </span>
                                    <span className="text-sm text-success font-medium">
                                        {evEff == null
                                            ? "—"
                                            : `${evEff.toFixed(1)} km/kWh`}
                                    </span>
                                </div>
                                <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                                    <div
                                        className="h-full bg-success"
                                        style={{ width: `${evEffPct}%` }}
                                    />
                                </div>
                                <div className="flex justify-between items-center">
                                    <span className="text-sm text-muted-foreground">
                                        ICE
                                    </span>
                                    <span className="text-sm font-medium text-[#032A6C]">
                                        {iceEfficiencyKmPerL == null
                                            ? "—"
                                            : `${iceEfficiencyKmPerL.toFixed(
                                                  1
                                              )} km/L`}
                                    </span>
                                </div>
                                <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                                    {iceEfficiencyKmPerL != null ? (
                                        <div
                                            className="h-full bg-[#032A6C]"
                                            style={{
                                                width: `${iceEfficiencyPct}%`,
                                            }}
                                        />
                                    ) : (
                                        <div
                                            className="h-full bg-gray-200"
                                            style={{ width: "0%" }}
                                        />
                                    )}
                                </div>
                                <div className="text-sm text-muted-foreground">
                                    GLEC Target: &gt;3.5 km/kWh (EV)
                                </div>
                            </div>
                        </div>

                        {/* Emission Intensity Card */}
                        <div className="space-y-3 p-4 rounded-lg bg-white border-2">
                            <div className="flex items-center gap-2 text-sm">
                                <TrendingUp className="h-4 w-4 text-blue-600" />
                                <span className="font-semibold">
                                    Emission Intensity
                                </span>
                            </div>
                            <div className="space-y-4">
                                <div className="flex justify-between items-center">
                                    <span className="text-sm text-muted-foreground">
                                        Current Fleet
                                    </span>
                                    <span className="text-sm text-success font-medium">
                                        {fleetInt == null
                                            ? "—"
                                            : `${fleetInt.toFixed(
                                                  3
                                              )} kg CO₂/km`}
                                    </span>
                                </div>
                                <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                                    <div
                                        className="h-full bg-success"
                                        style={{
                                            width: `${fleetCompliancePct}%`,
                                        }}
                                    />
                                </div>
                                <div className="flex justify-between items-center">
                                    <span className="text-sm text-muted-foreground">
                                        Industry Avg
                                    </span>
                                    <span className="text-sm font-medium">
                                        {industryAvg == null
                                            ? "—"
                                            : `${industryAvg.toFixed(
                                                  3
                                              )} kg CO₂/km`}
                                    </span>
                                </div>
                                <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                                    {industryAvg != null ? (
                                        <div
                                            className="h-full bg-gray-300"
                                            style={{
                                                width: `${industryRefPct}%`,
                                            }}
                                        />
                                    ) : (
                                        <div
                                            className="h-full bg-gray-200"
                                            style={{ width: "0%" }}
                                        />
                                    )}
                                </div>
                                <div
                                    className={
                                        "text-sm " +
                                        (perfVsIndustry != null &&
                                        perfVsIndustry < 0
                                            ? "text-destructive"
                                            : "text-success")
                                    }
                                >
                                    {perfVsIndustry == null
                                        ? "Performance vs Industry: —"
                                        : `Performance vs Industry: ${Math.abs(
                                              Math.round(perfVsIndustry)
                                          )}% ${
                                              perfVsIndustry >= 0
                                                  ? "Better"
                                                  : "Worse"
                                          }`}
                                </div>
                            </div>
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* Comparative Charts */}
            <div className="grid gap-4 md:grid-cols-2">
                <Card>
                    <CardHeader>
                        <CardTitle>Carbon Emission Comparison</CardTitle>
                        <CardDescription>
                            EV vs ICE Fleet (kg CO₂e)
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <ResponsiveContainer width="100%" height={300}>
                            <BarChart data={emissionComparison}>
                                <CartesianGrid strokeDasharray="3 3" />
                                <XAxis dataKey="month" />
                                <YAxis />
                                <RechartsTooltip />
                                <Legend />
                                <Bar
                                    dataKey="ICE"
                                    fill="#032A6C"
                                    name="ICE Emissions"
                                />
                                <Bar
                                    dataKey="EV"
                                    fill="hsl(var(--success))"
                                    name="EV Emissions"
                                />
                            </BarChart>
                        </ResponsiveContainer>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Trees Saved</CardTitle>
                        <CardDescription>
                            Monthly equivalent trees planted
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <ResponsiveContainer width="100%" height={300}>
                            <BarChart data={treesSaved}>
                                <CartesianGrid strokeDasharray="3 3" />
                                <XAxis dataKey="month" />
                                <YAxis />
                                <RechartsTooltip />
                                <Bar
                                    dataKey="trees"
                                    fill="hsl(var(--success))"
                                    name="Trees Saved"
                                />
                            </BarChart>
                        </ResponsiveContainer>
                    </CardContent>
                </Card>
            </div>

            {/* Per-Vehicle Emissions Data */}
            <Card>
                <CardHeader>
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <CardTitle>
                                Monthly Vehicle Emissions Data
                            </CardTitle>
                            <TooltipProvider>
                                <Tooltip>
                                    <TooltipTrigger asChild>
                                        <span>
                                            <Info className="h-4 w-4 text-muted-foreground cursor-pointer" />
                                        </span>
                                    </TooltipTrigger>
                                    <TooltipContent className="w-96">
                                        <div className="space-y-6">
                                            {/* Vehicle Emissions Section */}
                                            <div className="space-y-4">
                                                <h4 className="font-semibold">
                                                    Vehicle Emissions Ranges
                                                </h4>
                                                <div className="grid gap-4">
                                                    <div className="flex items-center gap-4">
                                                        <div className="h-12 w-12 rounded-full bg-[#032A6C]/20 flex items-center justify-center">
                                                            <Leaf className="h-6 w-6 text-[#032A6C]" />
                                                        </div>
                                                        <div>
                                                            <p className="font-medium">
                                                                ICE Emissions
                                                            </p>
                                                            <p className="text-sm text-muted-foreground">
                                                                Internal
                                                                Combustion
                                                                Engine Vehicles
                                                            </p>
                                                            <p className="text-lg font-bold text-[#032A6C]">
                                                                16,704 – 36,096g
                                                                CO₂e
                                                            </p>
                                                        </div>
                                                    </div>
                                                    <div className="flex items-center gap-4">
                                                        <div className="h-12 w-12 rounded-full bg-success/20 flex items-center justify-center">
                                                            <Leaf className="h-6 w-6 text-success" />
                                                        </div>
                                                        <div>
                                                            <p className="font-medium">
                                                                EV Emissions
                                                            </p>
                                                            <p className="text-sm text-muted-foreground">
                                                                Electric Vehicle
                                                                Fleet
                                                            </p>
                                                            <p className="text-lg font-bold text-success">
                                                                4,350 – 9,400g
                                                                CO₂e
                                                            </p>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Risk Bands Section */}
                                            <div className="space-y-4 pt-4 border-t">
                                                <h4 className="font-semibold">
                                                    Environmental Performance
                                                    Risk Bands
                                                </h4>
                                                <div className="space-y-3">
                                                    <div className="flex items-center justify-between">
                                                        <div className="flex items-center gap-2">
                                                            <span className="h-3 w-3 rounded-full bg-success" />
                                                            <span>
                                                                Low Risk
                                                            </span>
                                                        </div>
                                                        <span className="text-muted-foreground">
                                                            &gt; 15,000g
                                                            prevented
                                                        </span>
                                                    </div>
                                                    <div className="flex items-center justify-between">
                                                        <div className="flex items-center gap-2">
                                                            <span className="h-3 w-3 rounded-full bg-yellow-500" />
                                                            <span>
                                                                Medium Risk
                                                            </span>
                                                        </div>
                                                        <span className="text-muted-foreground">
                                                            10,000-15,000g
                                                            prevented
                                                        </span>
                                                    </div>
                                                    <div className="flex items-center justify-between">
                                                        <div className="flex items-center gap-2">
                                                            <span className="h-3 w-3 rounded-full bg-destructive" />
                                                            <span>
                                                                High Risk
                                                            </span>
                                                        </div>
                                                        <span className="text-muted-foreground">
                                                            &lt; 10,000g
                                                            prevented
                                                        </span>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </TooltipContent>
                                </Tooltip>
                            </TooltipProvider>
                        </div>
                        <div className="flex gap-2">
                            <div className="relative">
                                <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                                <Input
                                    placeholder="Search plate number or month..."
                                    className="pl-8 w-64"
                                    value={searchQuery}
                                    onChange={(e) =>
                                        setSearchQuery(e.target.value)
                                    }
                                />
                            </div>
                            <Button
                                variant="outline"
                                onClick={() => setVehicleExportOpen(true)}
                            >
                                <Download className="mr-2 h-4 w-4" />
                                Export Report
                            </Button>
                        </div>
                    </div>
                    <CardDescription>
                        Detailed emissions breakdown by vehicle and month
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Plate No.</TableHead>
                                <TableHead>Month</TableHead>
                                <TableHead>Distance (km)</TableHead>
                                <TableHead>ICE CO₂e (g)</TableHead>
                                <TableHead>EV CO₂e (g)</TableHead>
                                <TableHead>Prevented (g)</TableHead>
                                <TableHead>Trees (est.)</TableHead>
                                <TableHead>Risk Band</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {currentRows.map((vehicle) => (
                                <TableRow
                                    key={`${vehicle.plateNo}-${
                                        vehicle.monthKey || "unknown"
                                    }`}
                                >
                                    <TableCell className="font-medium">
                                        {vehicle.plateNo}
                                    </TableCell>
                                    <TableCell>
                                        {vehicle.month || "—"}
                                    </TableCell>
                                    <TableCell>{vehicle.distance}</TableCell>
                                    <TableCell className="text-[#032A6C]">
                                        {vehicle.iceCO2.toLocaleString()}
                                    </TableCell>
                                    <TableCell className="text-success">
                                        {vehicle.evCO2.toLocaleString()}
                                    </TableCell>
                                    <TableCell className="font-medium">
                                        {vehicle.prevented.toLocaleString()}
                                    </TableCell>
                                    <TableCell>{vehicle.trees}</TableCell>
                                    <TableCell>
                                        <Badge
                                            variant={getRiskBadgeVariant(
                                                vehicle.riskBand
                                            )}
                                        >
                                            {vehicle.riskBand}
                                        </Badge>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                    <div className="flex items-center justify-between mt-3 text-sm">
                        <div>
                            Rows{" "}
                            {filteredVehicles.length === 0 ? 0 : startIdx + 1}-
                            {Math.min(
                                startIdx + PAGE_SIZE,
                                filteredVehicles.length
                            )}{" "}
                            of {filteredVehicles.length}
                        </div>
                        <div className="flex gap-2">
                            <Button
                                variant="outline"
                                size="sm"
                                disabled={pageSafe <= 1}
                                onClick={() =>
                                    setPage((p) => Math.max(1, p - 1))
                                }
                            >
                                Prev
                            </Button>
                            <div className="px-2 py-1">
                                Page {pageSafe} / {totalPages}
                            </div>
                            <Button
                                variant="outline"
                                size="sm"
                                disabled={pageSafe >= totalPages}
                                onClick={() =>
                                    setPage((p) => Math.min(totalPages, p + 1))
                                }
                            >
                                Next
                            </Button>
                        </div>
                    </div>
                </CardContent>
            </Card>

            <DateRangeDialog
                open={dateRangeOpen}
                onOpenChange={setDateRangeOpen}
                onApply={(from?: Date, to?: Date) => {
                    const toExclusive = to ? new Date(to.getTime()) : undefined;
                    if (toExclusive) {
                        toExclusive.setHours(24, 0, 0, 0);
                    }
                    const fromIsoVal = from ? from.toISOString() : null;
                    const toIsoVal = toExclusive
                        ? toExclusive.toISOString()
                        : null;
                    setFromIso(fromIsoVal);
                    setToIso(toIsoVal);
                    if (from || to) {
                        const fmt = (d?: Date | null) =>
                            d ? d.toLocaleDateString() : "start";
                        setDateRange(`${fmt(from)} — ${fmt(to || null)}`);
                    } else {
                        setDateRange("Select Date Range");
                    }
                }}
            />

            {/* Export Dialogs */}
            <CarbonEmissionsExportDialog
                open={carbonExportOpen}
                onOpenChange={setCarbonExportOpen}
                dateRange={dateRange}
                onExport={handleCarbonExport}
            />

            <VehicleDataExportDialog
                open={vehicleExportOpen}
                onOpenChange={setVehicleExportOpen}
                totalVehicles={vehicles.length}
                filteredVehicles={filteredVehicles.length}
                searchQuery={searchQuery}
                onExport={handleVehicleExport}
            />
        </div>
    );
}
