import React, { useState, useEffect } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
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

  // Fetch overview analytics data once
  useEffect(() => {
    fetch("/analytics/output/overview_analytics.json")
      .then((res) => {
        if (!res.ok) throw new Error("Failed to load overview analytics");
        return res.json();
      })
      .then((json) => setOverviewData(json))
      .catch((err) => console.error("Error loading overview analytics:", err))
      .finally(() => setLoading(false));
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
  // 🔍 Derived filtered overview data (computed in-memory)
const getFilteredOverview = () => {
  if (!overviewData) return null;
  const algo = filters.algorithm;

  const summary = overviewData.executive_summary;
  const perf = overviewData.algorithm_performance;
  const vehicle = overviewData.vehicle_analysis;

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
// 🌿 CARBON EMISSIONS (based on average per-route values)
const evCarbon = 0.700; // average EV carbon emission (kg per route)
const iceCarbon = 2.27; // average ICE carbon emission (kg per route)

let carbonReductionKg = 0;
let carbonReductionPercent = 0;

if (algo === "ev") {
  // EV emits less → show savings relative to ICE
  carbonReductionKg = iceCarbon - evCarbon;
  carbonReductionPercent = (iceCarbon - evCarbon)/ iceCarbon;
} else if (algo === "ice") {
  // ICE emits more → show the same delta (positive)
  carbonReductionKg = iceCarbon - evCarbon;
  carbonReductionPercent = (evCarbon - iceCarbon)/ evCarbon;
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
          fleet_avg_efficiency_ev: summary.fleet_avg_efficiency_ev,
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
          fleet_avg_efficiency_ice: summary.fleet_avg_efficiency_ice,
        },
        algorithm_performance: {
          ice: perf?.ice,
        },
        vehicle_analysis: {
          ice: vehicle?.ice,
        },
      };

    case "all":
    default:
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
          all: {
            avg_efficiency:
              ((perf?.ev?.avg_efficiency || 0) +
                (perf?.ice?.avg_efficiency || 0)) /
              2,
          },
        },
        vehicle_analysis: vehicle,
      };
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
            Analyze route performance, energy consumption, and optimization insights
          </p>
        </div>
      </div>

      {/* Filters */}
      {localActiveTab !== "optimization" && (
        <DashboardFilters onFiltersChange={handleFiltersChange} />
      )}

      {/* Tabs */}
      <Tabs
        value={localActiveTab}
        onValueChange={handleTabChange}
        className="space-y-4 sm:space-y-6"
      >
        <TabsList className="grid w-full grid-cols-3 sm:grid-cols-6 h-auto">
          <TabsTrigger value="overview">
            <BarChart3 className="h-4 w-4" /> Overview
          </TabsTrigger>
          <TabsTrigger value="emissions">
            <Leaf className="h-4 w-4" /> Carbon Emissions
          </TabsTrigger>
          <TabsTrigger value="route-analysis">
            <FileText className="h-4 w-4" /> Route Analysis
          </TabsTrigger>
          <TabsTrigger value="energy">
            <Battery className="h-4 w-4" /> Energy Analysis
          </TabsTrigger>
          <TabsTrigger value="model-diagnostics">
            <Lightbulb className="h-4 w-4" /> Predictive Insights
          </TabsTrigger>
          <TabsTrigger value="optimization">
            <Target className="h-4 w-4" /> Optimization
          </TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-4 sm:space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:gap-6">
            {/* ✅ Key Performance Indicators */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Key Performance Indicators</CardTitle>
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
                      <p className="text-sm text-muted-foreground">Total Routes Analyzed</p>
                    </div>

                    <div className="text-center p-4 bg-muted/30 rounded-lg border">
                      <p className="text-2xl font-bold text-success">
                        {filters.algorithm === "all"
                          ? "—"
                          : `${filteredOverview?.executive_summary?.energy_savings_percent?.toFixed(1) || "0"}%`}
                      </p>
                      <p className="text-sm text-muted-foreground">Avg Energy Savings</p>
                    </div>

                    <div className="text-center p-4 bg-muted/30 rounded-lg border">
                      <p className="text-2xl font-bold text-success">
                        {(
                          (filteredOverview?.executive_summary?.emissions_reduction_kg) / 1000
                        ).toFixed(5)}{" "}
                        tons
                      </p>
                      <p className="text-sm text-muted-foreground">Total CO₂ Saved</p>
                    </div>

                    <div className="text-center p-4 bg-muted/30 rounded-lg border">
                      <p className="text-2xl font-bold text-success">
                        {
                        filters.algorithm === "all"
                          ? filteredOverview?.executive_summary?.fleet_avg_efficiency_all : (
                          filteredOverview?.executive_summary?.fleet_avg_efficiency_ev ||
                          filteredOverview?.executive_summary?.fleet_avg_efficiency_ice 
                        
                        ).toFixed(3)}{" "}
                        kWh/km
                      </p>
                      <p className="text-sm text-muted-foreground">Fleet Avg Efficiency</p>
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
                  High-level insights from comprehensive route analysis across all algorithms and vehicle types
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div className="p-4 bg-success/10 border border-success/20 rounded-lg">
                    <h4 className="font-semibold text-success mb-2">✅ Top Finding</h4>
                    <p className="text-sm text-muted-foreground">
                      Elevation-based routing shows 23% energy savings potential across all vehicle types
                    </p>
                  </div>
                  <div className="p-4 bg-warning/10 border border-warning/20 rounded-lg">
                    <h4 className="font-semibold text-warning mb-2">⚠️ Key Challenge</h4>
                    <p className="text-sm text-muted-foreground">
                      Traffic congestion increases energy use by up to 45% during peak hours
                    </p>
                  </div>
                  <div className="p-4 bg-primary/10 border border-primary/20 rounded-lg">
                    <h4 className="font-semibold text-primary mb-2">🎯 Priority Action</h4>
                    <p className="text-sm text-muted-foreground">
                      Implement ML-based algorithm with traffic-aware elevation optimization
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Top Predictive Drivers Chart */}
            {/* Other sections remain same */}
           <TopPredictiveDriversChart algorithmFilter={filters.algorithm} />


            {/* Performance Overview */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Algorithm Performance</CardTitle>
                  <CardDescription>Comparative effectiveness across routing methods</CardDescription>
                </CardHeader>
                <CardContent>
                  {loading ? (
                    <div className="text-center py-4 text-muted-foreground">Loading...</div>
                  ) : (
                    <div className="space-y-3">
                      <div className="flex justify-between items-center">
                        <span className="text-sm font-medium">EV Algorithm</span>
                        <div className="flex items-center space-x-2">
                          <div className="w-16 bg-secondary/20 rounded-full h-2">
                            <div className="w-[90%] bg-success h-2 rounded-full"></div>
                          </div>
                          <span className="text-sm text-success font-semibold">
                            {overviewData?.algorithm_performance?.ev?.avg_efficiency?.toFixed(2) || '0'} kWh/km
                          </span>
                        </div>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm font-medium">ICE Algorithm</span>
                        <div className="flex items-center space-x-2">
                          <div className="w-16 bg-secondary/20 rounded-full h-2">
                            <div className="w-[75%] bg-warning h-2 rounded-full"></div>
                          </div>
                          <span className="text-sm text-warning font-semibold">
                            {overviewData?.algorithm_performance?.ice?.avg_efficiency?.toFixed(2) || '0'} kWh/km
                          </span>
                        </div>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Vehicle Type Analysis</CardTitle>
                  <CardDescription>Energy efficiency patterns by vehicle type</CardDescription>
                </CardHeader>
                <CardContent>
                  {loading ? (
                    <div className="text-center py-4 text-muted-foreground">Loading...</div>
                  ) : (
                    <div className="space-y-3">
                      <div className="flex justify-between items-center p-3 bg-success/10 border border-success/20 rounded-lg">
                        <div>
                          <p className="font-semibold text-sm">Electric Vehicles</p>
                          <p className="text-xs text-muted-foreground">
                            {overviewData?.vehicle_analysis?.ev?.best_conditions || 'Best on varied terrain'}
                          </p>
                        </div>
                        <span className="text-lg font-bold text-success">
                          {overviewData?.executive_summary?.avg_energy_ev?.toFixed(1) || '0'} kWh
                        </span>
                      </div>
                      <div className="flex justify-between items-center p-3 bg-warning/10 border border-warning/20 rounded-lg">
                        <div>
                          <p className="font-semibold text-sm">ICE Vehicles</p>
                          <p className="text-xs text-muted-foreground">
                            {overviewData?.vehicle_analysis?.ice?.best_conditions || 'Best on highways'}
                          </p>
                        </div>
                        <span className="text-lg font-bold text-warning">
                          {overviewData?.executive_summary?.avg_energy_ice?.toFixed(1) || '0'} kWh
                        </span>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        </TabsContent>

        {/* Carbon Emissions Tab */}
        {/* Other Tabs */}
        <TabsContent value="emissions">
          <CarbonEmissionsPanel algorithmFilter={filters.algorithm} />
        </TabsContent>

        {/* Route Analysis Tab */}
        <TabsContent value="route-analysis">
          <RouteAnalysisPanel algorithmFilter={filters.algorithm} />
        </TabsContent>

        {/* Energy Analysis Tab */}
        <TabsContent value="energy">
          <EnergyConsumptionPanel algorithmFilter={filters.algorithm} />
        </TabsContent>

        {/* Predictive Insights Tab */}
        <TabsContent value="model-diagnostics">
          <PredictiveInsightsPanel />
        </TabsContent>

        {/* Optimization Findings Tab */}
        <TabsContent value="optimization">
          <OptimizationFindingsPanel />
        </TabsContent>
      </Tabs>
    </div>
  );
}
