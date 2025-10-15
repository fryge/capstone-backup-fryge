import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ResponsiveContainer, ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip, Line } from "recharts";

// Predicted vs Actual energy consumption data
const fitData = [
  { actual: 12.5, predicted: 12.8 },
  { actual: 18.2, predicted: 17.9 },
  { actual: 24.7, predicted: 24.3 },
  { actual: 31.2, predicted: 31.8 },
  { actual: 15.8, predicted: 16.2 },
  { actual: 28.4, predicted: 27.9 },
  { actual: 22.1, predicted: 22.5 },
  { actual: 35.6, predicted: 35.2 },
  { actual: 19.3, predicted: 19.8 },
  { actual: 27.8, predicted: 27.4 },
  { actual: 33.2, predicted: 33.9 },
  { actual: 16.4, predicted: 16.1 },
  { actual: 25.9, predicted: 25.5 },
  { actual: 29.7, predicted: 30.2 },
  { actual: 21.5, predicted: 21.2 },
];

// Perfect fit reference line
const perfectFitLine = fitData.map(d => ({ actual: d.actual, perfect: d.actual }));

export function ModelFitVisual() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Model Fit Analysis</CardTitle>
        <CardDescription>
          Predicted vs Actual energy consumption - closer to diagonal indicates better fit
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={350}>
          <ScatterChart>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis 
              dataKey="actual" 
              name="Actual Energy" 
              unit=" kWh"
              label={{ value: "Actual Energy (kWh)", position: "insideBottom", offset: -5 }}
            />
            <YAxis 
              dataKey="predicted" 
              name="Predicted Energy" 
              unit=" kWh"
              label={{ value: "Predicted Energy (kWh)", angle: -90, position: "insideLeft" }}
            />
            <Tooltip 
              cursor={{ strokeDasharray: '3 3' }}
              formatter={(value: number) => `${value.toFixed(1)} kWh`}
              labelStyle={{ color: "hsl(var(--foreground))" }}
              contentStyle={{ 
                backgroundColor: "hsl(var(--popover))", 
                border: "1px solid hsl(var(--border))",
                borderRadius: "8px"
              }}
            />
            {/* Perfect fit reference line */}
            <Scatter 
              data={perfectFitLine} 
              dataKey="perfect"
              line={{ stroke: "hsl(var(--muted-foreground))", strokeWidth: 2, strokeDasharray: "5 5" }}
              shape={() => null}
              name="Perfect Fit"
            />
            {/* Actual predictions */}
            <Scatter 
              data={fitData} 
              dataKey="predicted" 
              fill="hsl(var(--primary))"
              name="Model Predictions"
            />
          </ScatterChart>
        </ResponsiveContainer>
        
        <div className="mt-4 grid grid-cols-3 gap-4 text-center">
          <div className="p-3 bg-success/10 border border-success/20 rounded-lg">
            <p className="text-xs text-muted-foreground">R² Score</p>
            <p className="text-lg font-bold text-success">0.97</p>
          </div>
          <div className="p-3 bg-muted/30 border border-border rounded-lg">
            <p className="text-xs text-muted-foreground">RMSE</p>
            <p className="text-lg font-bold">0.42 kWh</p>
          </div>
          <div className="p-3 bg-muted/30 border border-border rounded-lg">
            <p className="text-xs text-muted-foreground">MAE</p>
            <p className="text-lg font-bold">0.31 kWh</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
