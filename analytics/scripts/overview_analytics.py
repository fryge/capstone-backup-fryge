
import React from "react";
import {
  Radar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Legend,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function TradeoffRadarChart({ overviewJson }: { overviewJson: any }) {
  if (!overviewJson?.executive_summary) return null;

  // Extract average values from overview JSON
  const avgEvEnergy = overviewJson.executive_summary.avg_energy_ev ?? 0;
  const avgIceEnergy = overviewJson.executive_summary.avg_energy_ice ?? 0;

  const avgEvCo2 = overviewJson.vehicle_comparison.find(
    (v: any) => v.vehicle_type === "EV"
  )?.["Emissions (kg CO2)"] ?? 0;

  const avgIceCo2 = overviewJson.vehicle_comparison.find(
    (v: any) => v.vehicle_type === "ICE"
  )?.["Emissions (kg CO2)"] ?? 0;

  const avgEvTime = overviewJson.vehicle_comparison.find(
    (v: any) => v.vehicle_type === "EV"
  )?.["Duration (min)"] ?? 0;

  const avgIceTime = overviewJson.vehicle_comparison.find(
    (v: any) => v.vehicle_type === "ICE"
  )?.["Duration (min)"] ?? 0;

  // Prepare radar data (average-based)
  const data = [
    {
      metric: "CO₂ (kg, Lower is Better)",
      EV: avgEvCo2,
      ICE: avgIceCo2,
    },
    {
      metric: "Energy (kWh, Lower is Better)",
      EV: avgEvEnergy,
      ICE: avgIceEnergy,
    },
    {
      metric: "Time (min, Lower is Better)",
      EV: avgEvTime,
      ICE: avgIceTime,
    },
  ];

  // Calculate % differences for legend
  const co2Reduction = ((avgIceCo2 - avgEvCo2) / avgIceCo2) * 100;
  const energyReduction = ((avgIceEnergy - avgEvEnergy) / avgIceEnergy) * 100;
  const timeReduction = ((avgIceTime - avgEvTime) / avgIceTime) * 100;

  return (
    <Card className="mt-6">
      <CardHeader>
        <CardTitle>Trade-Off Analysis (Based on Averages)</CardTitle>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={350}>
          <RadarChart cx="50%" cy="50%" outerRadius="80%" data={data}>
            <PolarGrid />
            <PolarAngleAxis dataKey="metric" />
            <PolarRadiusAxis />
            <Radar
              name="EV-Based Avg"
              dataKey="EV"
              stroke="#16a34a"
              fill="#16a34a"
              fillOpacity={0.6}
            />
            <Radar
              name="ICE-Based Avg"
              dataKey="ICE"
              stroke="#2563eb"
              fill="#2563eb"
              fillOpacity={0.4}
            />
            <Legend />
            <Tooltip />
          </RadarChart>
        </ResponsiveContainer>

        <div className="mt-4 p-3 bg-green-100 border border-green-300 rounded-lg">
          <p className="text-sm font-medium text-green-700">
            ✅ EV shows improved efficiency:
          </p>
          <ul className="text-xs text-green-700 mt-1 list-disc ml-4">
            <li>CO₂ reduction: {co2Reduction.toFixed(1)}%</li>
            <li>Energy efficiency: {energyReduction.toFixed(1)}%</li>
            <li>Travel time improvement: {timeReduction.toFixed(1)}%</li>
          </ul>
        </div>
      </CardContent>
    </Card>
  );
}