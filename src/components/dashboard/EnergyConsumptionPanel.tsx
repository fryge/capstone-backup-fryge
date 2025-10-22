import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { MetricCard } from "./MetricCard";
import { ChartWithVehicleLegend } from "./ChartWithVehicleLegend";
import { Battery, Zap, TrendingUp, AlertTriangle } from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  LineChart,
  Line,
  Legend,
} from "recharts";

// Mock data aligned with PostgreSQL dataset structure


interface EnergyAnalyticsData {
  summary: {
    avg_energy_ev: number;
    avg_energy_ice: number;
    avg_energy_all: number;
    peak_energy_ev: number;
    peak_energy_ice: number;
    peak_energy_all: number;
    energy_efficiency_improvement: number;
    high_consumption_routes_percentage: number;
    high_consumption_routes_percentage_ice: number;
    high_consumption_routes_percentage_ev: number;
    high_consumption_routes_percentage_all: number;
  };
  insights: {
    high_impact_finding: string;
    traffic_analysis: string;
    optimization_recommendation: string;
  };
  energy_by_distance: Array<{ category: string; ev_energy: number; ice_energy: number }>;
  energy_by_elevation: Array<{ elevation_category: string; ev_energy: number; ice_energy: number }>;
  energy_by_road_type: Array<{ road_type: string; ev_energy: number; ice_energy: number }>;
  energy_by_slope: Array<{ slope_category: string; ev_energy: number; ice_energy: number }>;
}

