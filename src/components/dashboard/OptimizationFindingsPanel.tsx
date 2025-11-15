import { useState, useEffect } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AlgorithmRecommendationCard } from "./AlgorithmRecommendationCard";
import { RoutingFactorPrescriptionPanel } from "./RoutingFactorPrescriptionPanel";
import { AlertTriangle } from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";

// Bar chart data comparing best routes from each algorithm
const barChartData = [
  { criterion: "CO₂", evBest: 0.950, iceBest: 0.933 },
  { criterion: "Time", evBest: 0.953, iceBest: 0.931},
  { criterion: "Energy", evBest: 0.951, iceBest: 0.934 },
];

export function OptimizationFindingsPanel() {
  const mcdaScoreEV = 0.95;
  const mcdaScoreICE = 0.93;

  const evDuration = 15.85475789;
  const iceDuration = 17.00227096;

  const [co2Data, setCo2Data] = useState<{ ev?: number; ice?: number }>({});
  const [energyData, setEnergyData] = useState<{ ev?: number; ice?: number }>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        // CO₂ Emissions
        const co2Res = await fetch("/analytics/overview_analytics.json");
        const co2Json = await co2Res.json();
        const avgEvCo2 = co2Json.executive_summary?.avg_emissions_ev?? 0;
        const avgIceCo2 = co2Json.executive_summary?.avg_emissions_ice;

        // Energy Data
        const energyRes = await fetch("/analytics/energy_analysis_analytics.json");
        const energyJson = await energyRes.json();
        const avgEvEnergy = energyJson.summary?.avg_energy_ev ?? 0;
        const avgIceEnergy = energyJson.summary?.avg_energy_ice ?? 0;

        setCo2Data({ ev: avgEvCo2, ice: avgIceCo2 });
        setEnergyData({ ev: avgEvEnergy, ice: avgIceEnergy });
      } catch (error) {
        console.error("Error loading analytics data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchAnalytics();
  }, []);

  if (loading)
    return <p className="text-sm text-muted-foreground">Loading analytics...</p>;

  const evBest = {
    mcdaScore: 0.95,
    co2: 0.51,
    time: 9.51,
    energyKwh: 1.57
  };

  const iceBest = {
    mcdaScore: 0.93,
    co2: 0.88,
    time: 11.38,
    energyKwh: 2.23,
  };

  const evWins =
    (evBest.mcdaScore > iceBest.mcdaScore ? 1 : 0) +
    (evBest.co2 < iceBest.co2 ? 1 : 0) +
    (evBest.time < iceBest.time ? 1 : 0) +
    (evBest.energyKwh < iceBest.energyKwh ? 1 : 0);

  return (
    <div className="space-y-6">
      <AlgorithmRecommendationCard />
      <RoutingFactorPrescriptionPanel />

      {/* Algorithm Performance Comparison */}
      <Card>
        <CardHeader>
          <CardTitle>Algorithm Performance Comparison</CardTitle>
          <CardDescription>
            Head-to-head comparison of best routes from each algorithm
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-3 px-4 font-semibold">Metric</th>
                  <th className="text-center py-3 px-4 font-semibold">EV-Based</th>
                  <th className="text-center py-3 px-4 font-semibold">ICE-Based</th>
                  <th className="text-center py-3 px-4 font-semibold">Winner</th>
                </tr>
              </thead>
              <tbody>
                {/* MCDA */}
                <tr className="border-b hover:bg-muted/50">
                  <td className="py-3 px-4">
                    <div>
                      <p className="font-medium">MCDA Score</p>
                      <p className="text-xs text-muted-foreground">Higher is better</p>
                    </div>
                  </td>
                  <td
                    className={`text-center py-3 px-4 ${
                      evBest.mcdaScore > iceBest.mcdaScore ? "text-green-600 font-semibold" : ""
                    }`}
                  >
                    {evBest.mcdaScore.toFixed(2)}
                  </td>
                  <td
                    className={`text-center py-3 px-4 ${
                      iceBest.mcdaScore > evBest.mcdaScore ? "text-green-600 font-semibold" : ""
                    }`}
                  >
                    {iceBest.mcdaScore.toFixed(2)}
                  </td>
                  <td className="text-center py-3 px-4">
                    <Badge className="bg-green-600 text-white">
                      {evBest.mcdaScore > iceBest.mcdaScore ? "EV" : "ICE"}
                    </Badge>
                  </td>
                </tr>

                {/* CO₂ */}
                <tr className="border-b hover:bg-muted/50">
                  <td className="py-3 px-4">
                    <div>
                      <p className="font-medium">CO₂ Emissions (kg)</p>
                      <p className="text-xs text-muted-foreground">Lower is better</p>
                    </div>
                  </td>
                  <td
                    className={`text-center py-3 px-4 ${
                      evBest.co2 < iceBest.co2 ? "text-green-600 font-semibold" : ""
                    }`}
                  >
                    {evBest.co2.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </td>
                  <td
                    className={`text-center py-3 px-4 ${
                      iceBest.co2 < evBest.co2 ? "text-green-600 font-semibold" : ""
                    }`}
                  >
                    {iceBest.co2.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </td>
                  <td className="text-center py-3 px-4">
                    <Badge className="bg-green-600 text-white">
                      {evBest.co2 < iceBest.co2 ? "EV" : "ICE"}
                    </Badge>
                  </td>
                </tr>

                {/* Time */}
                <tr className="border-b hover:bg-muted/50">
                  <td className="py-3 px-4">
                    <div>
                      <p className="font-medium">Time (min)</p>
                      <p className="text-xs text-muted-foreground">Lower is better</p>
                    </div>
                  </td>
                  <td
                    className={`text-center py-3 px-4 ${
                      evBest.time < iceBest.time ? "text-green-600 font-semibold" : ""
                    }`}
                  >
                    {evBest.time.toFixed(2)}
                  </td>
                  <td
                    className={`text-center py-3 px-4 ${
                      iceBest.time < evBest.time ? "text-green-600 font-semibold" : ""
                    }`}
                  >
                    {iceBest.time.toFixed(2)}
                  </td>
                  <td className="text-center py-3 px-4">
                    <Badge
                      className={`${
                        evBest.time < iceBest.time
                          ? "bg-green-600 text-white"
                          : "bg-blue-600 text-white"
                      }`}
                    >
                      {evBest.time < iceBest.time ? "EV" : "ICE"}
                    </Badge>
                  </td>
                </tr>

                {/* Energy */}
                <tr className="border-b hover:bg-muted/50">
                  <td className="py-3 px-4">
                    <div>
                      <p className="font-medium">Predicted Energy (kWh)</p>
                      <p className="text-xs text-muted-foreground">Lower is better</p>
                    </div>
                  </td>
                  <td
                    className={`text-center py-3 px-4 ${
                      evBest.energyKwh < iceBest.energyKwh ? "text-green-600 font-semibold" : ""
                    }`}
                  >
                    {evBest.energyKwh.toFixed(2)}
                  </td>
                  <td
                    className={`text-center py-3 px-4 ${
                      iceBest.energyKwh < evBest.energyKwh ? "text-green-600 font-semibold" : ""
                    }`}
                  >
                    {iceBest.energyKwh.toFixed(2)}
                  </td>
                  <td className="text-center py-3 px-4">
                    <Badge className="bg-green-600 text-white">
                      {evBest.energyKwh < iceBest.energyKwh ? "EV" : "ICE"}
                    </Badge>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Summary Legend */}
          <div className="mt-4 p-3 bg-green-100 border border-green-300 rounded-lg">
            <p className="text-sm font-medium text-green-700">
              ✅ EV-Based Algorithm wins {evWins} out of 4 metrics
            </p>

          </div>
        </CardContent>
      </Card>

      {/* Bar Chart */}
      <Card>
        <CardHeader>
          <CardTitle>Trade-Off Analysis: Best Routes Comparison</CardTitle>
          <CardDescription>
            Performance comparison of best EV-Based route vs best ICE-Based route based on their normalized values
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <ResponsiveContainer width="100%" height={400}>
            <BarChart
              data={barChartData}
              margin={{
                top: 20,
                right: 30,
                left: 20,
                bottom: 5,
              }}
            >
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="criterion" />
              <YAxis domain={[0.92, 1]} />
              <Tooltip />
              <Legend />
              <Bar 
                name="EV-Based" 
                dataKey="evBest" 
                fill="hsl(var(--chart-2))" 
                radius={[4, 4, 0, 0]}
              />
              <Bar 
                name="ICE-Based" 
                dataKey="iceBest" 
                fill="hsl(var(--chart-1))" 
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
          
          <div className="text-xs text-muted-foreground text-center">
            <p>Higher values indicate better performance across all criteria</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}