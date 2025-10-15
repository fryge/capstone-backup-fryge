import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AlgorithmRecommendationCard } from "./AlgorithmRecommendationCard";
import { RoutingFactorPrescriptionPanel } from "./RoutingFactorPrescriptionPanel";
import { RouteRankingPanel } from "./RouteRankingPanel";
import { AlertTriangle } from "lucide-react";
import {
  ResponsiveContainer,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  Legend,
  Tooltip,
} from "recharts";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

// Radar chart data comparing best routes from each algorithm
const radarData = [
  { criterion: "CO₂", evBest: 95, iceBest: 65 },
  { criterion: "Time", evBest: 80, iceBest: 85 },
  { criterion: "Risk", evBest: 90, iceBest: 85 },
  { criterion: "Energy", evBest: 85, iceBest: 70 },
];

export function OptimizationFindingsPanel() {
  const [analyticsData, setAnalyticsData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // Fetch optimization findings analytics data
  useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await fetch('/analytics/optimization_findings_analytics.json');
        if (!response.ok) throw new Error('Failed to load analytics');
        const data = await response.json();
        setAnalyticsData(data);
      } catch (error) {
        console.error('Error loading optimization findings analytics:', error);
      } finally {
        setLoading(false);
      }
    };
    
    fetchData();
  }, []);
  const evBest = { mcdaScore: 0.92, co2: 12.5, time: 28, risk: "Low", energyKwh: 20.7 };
  const iceBest = { mcdaScore: 0.78, co2: 18.5, time: 26, risk: "Low", energyKwh: 27.2 };

  return (
    <div className="space-y-6">
      {/* Algorithm Recommendation */}
      <AlgorithmRecommendationCard />

      {/* Routing Factor Prescription */}
      <RoutingFactorPrescriptionPanel />

      {/* Algorithm Metrics Comparison Table */}
      <Card>
        <CardHeader>
          <CardTitle>Algorithm Performance Comparison</CardTitle>
          <CardDescription>
            Head-to-head comparison of best routes from each algorithm
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-3 px-4 font-semibold text-sm">Metric</th>
                  <th className="text-center py-3 px-4 font-semibold text-sm">EV-Based</th>
                  <th className="text-center py-3 px-4 font-semibold text-sm">ICE-Based</th>
                  <th className="text-center py-3 px-4 font-semibold text-sm">Winner</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-b hover:bg-muted/50">
                  <td className="py-3 px-4 font-medium">MCDA Score</td>
                  <td className="text-center py-3 px-4">{evBest.mcdaScore.toFixed(2)}</td>
                  <td className="text-center py-3 px-4">{iceBest.mcdaScore.toFixed(2)}</td>
                  <td className="text-center py-3 px-4">
                    <Badge className="bg-success text-success-foreground">EV</Badge>
                  </td>
                </tr>
                <tr className="border-b hover:bg-muted/50">
                  <td className="py-3 px-4 font-medium">CO₂ Emissions (kg)</td>
                  <td className="text-center py-3 px-4 text-success font-semibold">{evBest.co2}</td>
                  <td className="text-center py-3 px-4">{iceBest.co2}</td>
                  <td className="text-center py-3 px-4">
                    <Badge className="bg-success text-success-foreground">EV</Badge>
                  </td>
                </tr>
                <tr className="border-b hover:bg-muted/50">
                  <td className="py-3 px-4 font-medium">Time (min)</td>
                  <td className="text-center py-3 px-4">{evBest.time}</td>
                  <td className="text-center py-3 px-4 font-semibold">{iceBest.time}</td>
                  <td className="text-center py-3 px-4">
                    <Badge variant="outline">ICE</Badge>
                  </td>
                </tr>
                <tr className="border-b hover:bg-muted/50">
                  <td className="py-3 px-4 font-medium">Predicted Energy (kWh)</td>
                  <td className="text-center py-3 px-4 text-success font-semibold">{evBest.energyKwh}</td>
                  <td className="text-center py-3 px-4">{iceBest.energyKwh}</td>
                  <td className="text-center py-3 px-4">
                    <Badge className="bg-success text-success-foreground">EV</Badge>
                  </td>
                </tr>
                <tr className="hover:bg-muted/50">
                  <td className="py-3 px-4 font-medium">Risk Level</td>
                  <td className="text-center py-3 px-4">{evBest.risk}</td>
                  <td className="text-center py-3 px-4">{iceBest.risk}</td>
                  <td className="text-center py-3 px-4">
                    <Badge variant="secondary">Tie</Badge>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <div className="mt-4 p-3 bg-success/10 border border-success/20 rounded-lg">
            <p className="text-sm font-medium text-success">
              EV-Based Algorithm wins 3 out of 4 metrics
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              Strongest advantages: CO₂ emissions (32% better), Energy efficiency (24% better), MCDA score (18% higher)
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Route Analysis & Ranking */}
      <RouteRankingPanel />

      {/* Trade-Off Visual - Spider/Radar Chart with Annotation */}
      <Card>
        <CardHeader>
          <CardTitle>Trade-Off Analysis: Best Routes Comparison</CardTitle>
          <CardDescription>
            Performance comparison of best EV-Based route vs best ICE-Based route
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <ResponsiveContainer width="100%" height={400}>
            <RadarChart data={radarData}>
              <PolarGrid />
              <PolarAngleAxis dataKey="criterion" />
              <PolarRadiusAxis angle={90} domain={[0, 100]} />
              <Radar
                name="EV-Based Best"
                dataKey="evBest"
                stroke="hsl(var(--chart-2))"
                fill="hsl(var(--chart-2))"
                fillOpacity={0.5}
              />
              <Radar
                name="ICE-Based Best"
                dataKey="iceBest"
                stroke="hsl(var(--chart-1))"
                fill="hsl(var(--chart-1))"
                fillOpacity={0.5}
              />
              <Legend />
              <Tooltip />
            </RadarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Constraint Findings */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <AlertTriangle className="h-5 w-5 text-warning" />
            <span>Constraint Analysis Findings</span>
          </CardTitle>
          <CardDescription>
            Impact of operational constraints on optimization outcomes
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="p-4 bg-warning/10 border border-warning/20 rounded-lg">
            <h4 className="font-semibold text-sm text-warning mb-2">
              ⚠️ Time Constraint Impact
            </h4>
            <p className="text-sm text-muted-foreground">
              Setting the Max Time constraint to 45 min eliminated 25% of potential 
              CO₂-optimal routes. Consider flexible time windows for better environmental outcomes.
            </p>
          </div>
          <div className="p-4 bg-success/10 border border-success/20 rounded-lg">
            <h4 className="font-semibold text-sm text-success mb-2">
              ✅ Risk Tolerance Optimization
            </h4>
            <p className="text-sm text-muted-foreground">
              Accepting "Medium" risk routes (vs. "Low" only) unlocks 15% additional 
              energy savings opportunities with minimal actual incident rate increase (+0.8%).
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