export function EnergyConsumptionPanel({ algorithmFilter = "ev" }: { algorithmFilter?: string }) {
  const [analyticsData, setAnalyticsData] = useState<EnergyAnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);

  // Fetch energy analysis analytics data
  useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await fetch('/analytics/energy_analysis_analytics.json');
        if (!response.ok) throw new Error('Failed to load analytics');
        const data = await response.json();
        setAnalyticsData(data);
      } catch (error) {
        console.error('Error loading energy analysis analytics:', error);
      } finally {
        setLoading(false);
      }
    };
    
    fetchData();
  }, []);
  return (
    <div className="space-y-6">
      {/* Summary Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          title="Avg Energy Use"
          value={algorithmFilter === 'ev' ? analyticsData?.summary?.avg_energy_ev?.toFixed(1) + " kWh" : algorithmFilter === 'ice' ? analyticsData?.summary?.avg_energy_ice?.toFixed(1) + " kWh" : analyticsData?.summary?.avg_energy_all?.toFixed(1) + " kWh" || "N/A"}
          change={
            algorithmFilter === 'ev'
              ? (analyticsData?.summary && analyticsData.summary.avg_energy_ev !== 0
                ? `${(((analyticsData.summary.avg_energy_ice - analyticsData.summary.avg_energy_ev) / analyticsData.summary.avg_energy_ev) * 100).toFixed(1)}% vs ICE`
                : "")
              : algorithmFilter === 'ice'
                ? (analyticsData?.summary && analyticsData.summary.avg_energy_ice !== 0
                  ? `${(((analyticsData.summary.avg_energy_ev - analyticsData.summary.avg_energy_ice) / analyticsData.summary.avg_energy_ice) * 100).toFixed(1)}% vs EV`
                  : "")
                : ""
          }
          changeType={algorithmFilter === 'ev' ? (analyticsData?.summary && analyticsData.summary.avg_energy_ice > analyticsData.summary.avg_energy_ev ? "positive" : "negative") : algorithmFilter === 'ice' ? (analyticsData?.summary && analyticsData.summary.avg_energy_ev > analyticsData.summary.avg_energy_ice ? "positive" : "negative") : "neutral"}
          icon={Battery}
          tooltip={
            algorithmFilter === 'ev'
              ? "Average energy consumed per trip segment for Electric Vehicles."
              : algorithmFilter === 'ice'
                ? "Average energy consumed per trip segment for Internal Combustion Engine vehicles."
                : "Average energy consumed per trip segment across all vehicle types."
          }
        />
        <MetricCard
          title="Peak Consumption"
          value={algorithmFilter === 'ev' ? analyticsData?.summary?.peak_energy_ev?.toFixed(1) + " kWh" : algorithmFilter === 'ice' ? analyticsData?.summary?.peak_energy_ice?.toFixed(1) + " kWh" : analyticsData?.summary?.peak_energy_all?.toFixed(1) + " kWh" || "N/A"}
          change={
            algorithmFilter === 'ev'
              ? (analyticsData?.summary && analyticsData.summary.peak_energy_ev !== 0
                ? `${(((analyticsData.summary.peak_energy_ice - analyticsData.summary.peak_energy_ev) / analyticsData.summary.peak_energy_ev) * 100).toFixed(1)}% vs ICE`
                : "")
              : algorithmFilter === 'ice'
                ? (analyticsData?.summary && analyticsData.summary.peak_energy_ice !== 0
                  ? `${(((analyticsData.summary.peak_energy_ev - analyticsData.summary.peak_energy_ice) / analyticsData.summary.peak_energy_ice) * 100).toFixed(1)}% vs EV`
                  : "")
                : ""
          }
          changeType={algorithmFilter === 'ev' ? (analyticsData?.summary && analyticsData.summary.peak_energy_ice > analyticsData.summary.peak_energy_ev ? "positive" : "negative") : algorithmFilter === 'ice' ? (analyticsData?.summary && analyticsData.summary.peak_energy_ev > analyticsData.summary.peak_energy_ice ? "positive" : "negative") : "neutral"}
          icon={Zap}
          tooltip={
            algorithmFilter === 'ev'
              ? "Maximum energy consumed in a single trip segment for Electric Vehicles."
              : algorithmFilter === 'ice'
                ? "Maximum energy consumed in a single trip segment for Internal Combustion Engine vehicles."
                : "Maximum energy consumed in a single trip segment across all vehicle types."
          }
        />
        <MetricCard
          title="Efficiency Score"
          value={analyticsData?.summary?.energy_efficiency_improvement?.toFixed(1) + "%" || "N/A"}
          icon={TrendingUp}
          tooltip="Represents the percentage improvement in energy efficiency of Electric Vehicles compared to Internal Combustion Engine vehicles. A positive score indicates EVs consume less energy per kilometer."
          valueChangeType={analyticsData?.summary && analyticsData.summary.energy_efficiency_improvement > 0 ? "positive" : analyticsData?.summary && analyticsData.summary.energy_efficiency_improvement < 0 ? "negative" : "neutral"}
        />
        <MetricCard
          title="High Consumption Routes"
          value={algorithmFilter === 'ev' ? analyticsData?.summary?.high_consumption_routes_percentage_ev?.toFixed(2) + "%" : algorithmFilter === 'ice' ? analyticsData?.summary?.high_consumption_routes_percentage_ice?.toFixed(2) + "%" : analyticsData?.summary?.high_consumption_routes_percentage_all?.toFixed(2) + "%" || "N/A"}
          change={
            algorithmFilter === 'ev'
              ? (analyticsData?.summary && analyticsData.summary.high_consumption_routes_percentage_ev !== 0
                ? `${(((analyticsData.summary.high_consumption_routes_percentage_ice - analyticsData.summary.high_consumption_routes_percentage_ev) / analyticsData.summary.high_consumption_routes_percentage_ev) * 100).toFixed(1)}% vs ICE`
                : "")
              : algorithmFilter === 'ice'
                ? (analyticsData?.summary && analyticsData.summary.high_consumption_routes_percentage_ice !== 0
                  ? `${(((analyticsData.summary.high_consumption_routes_percentage_ev - analyticsData.summary.high_consumption_routes_percentage_ice) / analyticsData.summary.high_consumption_routes_percentage_ice) * 100).toFixed(1)}% vs EV`
                  : "")
                : ""
          }
          changeType={algorithmFilter === 'ev' ? (analyticsData?.summary && analyticsData.summary.high_consumption_routes_percentage_ice > analyticsData.summary.high_consumption_routes_percentage_ev ? "positive" : "negative") : algorithmFilter === 'ice' ? (analyticsData?.summary && analyticsData.summary.high_consumption_routes_percentage_ev > analyticsData.summary.high_consumption_routes_percentage_ice ? "positive" : "negative") : "neutral"}
          icon={AlertTriangle}
        />
      </div>

      {/* Energy Consumption Insights */}
      <Card>
        <CardHeader>
          <CardTitle>Energy Consumption Insights</CardTitle>
          <CardDescription>
            Key findings from energy analysis
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {analyticsData?.insights?.high_impact_finding && (
            <div className="p-4 bg-destructive/10 border border-destructive/20 rounded-lg">
              <h4 className="font-semibold text-sm text-destructive mb-2">
                🔥 High Impact Finding
              </h4>
              <p className="text-sm text-muted-foreground">
                {analyticsData.insights.high_impact_finding}
              </p>
            </div>
          )}
          {analyticsData?.insights?.traffic_analysis && (
            <div className="p-4 bg-warning/10 border border-warning/20 rounded-lg">
              <h4 className="font-semibold text-sm text-warning mb-2">
                📊 Traffic Analysis
              </h4>
              <p className="text-sm text-muted-foreground">
                {analyticsData.insights.traffic_analysis}
              </p>
            </div>
          )}
          {analyticsData?.insights?.optimization_recommendation && (
            <div className="p-4 bg-primary/10 border border-primary/20 rounded-lg">
              <h4 className="font-semibold text-sm text-primary mb-2">
                💡 Optimization Recommendation
              </h4>
              <p className="text-sm text-muted-foreground">
                {analyticsData.insights.optimization_recommendation}
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Energy Analysis Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Energy by Segment Distance */}
        <Card>
          <CardHeader>
            <CardTitle>Energy Use by Segment Distance</CardTitle>
            <CardDescription>
              Dataset-based energy consumption across segment distance categories
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ChartWithVehicleLegend
              data={analyticsData?.energy_by_distance?.map((item: { category: string; ev_energy: number; ice_energy: number }) => ({
                category: item.category,
                ev: item.ev_energy,
                ice: item.ice_energy,
              })) || []}
              algorithmFilter={algorithmFilter}
            />
          </CardContent>
        </Card>

        {/* Energy by Elevation Profile */}
        <Card>
          <CardHeader>
            <CardTitle>Energy Use by Elevation Profile</CardTitle>
            <CardDescription>
              Impact of elevation gain on energy consumption from segment data
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ChartWithVehicleLegend
              data={analyticsData?.energy_by_elevation?.map((item: { elevation_category: string; ev_energy: number; ice_energy: number }) => ({
                category: item.elevation_category,
                ev: item.ev_energy,
                ice: item.ice_energy,
              })) || []}
              algorithmFilter={algorithmFilter}
            />
          </CardContent>
        </Card>

        {/* Energy by Road & Surface Type */}
        <Card>
          <CardHeader>
            <CardTitle>Energy Use by Road & Surface Type</CardTitle>
            <CardDescription>
              Combined analysis of road type and surface conditions
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ChartWithVehicleLegend
              data={analyticsData?.energy_by_road_type?.map((item: { road_type: string; ev_energy: number; ice_energy: number }) => ({
                category: item.road_type,
                ev: item.ev_energy,
                ice: item.ice_energy,
              })) || []}
              algorithmFilter={algorithmFilter}
            />
          </CardContent>
        </Card>

        {/* Energy by Slope Category */}
        <Card>
          <CardHeader>
            <CardTitle>Energy Use by Slope Category</CardTitle>
            <CardDescription>
              Energy consumption across steepness categories from segment analysis
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={analyticsData?.energy_by_slope?.map((item: { slope_category: string; ev_energy: number; ice_energy: number }) => ({
                category: item.slope_category,
                ev_energy: item.ev_energy,
                ice_energy: item.ice_energy,
              })) || []}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="category" />
                <YAxis />
                <Tooltip formatter={(value, name) => [`${value} kWh`, name === 'ev_energy' ? 'Electric Vehicle' : 'ICE Vehicle']}/>
                <Legend formatter={(value) => value === 'ev_energy' ? 'Electric Vehicle' : 'ICE Vehicle'}/>
                <Bar dataKey="ev_energy" fill="hsl(var(--chart-2))" name="ev_energy" />
                <Bar dataKey="ice_energy" fill="hsl(var(--chart-1))" name="ice_energy" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}