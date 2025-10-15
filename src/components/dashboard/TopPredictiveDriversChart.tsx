import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from "recharts";

const driversData = [
  { name: "Elevation Gain", impact: 84, category: "Route" },
  { name: "Traffic Level", impact: 67, category: "External" },
  { name: "Road Type", impact: 58, category: "Route" },
  { name: "Distance", impact: 45, category: "Route" },
  { name: "Time of Day", impact: 32, category: "External" },
];

export function TopPredictiveDriversChart() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Top Predictive Drivers</CardTitle>
        <CardDescription>
          Variables with the strongest influence on energy consumption predictions
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={driversData} layout="vertical">
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis type="number" domain={[0, 100]} />
            <YAxis dataKey="name" type="category" width={120} />
            <Tooltip 
              formatter={(value: number) => [`${value}%`, "Impact"]}
              labelStyle={{ color: "hsl(var(--foreground))" }}
              contentStyle={{ 
                backgroundColor: "hsl(var(--popover))", 
                border: "1px solid hsl(var(--border))",
                borderRadius: "8px"
              }}
            />
            <Bar dataKey="impact" fill="hsl(var(--primary))" radius={[0, 8, 8, 0]} />
          </BarChart>
        </ResponsiveContainer>
        <div className="mt-4 text-sm text-muted-foreground">
          <p>Impact scores represent correlation strength with energy consumption (0-100 scale)</p>
        </div>
      </CardContent>
    </Card>
  );
}
