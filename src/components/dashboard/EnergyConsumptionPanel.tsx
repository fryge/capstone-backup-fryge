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
const energyBySegmentDistanceData = [
  { category: "0-2km", ev: 8.4, ice: 11.2, avgSegments: 45 },
  { category: "2-5km", ev: 15.8, ice: 21.3, avgSegments: 38 },
  { category: "5-10km", ev: 28.2, ice: 36.7, avgSegments: 25 },
  { category: "10km+", ev: 52.1, ice: 68.9, avgSegments: 12 },
];

const energyByElevationData = [
  { category: "Flat (0-50m gain)", ev: 18.5, ice: 24.8 },
  { category: "Low Rise (50-150m)", ev: 26.3, ice: 34.1 },
  { category: "Moderate (150-300m)", ev: 38.7, ice: 49.2 },
  { category: "High Climb (300m+)", ev: 55.4, ice: 72.8 },
];

const energyByRoadSurfaceData = [
  { category: "Highway/Paved", ev: 19.8, ice: 26.4 },
  { category: "Urban/Asphalt", ev: 28.9, ice: 38.2 },
  { category: "Rural/Mixed", ev: 32.4, ice: 42.7 },
  { category: "Mountain/Rough", ev: 45.2, ice: 59.8 },
];

const energyBySlopeCategoryData = [
  { category: "Level (0-2%)", energyUse: 22.3, segmentCount: 156 },
  { category: "Gentle (2-5%)", energyUse: 31.5, segmentCount: 89 },
  { category: "Moderate (5-10%)", energyUse: 42.8, segmentCount: 52 },
  { category: "Steep (10%+)", energyUse: 61.4, segmentCount: 28 },
];

interface EnergyAnalyticsData {
  summary: {
    avg_energy_ev: number;
    avg_energy_ice: number;
    total_energy_ev: number;
    total_energy_ice: number;
    energy_efficiency_improvement: number;
    high_consumption_routes_percentage: number;
    high_consumption_routes_percentage_ice: number;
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
          value={analyticsData?.summary?.avg_energy_ev?.toFixed(1) + " kWh" || "N/A"}
          change={analyticsData?.summary ? `${(((analyticsData.summary.avg_energy_ice - analyticsData.summary.avg_energy_ev) / analyticsData.summary.avg_energy_ev) * 100).toFixed(1)}% vs EV` : "N/A"}
          changeType={analyticsData?.summary && analyticsData.summary.avg_energy_ice > analyticsData.summary.avg_energy_ev ? "positive" : "negative"}
          icon={Battery}
        />
        <MetricCard
          title="Peak Consumption"
          value={analyticsData?.summary?.total_energy_ev?.toFixed(1) + " kWh" || "N/A"}
          subtitle="Mountain routes"
          change={analyticsData?.summary ? `${(((analyticsData.summary.total_energy_ice - analyticsData.summary.total_energy_ev) / analyticsData.summary.total_energy_ev) * 100).toFixed(1)}% vs EV` : "N/A"}
          changeType={analyticsData?.summary && analyticsData.summary.total_energy_ice > analyticsData.summary.total_energy_ev ? "positive" : "negative"}
          icon={Zap}
        />
        <MetricCard
          title="Efficiency Score"
          value={analyticsData?.summary?.energy_efficiency_improvement?.toFixed(1) + "%" || "N/A"}
          change={analyticsData?.summary ? `${analyticsData.summary.energy_efficiency_improvement > 0 ? "+" : ""}${analyticsData.summary.energy_efficiency_improvement.toFixed(1)}% vs EV` : "N/A"}
          changeType={analyticsData?.summary && analyticsData.summary.energy_efficiency_improvement > 0 ? "positive" : "negative"}
          icon={TrendingUp}
        />
        <MetricCard
          title="High Consumption Routes"
          value={analyticsData?.summary?.high_consumption_routes_percentage?.toFixed(0) + "%" || "N/A"}
          subtitle="Above 50 kWh"
          change={analyticsData?.summary ? `${(((analyticsData.summary.high_consumption_routes_percentage - analyticsData.summary.high_consumption_routes_percentage_ice) / analyticsData.summary.high_consumption_routes_percentage_ice) * 100).toFixed(1)}% vs EV` : "N/A"}
          changeType={analyticsData?.summary && analyticsData.summary.high_consumption_routes_percentage < analyticsData.summary.high_consumption_routes_percentage_ice ? "positive" : "negative"}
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
              <LineChart data={analyticsData?.energy_by_slope?.map((item: { slope_category: string; ev_energy: number; ice_energy: number }) => ({
                category: item.slope_category,
                ev_energy: item.ev_energy,
                ice_energy: item.ice_energy,
              })) || []}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="category" />
                <YAxis />
                <Tooltip formatter={(value, name) => [`${value} kWh`, name === 'ev_energy' ? 'Electric Vehicle' : 'ICE Vehicle']}/>
                <Legend formatter={(value) => value === 'ev_energy' ? 'Electric Vehicle' : 'ICE Vehicle'}/>
                <Line type="monotone" dataKey="ev_energy" stroke="hsl(var(--chart-2))" name="ev_energy" />
                <Line type="monotone" dataKey="ice_energy" stroke="hsl(var(--chart-1))" name="ice_energy" />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}