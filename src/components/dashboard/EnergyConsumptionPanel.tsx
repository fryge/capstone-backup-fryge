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

export function EnergyConsumptionPanel({ vehicleFilter = "all" }: { vehicleFilter?: string }) {
  const [analyticsData, setAnalyticsData] = useState<Record<string, unknown> | null>(null);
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
          value="35.2 kWh"
          change={vehicleFilter === "ev" ? "+8.3% vs ICE" : "-7.7% vs EV"}
          changeType={vehicleFilter === "ev" ? "negative" : "positive"}
          icon={Battery}
        />
        <MetricCard
          title="Peak Consumption"
          value="68.4 kWh"
          subtitle="Mountain routes"
          change={vehicleFilter === "ev" ? "+15.2% vs ICE" : "-13.2% vs EV"}
          changeType="negative"
          icon={Zap}
        />
        <MetricCard
          title="Efficiency Score"
          value="74.8%"
          change={vehicleFilter === "ev" ? "+5.1% vs ICE" : "-4.9% vs EV"}
          changeType={vehicleFilter === "ev" ? "positive" : "negative"}
          icon={TrendingUp}
        />
        <MetricCard
          title="High Consumption Routes"
          value="23%"
          subtitle="Above 50 kWh"
          change={vehicleFilter === "ev" ? "+3.2% vs ICE" : "-3.0% vs EV"}
          changeType="negative"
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
          <div className="p-4 bg-destructive/10 border border-destructive/20 rounded-lg">
            <h4 className="font-semibold text-sm text-destructive mb-2">
              🔥 High Impact Finding
            </h4>
            <p className="text-sm text-muted-foreground">
              Short hilly routes consume 18% more energy than long flat routes. 
              Terrain elevation has a greater impact than distance on energy consumption.
            </p>
          </div>
          <div className="p-4 bg-warning/10 border border-warning/20 rounded-lg">
            <h4 className="font-semibold text-sm text-warning mb-2">
              📊 Traffic Analysis
            </h4>
            <p className="text-sm text-muted-foreground">
              Rush hour traffic increases energy consumption by up to 45%. 
              Time-based routing could save significant energy.
            </p>
          </div>
          <div className="p-4 bg-primary/10 border border-primary/20 rounded-lg">
            <h4 className="font-semibold text-sm text-primary mb-2">
              💡 Optimization Recommendation
            </h4>
            <p className="text-sm text-muted-foreground">
              Priority should be given to optimizing mountain and hilly routes, 
              where energy savings of 25-35% are achievable through better routing.
            </p>
          </div>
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
            <ChartWithVehicleLegend data={energyBySegmentDistanceData} vehicleFilter={vehicleFilter} />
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
            <ChartWithVehicleLegend data={energyByElevationData} vehicleFilter={vehicleFilter} />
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
            <ChartWithVehicleLegend data={energyByRoadSurfaceData} vehicleFilter={vehicleFilter} />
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
              <LineChart data={energyBySlopeCategoryData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="category" />
                <YAxis label={{ value: 'Energy (kWh)', angle: -90, position: 'insideLeft' }} />
                <Tooltip 
                  formatter={(value, name) => [
                    name === 'energyUse' ? `${value} kWh` : value,
                    name === 'energyUse' ? 'Avg Energy' : 'Segments'
                  ]}
                />
                <Line 
                  type="monotone" 
                  dataKey="energyUse" 
                  stroke="hsl(var(--chart-1))" 
                  strokeWidth={3}
                  name="energyUse"
                />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}