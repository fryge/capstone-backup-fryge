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
  Lightbulb
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface FiltersState {
  dateRange: string;
  algorithm: string;
  vehicleType: string;
}

interface FindingsDashboardProps {
  activeTab?: string;
  onTabChange?: (tab: string) => void;
}

export function FindingsDashboard({ activeTab = "overview", onTabChange }: FindingsDashboardProps) {
  const [localActiveTab, setLocalActiveTab] = useState(activeTab);
  const [filters, setFilters] = useState<FiltersState>({
    dateRange: "last-7-days",
    algorithm: "all",
    vehicleType: "all",
  });
  const [isRefreshing, setIsRefreshing] = useState(false);
interface OverviewData {
  executive_summary?: {
    total_routes?: number;
    energy_savings_percent?: number;
    emissions_reduction_kg?: number;
    fleet_avg_efficiency?: number;
    avg_energy_ev?: number;
    avg_energy_ice?: number;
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

  const [overviewData, setOverviewData] = useState<OverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  // Fetch overview analytics data
  useEffect(() => {
    const fetchOverviewData = async () => {
      try {
        const response = await fetch('/analytics/overview_analytics.json');
        if (!response.ok) throw new Error('Failed to load analytics');
        const data = await response.json();
        setOverviewData(data);
      } catch (error) {
        console.error('Error loading overview analytics:', error);
      } finally {
        setLoading(false);
      }
    };
    
    fetchOverviewData();
  }, []);

  // Update local state when prop changes
  React.useEffect(() => {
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
    // Simulate data refresh
    await new Promise(resolve => setTimeout(resolve, 1500));
    setIsRefreshing(false);
    toast({
      title: "Data Refreshed",
      description: "Dashboard has been updated with the latest findings.",
    });
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Dashboard Header */}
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
      <DashboardFilters 
        onFiltersChange={handleFiltersChange}
      />

      {/* Main Dashboard Content */}
      <Tabs value={localActiveTab} onValueChange={handleTabChange} className="space-y-4 sm:space-y-6">
        <TabsList className="grid w-full grid-cols-3 sm:grid-cols-6 h-auto">
          <TabsTrigger value="overview" className="flex items-center space-x-2 text-xs sm:text-sm px-2 sm:px-4 py-2">
            <BarChart3 className="h-3 w-3 sm:h-4 sm:w-4" />
            <span className="hidden sm:inline">Overview</span>
          </TabsTrigger>
          <TabsTrigger value="emissions" className="flex items-center space-x-2 text-xs sm:text-sm px-2 sm:px-4 py-2">
            <Leaf className="h-3 w-3 sm:h-4 sm:w-4" />
            <span className="hidden sm:inline">Carbon Emissions</span>
          </TabsTrigger>
          <TabsTrigger value="route-analysis" className="flex items-center space-x-2 text-xs sm:text-sm px-2 sm:px-4 py-2">
            <FileText className="h-3 w-3 sm:h-4 sm:w-4" />
            <span className="hidden sm:inline">Route Analysis</span>
          </TabsTrigger>
          <TabsTrigger value="energy" className="flex items-center space-x-2 text-xs sm:text-sm px-2 sm:px-4 py-2">
            <Battery className="h-3 w-3 sm:h-4 sm:w-4" />
            <span className="hidden sm:inline">Energy Analysis</span>
          </TabsTrigger>
          <TabsTrigger value="model-diagnostics" className="flex items-center space-x-2 text-xs sm:text-sm px-2 sm:px-4 py-2">
            <Lightbulb className="h-3 w-3 sm:h-4 sm:w-4" />
            <span className="hidden sm:inline">Predictive Insights</span>
          </TabsTrigger>
          <TabsTrigger value="optimization" className="flex items-center space-x-2 text-xs sm:text-sm px-2 sm:px-4 py-2">
            <Target className="h-3 w-3 sm:h-4 sm:w-4" />
            <span className="hidden sm:inline">Optimization</span>
          </TabsTrigger>
        </TabsList>

        {/* Overview Tab - Executive Dashboard */}
        <TabsContent value="overview" className="space-y-4 sm:space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:gap-6">
            {/* Key Performance Indicators */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Key Performance Indicators</CardTitle>
                <CardDescription>Aggregate metrics across all tested routes and algorithms</CardDescription>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <div className="text-center py-8 text-muted-foreground">Loading analytics...</div>
                ) : (
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="text-center p-4 bg-muted/30 rounded-lg border">
                      <p className="text-2xl font-bold text-primary">
                        {overviewData?.executive_summary?.total_routes?.toLocaleString() || '0'}
                      </p>
                      <p className="text-sm text-muted-foreground">Total Routes Analyzed</p>
                    </div>
                    <div className="text-center p-4 bg-muted/30 rounded-lg border">
                      <p className="text-2xl font-bold text-success">
                        {overviewData?.executive_summary?.energy_savings_percent?.toFixed(1) || '0'}%
                      </p>
                      <p className="text-sm text-muted-foreground">Avg Energy Savings</p>
                    </div>
                    <div className="text-center p-4 bg-muted/30 rounded-lg border">
                      <p className="text-2xl font-bold text-success">
                        {((overviewData?.executive_summary?.emissions_reduction_kg || 0) / 1000).toFixed(1)} tons
                      </p>
                      <p className="text-sm text-muted-foreground">Total CO₂ Saved</p>
                    </div>
                    <div className="text-center p-4 bg-muted/30 rounded-lg border">
                      <p className="text-2xl font-bold text-success">
                        {overviewData?.executive_summary?.fleet_avg_efficiency?.toFixed(2) || '0'} kWh/km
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
            <TopPredictiveDriversChart />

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
        <TabsContent value="emissions">
          <CarbonEmissionsPanel vehicleFilter={filters.vehicleType} />
        </TabsContent>

        {/* Route Analysis Tab */}
        <TabsContent value="route-analysis">
          <RouteAnalysisPanel vehicleFilter={filters.vehicleType} />
        </TabsContent>

        {/* Energy Analysis Tab */}
        <TabsContent value="energy">
          <EnergyConsumptionPanel vehicleFilter={filters.vehicleType} />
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