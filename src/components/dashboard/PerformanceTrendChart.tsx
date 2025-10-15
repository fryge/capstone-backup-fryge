import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from "recharts";

const performanceData = [
  { month: "Jan", accuracy: 88.2, precision: 86.5, recall: 89.1 },
  { month: "Feb", accuracy: 89.7, precision: 88.1, recall: 90.3 },
  { month: "Mar", accuracy: 91.2, precision: 89.8, recall: 91.7 },
  { month: "Apr", accuracy: 92.5, precision: 91.2, recall: 92.9 },
  { month: "May", accuracy: 93.1, precision: 92.4, recall: 93.6 },
  { month: "Jun", accuracy: 94.2, precision: 93.7, recall: 94.5 },
];

export function PerformanceTrendChart() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Model Performance Trend (6 Months)</CardTitle>
        <CardDescription>
          Tracking prediction accuracy, precision, and recall over time
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={performanceData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="month" />
            <YAxis domain={[85, 95]} />
            <Tooltip 
              formatter={(value: number) => `${value.toFixed(1)}%`}
              labelStyle={{ color: "hsl(var(--foreground))" }}
              contentStyle={{ 
                backgroundColor: "hsl(var(--popover))", 
                border: "1px solid hsl(var(--border))",
                borderRadius: "8px"
              }}
            />
            <Legend />
            <Line 
              type="monotone" 
              dataKey="accuracy" 
              stroke="hsl(var(--chart-1))" 
              strokeWidth={2}
              name="Accuracy"
            />
            <Line 
              type="monotone" 
              dataKey="precision" 
              stroke="hsl(var(--chart-2))" 
              strokeWidth={2}
              name="Precision"
            />
            <Line 
              type="monotone" 
              dataKey="recall" 
              stroke="hsl(var(--chart-3))" 
              strokeWidth={2}
              name="Recall"
            />
          </LineChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
