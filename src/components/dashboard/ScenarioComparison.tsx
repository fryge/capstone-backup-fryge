import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { GitCompare, TrendingDown, Zap } from "lucide-react";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Cell } from "recharts";

interface RouteScenario {
  name: string;
  distance_km: number;
  elevation_gain_m: number;
  slope_percent: number;
  road_type: string;
  predicted_energy_kwh: number;
  savings_vs_baseline?: number;
}

const scenarios: RouteScenario[] = [
  {
    name: "Baseline Route",
    distance_km: 28.5,
    elevation_gain_m: 320,
    slope_percent: 6.8,
    road_type: "Mixed (Urban/Rural)",
    predicted_energy_kwh: 38.4,
  },
  {
    name: "Optimized Route",
    distance_km: 31.2,
    elevation_gain_m: 180,
    slope_percent: 3.2,
    road_type: "Highway",
    predicted_energy_kwh: 29.7,
    savings_vs_baseline: 8.7,
  },
  {
    name: "Fastest Route",
    distance_km: 24.8,
    elevation_gain_m: 285,
    slope_percent: 7.2,
    road_type: "Urban",
    predicted_energy_kwh: 35.2,
    savings_vs_baseline: 3.2,
  },
];

export function ScenarioComparison() {
  const [activeTab, setActiveTab] = useState("baseline");

  const comparisonData = scenarios.map(s => ({
    name: s.name.replace(" Route", ""),
    energy: s.predicted_energy_kwh,
  }));

  const getScenarioDetails = (scenarioName: string) => {
    return scenarios.find(s => s.name.toLowerCase().includes(scenarioName)) || scenarios[0];
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <GitCompare className="h-5 w-5 text-primary" />
          <CardTitle>Route Scenario Comparison</CardTitle>
        </div>
        <CardDescription>
          Compare energy predictions across different route options
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="baseline">Baseline</TabsTrigger>
            <TabsTrigger value="optimized">Optimized</TabsTrigger>
            <TabsTrigger value="fastest">Fastest</TabsTrigger>
          </TabsList>

          <TabsContent value="baseline" className="space-y-4 mt-4">
            {renderScenarioDetails(getScenarioDetails("baseline"), "baseline")}
          </TabsContent>

          <TabsContent value="optimized" className="space-y-4 mt-4">
            {renderScenarioDetails(getScenarioDetails("optimized"), "optimized")}
          </TabsContent>

          <TabsContent value="fastest" className="space-y-4 mt-4">
            {renderScenarioDetails(getScenarioDetails("fastest"), "fastest")}
          </TabsContent>
        </Tabs>

        {/* Comparison Chart */}
        <div className="mt-6">
          <h4 className="text-sm font-semibold mb-4">Energy Consumption Comparison</h4>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={comparisonData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis label={{ value: "Energy (kWh)", angle: -90, position: "insideLeft" }} />
              <Tooltip
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    const scenario = scenarios.find(s => s.name.includes(payload[0].payload.name));
                    return (
                      <div className="bg-popover border rounded-lg p-3 shadow-lg">
                        <p className="text-sm font-semibold mb-1">{scenario?.name}</p>
                        <p className="text-xs">Energy: {payload[0].value} kWh</p>
                        {scenario?.savings_vs_baseline && (
                          <p className="text-xs text-success font-semibold mt-1">
                            Saves {scenario.savings_vs_baseline} kWh
                          </p>
                        )}
                      </div>
                    );
                  }
                  return null;
                }}
              />
              <Bar dataKey="energy" radius={[8, 8, 0, 0]}>
                {comparisonData.map((entry, index) => (
                  <Cell 
                    key={`cell-${index}`} 
                    fill={
                      entry.name === "Baseline" ? "hsl(var(--chart-1))" :
                      entry.name === "Optimized" ? "hsl(var(--chart-2))" :
                      "hsl(var(--chart-3))"
                    } 
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}

function renderScenarioDetails(scenario: RouteScenario, type: string) {
  return (
    <>
      {/* Energy Prediction */}
      <div className={`p-5 rounded-lg border-2 ${
        type === "optimized" ? "bg-success/5 border-success" :
        type === "fastest" ? "bg-warning/5 border-warning" :
        "bg-muted/30 border-border"
      }`}>
        <div className="flex items-center justify-between mb-3">
          <div>
            <p className="text-xs text-muted-foreground">Predicted Energy</p>
            <p className="text-4xl font-bold">{scenario.predicted_energy_kwh.toFixed(1)}</p>
            <p className="text-sm text-muted-foreground">kWh</p>
          </div>
          {scenario.savings_vs_baseline && (
            <div className="text-right">
              <Badge className="bg-success text-success-foreground">
                <TrendingDown className="h-3 w-3 mr-1" />
                -{scenario.savings_vs_baseline.toFixed(1)} kWh
              </Badge>
              <p className="text-xs text-muted-foreground mt-1">vs baseline</p>
            </div>
          )}
        </div>
      </div>

      {/* Route Parameters */}
      <div className="grid grid-cols-2 gap-3">
        <div className="p-3 bg-muted/30 rounded-lg">
          <p className="text-xs text-muted-foreground">Distance</p>
          <p className="text-xl font-bold">{scenario.distance_km}</p>
          <p className="text-xs text-muted-foreground">km</p>
        </div>
        <div className="p-3 bg-muted/30 rounded-lg">
          <p className="text-xs text-muted-foreground">Elevation Gain</p>
          <p className="text-xl font-bold">{scenario.elevation_gain_m}</p>
          <p className="text-xs text-muted-foreground">meters</p>
        </div>
        <div className="p-3 bg-muted/30 rounded-lg">
          <p className="text-xs text-muted-foreground">Avg Slope</p>
          <p className="text-xl font-bold">{scenario.slope_percent}</p>
          <p className="text-xs text-muted-foreground">%</p>
        </div>
        <div className="p-3 bg-muted/30 rounded-lg">
          <p className="text-xs text-muted-foreground">Road Type</p>
          <p className="text-sm font-semibold mt-1">{scenario.road_type}</p>
        </div>
      </div>

      {/* Insights */}
      {type === "optimized" && (
        <div className="p-3 bg-success/10 border border-success/20 rounded-lg">
          <p className="text-xs font-semibold text-success mb-1">✨ Recommended Route</p>
          <p className="text-xs text-muted-foreground">
            This route prioritizes energy efficiency by minimizing elevation changes, 
            saving {scenario.savings_vs_baseline?.toFixed(1)} kWh ({((scenario.savings_vs_baseline || 0) / 38.4 * 100).toFixed(0)}%) 
            compared to baseline despite being slightly longer.
          </p>
        </div>
      )}
      {type === "fastest" && (
        <div className="p-3 bg-warning/10 border border-warning/20 rounded-lg">
          <p className="text-xs font-semibold text-warning mb-1">⚡ Fastest Option</p>
          <p className="text-xs text-muted-foreground">
            Shortest distance but moderate energy consumption due to urban conditions. 
            Best for time-sensitive deliveries where speed outweighs energy cost.
          </p>
        </div>
      )}
      {type === "baseline" && (
        <div className="p-3 bg-muted/30 border rounded-lg">
          <p className="text-xs font-semibold mb-1">📍 Current Route</p>
          <p className="text-xs text-muted-foreground">
            Your standard route with mixed road conditions and moderate elevation changes. 
            Use this as a reference point for comparing alternative routes.
          </p>
        </div>
      )}
    </>
  );
}
