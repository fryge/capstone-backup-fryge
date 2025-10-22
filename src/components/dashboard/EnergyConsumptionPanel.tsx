import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { MetricCard } from "./MetricCard";
import { ChartWithVehicleLegend } from "./ChartWithVehicleLegend";
import { Battery, Zap, TrendingUp, AlertTriangle, Info } from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  LineChart,
  Line,
  Legend,
} from "recharts";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

// Mock data aligned with PostgreSQL dataset structure


interface EnergyAnalyticsData {
  summary: {
    total_trips_ev: number;
    total_trips_ice: number;
    total_trips_all: number;
    average_energy_consumption_ev: number;
    average_energy_consumption_ice: number;
    average_energy_consumption_all: number;
    total_energy_consumption_ev: number;
    total_energy_consumption_ice: number;
    total_energy_consumption_all: number;
    peak_energy_consumption_ev: number;
    peak_energy_consumption_ice: number;
    peak_energy_consumption_all: number;
    energy_efficiency_improvement: number;
    high_consumption_routes_count_ev: number;
    high_consumption_routes_count_ice: number;
    high_consumption_routes_count_all: number;
    high_consumption_threshold: number;
  };
  insights: {
    high_impact_finding: string;
    traffic_analysis: string;
    optimization_recommendation: string;
  };
  energy_by_distance: Array<{ category: string; ev_energy: number; ice_energy: number }>;
  energy_by_elevation: Array<{ category: string; ev_energy: number; ice_energy: number }>;
  energy_by_road_type: Array<{ road_type: string; ev_energy: number; ice_energy: number }>;
  energy_by_slope: Array<{ slope_category: string; ev_energy_per_km: number; ice_energy_per_km: number }>;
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
          value={algorithmFilter === 'ev' ? analyticsData?.summary?.average_energy_consumption_ev?.toFixed(1) + " kWh" : algorithmFilter === 'ice' ? analyticsData?.summary?.average_energy_consumption_ice?.toFixed(1) + " kWh" : analyticsData?.summary?.average_energy_consumption_all?.toFixed(1) + " kWh" || "N/A"}
          change={
            algorithmFilter === 'ev'
              ? (analyticsData?.summary && analyticsData.summary.average_energy_consumption_ev !== 0
                ? `${(((analyticsData.summary.average_energy_consumption_ice - analyticsData.summary.average_energy_consumption_ev) / analyticsData.summary.average_energy_consumption_ev) * 100).toFixed(1)}% vs ICE`
                : "")
              : algorithmFilter === 'ice'
                ? (analyticsData?.summary && analyticsData.summary.average_energy_consumption_ice !== 0
                  ? `${(((analyticsData.summary.average_energy_consumption_ev - analyticsData.summary.average_energy_consumption_ice) / analyticsData.summary.average_energy_consumption_ice) * 100).toFixed(1)}% vs EV`
                  : "")
                : ""
          }
          changeType={algorithmFilter === 'ev' ? (analyticsData?.summary && analyticsData.summary.average_energy_consumption_ice > analyticsData.summary.average_energy_consumption_ev ? "positive" : "negative") : algorithmFilter === 'ice' ? (analyticsData?.summary && analyticsData.summary.average_energy_consumption_ev > analyticsData.summary.average_energy_consumption_ice ? "positive" : "negative") : "neutral"}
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
          value={algorithmFilter === 'ev' ? analyticsData?.summary?.peak_energy_consumption_ev?.toFixed(1) + " kWh" : algorithmFilter === 'ice' ? analyticsData?.summary?.peak_energy_consumption_ice?.toFixed(1) + " kWh" : analyticsData?.summary?.peak_energy_consumption_all?.toFixed(1) + " kWh" || "N/A"}
          change={
            algorithmFilter === 'ev'
              ? (analyticsData?.summary && analyticsData.summary.peak_energy_consumption_ev !== 0
                ? `${(((analyticsData.summary.peak_energy_consumption_ice - analyticsData.summary.peak_energy_consumption_ev) / analyticsData.summary.peak_energy_consumption_ev) * 100).toFixed(1)}% vs ICE`
                : "")
              : algorithmFilter === 'ice'
                ? (analyticsData?.summary && analyticsData.summary.peak_energy_consumption_ice !== 0
                  ? `${(((analyticsData.summary.peak_energy_consumption_ev - analyticsData.summary.peak_energy_consumption_ice) / analyticsData.summary.peak_energy_consumption_ice) * 100).toFixed(1)}% vs EV`
                  : "")
                : ""
          }
          changeType={algorithmFilter === 'ev' ? (analyticsData?.summary && analyticsData.summary.peak_energy_consumption_ice > analyticsData.summary.peak_energy_consumption_ev ? "positive" : "negative") : algorithmFilter === 'ice' ? (analyticsData?.summary && analyticsData.summary.peak_energy_consumption_ev > analyticsData.summary.peak_energy_consumption_ice ? "positive" : "negative") : "neutral"}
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
          title="High Consumption Segments"
          value={algorithmFilter === 'ev' ? analyticsData?.summary?.high_consumption_routes_count_ev?.toLocaleString() : algorithmFilter === 'ice' ? analyticsData?.summary?.high_consumption_routes_count_ice?.toLocaleString() : analyticsData?.summary?.high_consumption_routes_count_all?.toLocaleString() || "N/A"}
          change={
            algorithmFilter === 'ev'
              ? (analyticsData?.summary && analyticsData.summary.high_consumption_routes_count_ev !== 0
                ? `${(((analyticsData.summary.high_consumption_routes_count_ice - analyticsData.summary.high_consumption_routes_count_ev) / analyticsData.summary.high_consumption_routes_count_ev) * 100).toFixed(1)}% vs ICE`
                : "")
              : algorithmFilter === 'ice'
                ? (analyticsData?.summary && analyticsData.summary.high_consumption_routes_count_ice !== 0
                  ? `${(((analyticsData.summary.high_consumption_routes_count_ev - analyticsData.summary.high_consumption_routes_count_ice) / analyticsData.summary.high_consumption_routes_count_ice) * 100).toFixed(1)}% vs EV`
                  : "")
                : ""
          }
          changeType={algorithmFilter === 'ev' ? (analyticsData?.summary && analyticsData.summary.high_consumption_routes_count_ice > analyticsData.summary.high_consumption_routes_count_ev ? "positive" : "negative") : algorithmFilter === 'ice' ? (analyticsData?.summary && analyticsData.summary.high_consumption_routes_count_ev > analyticsData.summary.high_consumption_routes_count_ice ? "positive" : "negative") : "neutral"}
          icon={AlertTriangle}
          tooltip={`Number of trip segments where energy consumption exceeded the threshold of ${analyticsData?.summary?.high_consumption_threshold?.toFixed(1) || "N/A"} kWh.`}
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
          {analyticsData?.insights && Object.entries(analyticsData.insights).map(([key, value]) => {
            let bgColorClass = "bg-blue-100/20 border border-blue-200/30"; // Default blue
            let textColorClass = "text-blue-700";
            let emoji = "💡";

            if (key === "slope_efficiency_advantage") {
              bgColorClass = "bg-emerald-100/20 border border-emerald-200/40"; // Green for positive
              textColorClass = "text-emerald-700";
              emoji = "✅";
            } else if (key === "elevation_impact_hotspot") {
              if (value === "EVs demonstrate consistent energy performance across various elevation profiles, often outperforming ICE vehicles, indicating strong adaptability.") {
                bgColorClass = "bg-sky-100/50 border border-sky-200/30"; // Neutral light blue
                textColorClass = "text-sky-700";
                emoji = "💡";
              } else {
                bgColorClass = "bg-orange-100/20 border border-orange-200/40"; // Orange for hotspot/challenge
                textColorClass = "text-orange-700";
                emoji = "⚠️";
              }
            } else if (key === "high_consumption_segment_driver") {
              bgColorClass = "bg-indigo-100/20 border border-indigo-200/40"; // Indigo for driver/action
              textColorClass = "text-indigo-700";
              emoji = "🚗";
            }

            return (
              <div key={key} className={`p-4 rounded-lg ${bgColorClass}`}>
                <h4 className={`font-semibold text-sm mb-2 ${textColorClass}`}>
                  {emoji} {key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                </h4>
                <p className="text-sm text-muted-foreground">
                  {value}
                </p>
              </div>
            );
          })}
        </CardContent>
      </Card>

      {/* Energy Analysis Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Energy by Segment Distance */}
        <Card>
          <CardHeader>
            <div className="flex items-center space-x-2">
              <CardTitle>Energy Use by Segment Distance</CardTitle>
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Info className="h-4 w-4 text-muted-foreground cursor-help" />
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>This graph displays the average energy consumption of Electric Vehicles (EVs) and <br /> Internal Combustion Engine (ICE) vehicles across different segment distance categories. <br /> It helps to visualize how energy usage varies with trip length for each vehicle type.</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>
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
            <div className="flex items-center space-x-2">
              <CardTitle>Energy Use by Elevation Profile</CardTitle>
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Info className="h-4 w-4 text-muted-foreground cursor-help" />
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>This graph illustrates the average energy consumption of Electric Vehicles (EVs) and <br /> Internal Combustion Engine (ICE) vehicles across different elevation gain categories. <br />It helps to visualize how energy usage varies with changes in elevation for each vehicle type.</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>
            <CardDescription>
              Impact of elevation gain on energy consumption from segment data
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ChartWithVehicleLegend
              data={analyticsData?.energy_by_elevation?.map((item: { category: string; ev_energy: number; ice_energy: number }) => ({
                category: item.category,
                ev: item.ev_energy,
                ice: item.ice_energy,
              })) || []}
              algorithmFilter={algorithmFilter}
            />
          </CardContent>
        </Card>

        {/* Energy by Slope Category */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <div className="flex items-center space-x-2">
              <CardTitle>Energy Use by Slope Category</CardTitle>
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Info className="h-4 w-4 text-muted-foreground cursor-help" />
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>This graph illustrates the average energy consumption per kilometer of Electric Vehicles (EVs) and <br /> Internal Combustion Engine (ICE) vehicles across different slope categories. <br />It helps to visualize how energy usage per kilometer varies with changes in slope for each vehicle type.</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>
            <CardDescription>
              Energy consumption per kilometer across steepness categories from segment analysis
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={analyticsData?.energy_by_slope?.map((item: { slope_category: string; ev_energy_per_km: number; ice_energy_per_km: number }) => ({
                category: item.slope_category,
                ev_energy_per_km: item.ev_energy_per_km,
                ice_energy_per_km: item.ice_energy_per_km,
              })) || []}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="category" />
                <YAxis />
                <RechartsTooltip formatter={(value: number, name) => [`${value.toFixed(3)} kWh/km`, name === 'ev_energy_per_km' ? 'Electric Vehicle' : 'ICE Vehicle']}/>
                <Legend formatter={(value) => value === 'ev_energy_per_km' ? 'Electric Vehicle' : 'ICE Vehicle'}/>
                <Line type="monotone" dataKey="ev_energy_per_km" stroke="hsl(var(--chart-2))" name="ev_energy_per_km" strokeWidth={2} />
                <Line type="monotone" dataKey="ice_energy_per_km" stroke="hsl(var(--chart-1))" name="ice_energy_per_km" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}