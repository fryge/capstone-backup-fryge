import React, { useState, useEffect } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { DashboardFilters } from "./DashboardFilters";
import { RouteAnalysisPanel } from "./RouteAnalysisPanel";
import { EnergyConsumptionPanel } from "./EnergyConsumptionPanel";
import { PredictiveInsightsPanel } from "./PredictiveInsightsPanel";
import { CarbonEmissionsPanel } from "./CarbonEmissionsPanel";
import { OptimizationFindingsPanel } from "./OptimizationFindingsPanel";
import { TopPredictiveDriversChart } from "./TopPredictiveDriversChart";
import {
  BarChart3,
  Battery,
  FileText,
  Leaf,
  Target,
  Lightbulb,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

// ✅ Change this interface
interface FiltersState {
  algorithm: "all" | "ev" | "ice"; // restricted to valid filter values
}

interface OverviewData {
  executive_summary?: {
    total_routes?: number;
    total_ice_routes?: number;
    total_ev_routes?: number;
    total_ice_emissions?: number;
    total_ev_emissions?: number;
    total_energy_ice?: number;
    total_energy_ev?: number;
    avg_emissions_ice?: number;
    avg_emissions_ev?: number;
    avg_energy_ice?: number;
    avg_energy_ev?: number;
    energy_savings_percent?: number;
    emissions_reduction_kg?: number;
    emissions_reduction_percent?: number;
    fleet_avg_efficiency_ev?: number;
    fleet_avg_efficiency_ice?: number;
  };
  algorithm_performance?: {
    ev?: { avg_efficiency?: number };
    ice?: { avg_efficiency?: number };
  };
  vehicle_analysis?: {
    ev?: { best_conditions?: string };
    ice?: { best_conditions?: string };
  };
}

interface EnergyData {
  summary?: {
    total_energy_ev?: number;
  };
}

export function FindingsDashboard({
  activeTab = "overview",
  onTabChange,
}: {
  activeTab?: string;
  onTabChange?: (tab: string) => void;
}) {
  const [localActiveTab, setLocalActiveTab] = useState(activeTab);
  const [filters, setFilters] = useState<FiltersState>({ algorithm: "all" });
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [overviewData, setOverviewData] = useState<OverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();
  const [energyData, setEnergyData] = useState<EnergyData | null>(null);

  // Fetch overview analytics data once
  useEffect(() => {
    fetch("/analytics/overview_analytics.json")
      .then((res) => {
        if (!res.ok) throw new Error("Failed to load overview analytics");
        return res.json();
      })
      .then((json) => setOverviewData(json))
      .catch((err) => console.error("Error loading overview analytics:", err))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    fetch("/analytics/energy_analysis_analytics.json")
      .then((res) => {
        if (!res.ok) throw new Error("Failed to load energy analytics");
        return res.json();
      })
      .then((json) => setEnergyData(json))
      .catch((err) => console.error("Error loading energy analytics:", err));
  }, []);

  // Handle tab and filter changes
  useEffect(() => {
    setLocalActiveTab(activeTab);
  }, [activeTab]);

  const handleTabChange = (tab: string) => {
    setLocalActiveTab(tab);
    onTabChange?.(tab);
  };

  const handleFiltersChange = (newFilters: FiltersState) => {
    setFilters(newFilters);
    toast({
      title: "Filters Updated",
      description: "Dashboard data has been refreshed with new filters.",
    });
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await new Promise((resolve) => setTimeout(resolve, 1500));
    setIsRefreshing(false);
    toast({
      title: "Data Refreshed",
      description: "Dashboard has been updated with the latest findings.",
    });
  };

  // 🔍 Derived filtered overview data (computed in-memory)
  const getFilteredOverview = () => {
    if (!overviewData) return null;
    const algo = filters.algorithm;

    const summary = overviewData.executive_summary;
    const perf = overviewData.algorithm_performance;
    const vehicle = overviewData.vehicle_analysis;

    const totalDistanceEV = 327315.75;
    const totalDistanceICE = 407090.1;
    const totalEnergyEV = overviewData?.executive_summary?.total_energy_ev ?? 0;
    const totalEnergyICE = overviewData?.executive_summary?.total_energy_ice;

    // ⚡ Compute average energy efficiency (kWh/km)
    const avgEV = totalDistanceEV > 0 ? totalEnergyEV / totalDistanceEV : 0;
    const avgICE = totalEnergyICE / totalDistanceICE;

    if (!summary) return null;

    // ⚡ ENERGY SAVINGS (dynamic)
    let energySavings = 0;
    const evEnergy = summary.avg_energy_ev || 0;
    const iceEnergy = summary.avg_energy_ice || 0;

    if (algo === "ev" && iceEnergy > 0) {
      // EV vs ICE → (ICE - EV) / ICE
      energySavings = ((iceEnergy - evEnergy) / iceEnergy) * 100;
    } else if (algo === "ice" && evEnergy > 0) {
      // ICE vs EV → (EV - ICE) / EV
      energySavings = ((evEnergy - iceEnergy) / evEnergy) * 100;
    } else {
      // For "ALL" → not meaningful
      energySavings = 0;
    }

    //FLEETEFFICIENY FLEET EFFICIENCY

    let fleet = 0;
    let fleet_all = "";

    if (algo === "ev" && iceEnergy > 0) {
      // EV vs ICE → (ICE - EV) / ICE
      fleet = ((iceEnergy - evEnergy) / iceEnergy) * 100;
      fleet_all = fleet.toFixed(3) + "%";
    } else if (algo === "ice" && evEnergy > 0) {
      // ICE vs EV → (EV - ICE) / EV
      fleet = ((evEnergy - iceEnergy) / evEnergy) * 100;
      fleet_all = fleet.toFixed(3) + "%";
    } else {
      // For "ALL" → not meaningful
      fleet = (summary.total_energy_ice + summary.total_energy_ev) / 2;
      fleet_all =
        fleet.toLocaleString(undefined, {
          minimumFractionDigits: 3,
          maximumFractionDigits: 3,
        }) + " kWh";
    }

    // 🌿 CARBON EMISSIONS (based on average per-route values)
    const evCarbon = 0.7; // average EV carbon emission (kg per route)
    const iceCarbon = 2.27; // average ICE carbon emission (kg per route)

    let carbonReductionKg = 0;
    let carbonReductionPercent = 0;

    if (algo === "ev") {
      // EV emits less → show savings relative to ICE
      carbonReductionKg = summary.avg_emissions_ice - evCarbon;
      carbonReductionPercent =
        ((summary.avg_emissions_ice - summary.avg_emissions_ev) /
          summary.avg_emissions_ice) *
        100;
    } else if (algo === "ice") {
      // ICE emits more → show the same delta (positive)
      carbonReductionKg = iceCarbon - evCarbon;
      carbonReductionPercent =
        ((summary.avg_emissions_ev - summary.avg_emissions_ice) /
          summary.avg_emissions_ev) *
        100;
    } else {
      // ALL → take actual data from summary
      carbonReductionKg = summary.emissions_reduction_kg;
      carbonReductionPercent = summary.emissions_reduction_percent || 0;
    }

    // Convert to tons for display
    const carbonReductionTons = carbonReductionKg / 1000;

    // 🧩 Different behaviors based on selected filter
    switch (algo) {
      case "ev":
        return {
          ...overviewData,
          executive_summary: {
            total_routes: summary.total_ev_routes,
            avg_energy_ev: summary.avg_energy_ev,
            energy_savings_percent: energySavings,
            emissions_reduction_kg: carbonReductionPercent,
            fleet_avg_efficiency_ev: avgEV.toFixed(3) + " kWh/km",
          },
          algorithm_performance: {
            ev: perf?.ev,
          },
          vehicle_analysis: {
            ev: vehicle?.ev,
          },
        };

      case "ice":
        return {
          ...overviewData,
          executive_summary: {
            total_routes: summary.total_ice_routes,
            avg_energy_ice: summary.avg_energy_ice,
            energy_savings_percent: energySavings,
            emissions_reduction_kg: carbonReductionPercent,
            fleet_avg_efficiency_ice: avgICE.toFixed(3) + " kWh/km",
          },
          algorithm_performance: {
            ice: perf?.ice,
          },
          vehicle_analysis: {
            ice: vehicle?.ice,
          },
        };

      case "all": {
        // 👇 For "ALL", use combined averages
        const avgEfficiency =
          ((summary.fleet_avg_efficiency_ev || 0) +
            (summary.fleet_avg_efficiency_ice || 0)) /
          2;
        const avgEnergy =
          ((summary.avg_energy_ev || 0) + (summary.avg_energy_ice || 0)) / 2;

        return {
          ...overviewData,
          executive_summary: {
            total_routes: summary.total_routes,
            avg_energy_ice: summary.avg_energy_ice,
            avg_energy_ev: summary.avg_energy_ev,
            energy_savings_percent: 0, // "ALL" not meaningful
            emissions_reduction_kg: summary.emissions_reduction_kg,
            emissions_reduction_tons: carbonReductionTons,
            emissions_reduction_percent: carbonReductionPercent,
            fleet_avg_efficiency_ev: summary.fleet_avg_efficiency_ev,
            fleet_avg_efficiency_ice: summary.fleet_avg_efficiency_ice,
            avg_energy_all: avgEnergy,
            fleet_avg_efficiency_all: avgEfficiency,
          },
          algorithm_performance: {
            ...perf,
          },
          vehicle_analysis: {
            ...vehicle,
          },
        };
      }
    }
  };

  const filteredOverview = getFilteredOverview();

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground truncate">
            Findings Dashboard
          </h1>
          <p className="text-muted-foreground mt-1 text-sm sm:text-base">
            Analyze route performance, energy consumption, and optimization
            insights
          </p>
        </div>
        {/* Filters */}
        {localActiveTab !== "optimization" &&
          localActiveTab !== "model-diagnostics" && (
            <DashboardFilters onFiltersChange={handleFiltersChange} />
          )}
      </div>

      {/* Tabs */}
      <Tabs
        value={localActiveTab}
        onValueChange={handleTabChange}
        className="space-y-4 sm:space-y-6"
      >
        <TabsList className="grid w-full grid-cols-3 sm:grid-cols-6 h-auto">
          <TabsTrigger value="route-analysis">
            <FileText className="h-4 w-4" />
            &nbsp;Route Analysis
          </TabsTrigger>
          <TabsTrigger value="energy">
            <Battery className="h-4 w-4" />
            &nbsp;Energy Analysis
          </TabsTrigger>
          <TabsTrigger value="emissions">
            <Leaf className="h-4 w-4" />
            &nbsp;Carbon Emissions
          </TabsTrigger>
          <TabsTrigger value="model-diagnostics">
            <Lightbulb className="h-4 w-4" />
            &nbsp;Predictive Insights
          </TabsTrigger>
          <TabsTrigger value="optimization">
            <Target className="h-4 w-4" />
            &nbsp;Optimization
          </TabsTrigger>
          <TabsTrigger value="overview">
            <BarChart3 className="h-4 w-4" />
            &nbsp;Overview
          </TabsTrigger>
        </TabsList>

        {/* Route Analysis Tab */}
        <TabsContent value="route-analysis">
          <RouteAnalysisPanel algorithmFilter={filters.algorithm} />
        </TabsContent>

        {/* Energy Analysis Tab */}
        <TabsContent value="energy">
          <EnergyConsumptionPanel algorithmFilter={filters.algorithm} />
        </TabsContent>

        {/* Carbon Emissions Tab */}
        <TabsContent value="emissions">
          <CarbonEmissionsPanel algorithmFilter={filters.algorithm} />
        </TabsContent>

        {/* Predictive Insights Tab */}
        <TabsContent value="model-diagnostics">
          <PredictiveInsightsPanel />
        </TabsContent>

        {/* Optimization Findings Tab */}
        <TabsContent value="optimization">
          <OptimizationFindingsPanel />
        </TabsContent>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-4 sm:space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:gap-6">
            {/* ✅ Key Performance Indicators */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">
                  Key Performance Indicators
                </CardTitle>
                <CardDescription>
                  Aggregate metrics across selected filter (
                  {filters.algorithm.toUpperCase()})
                </CardDescription>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <div className="text-center py-8 text-muted-foreground">
                    Loading analytics...
                  </div>
                ) : (
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="text-center p-4 bg-muted/30 rounded-lg border">
                      <p className="text-2xl font-bold text-primary">
                        {filteredOverview?.executive_summary?.total_routes?.toLocaleString() ||
                          "0"}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        Total Routes Analyzed
                      </p>
                    </div>

                    <div className="text-center p-4 bg-muted/30 rounded-lg border">
                      <p className="text-2xl font-bold text-success">
                        {filters.algorithm === "all"
                          ? "—"
                          : `${
                              filteredOverview?.executive_summary?.energy_savings_percent?.toFixed(
                                3
                              ).toLocaleString() || "0"
                            }%`}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        Avg Energy Savings
                      </p>
                    </div>

                    <div className="text-center p-4 bg-muted/30 rounded-lg border">
                      <p className="text-2xl font-bold text-success">
                        {filteredOverview?.executive_summary?.emissions_reduction_kg?.toLocaleString(
                          undefined,
                          {
                            minimumFractionDigits: 3,
                            maximumFractionDigits: 3,
                          }
                        )}{" "}
                        kg
                      </p>
                      <p className="text-sm text-muted-foreground">
                        Total CO₂ Saved
                      </p>
                    </div>

                    <div className="text-center p-4 bg-muted/30 rounded-lg border">
                      <p className="text-2xl font-bold text-success">
                        {filters.algorithm === "all"
                          ? "—"
                          : filteredOverview?.executive_summary
                              ?.fleet_avg_efficiency_ev ||
                            filteredOverview?.executive_summary
                              ?.fleet_avg_efficiency_ice}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        Fleet Avg Efficiency
                      </p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Executive Summary */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <BarChart3 className="h-5 w-5 text-primary" />
                  <span>Executive Summary</span>
                </CardTitle>
                <CardDescription>
                  High-level insights from comprehensive route analysis across
                  all algorithms and vehicle types
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div className="p-4 bg-success/10 border border-success/20 rounded-lg">
                    <h4 className="font-semibold text-success mb-2">
                      ✅ Top Finding
                    </h4>
                    <p className="text-sm text-muted-foreground">
                      Electric Vehicles (EVs) demonstrated superior energy
                      efficiency, averaging 0.222 kWh/km, compared to 0.265
                      kWh/km for Internal Combustion Engine (ICE) vehicles. This
                      highlights the clear advantage of EV routing in reducing
                      total energy consumption across trip
                    </p>
                  </div>
                  <div className="p-4 bg-warning/10 border border-warning/20 rounded-lg">
                    <h4 className="font-semibold text-warning mb-2">
                      ⚠️ Key Challenge
                    </h4>
                    <p className="text-sm text-muted-foreground">
                      ICE vehicles continue to show higher energy consumption
                      per kilometer, indicating reduced efficiency on varied
                      routes compared to EVs.
                    </p>
                  </div>
                  <div className="p-4 bg-primary/10 border border-primary/20 rounded-lg">
                    <h4 className="font-semibold text-primary mb-2">
                      🎯 Priority Action
                    </h4>
                    <p className="text-sm text-muted-foreground">
                      Prioritize EV-optimized routing algorithms, as they
                      consistently deliver lower energy consumption per
                      kilometer and support long-term sustainability goals.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Top Predictive Drivers Chart */}
            <TopPredictiveDriversChart
              algorithmFilter={filters.algorithm}
            />
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
