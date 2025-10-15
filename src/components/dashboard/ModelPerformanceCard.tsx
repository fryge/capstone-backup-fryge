import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Activity, TrendingUp } from "lucide-react";
import {
  ResponsiveContainer,
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  Line,
  ComposedChart,
  Cell,
} from "recharts";

// Model performance metrics
const modelMetrics = {
  r_squared: 0.87,
  rmse: 3.24,
  mae: 2.18,
  sample_size: 1247,
  training_period: "Jan 2024 - Sep 2024",
  within_2kwh_percent: 68,
  within_5kwh_percent: 92,
};

// Actual vs Predicted data for scatter plot
const actualVsPredictedData = [
  { actual: 12.5, predicted: 13.2, error: 0.7, route_id: "R001" },
  { actual: 18.3, predicted: 17.8, error: -0.5, route_id: "R002" },
  { actual: 24.1, predicted: 25.3, error: 1.2, route_id: "R003" },
  { actual: 31.7, predicted: 30.9, error: -0.8, route_id: "R004" },
  { actual: 28.9, predicted: 28.2, error: -0.7, route_id: "R005" },
  { actual: 36.4, predicted: 37.1, error: 0.7, route_id: "R006" },
  { actual: 42.8, predicted: 41.5, error: -1.3, route_id: "R007" },
  { actual: 15.6, predicted: 16.8, error: 1.2, route_id: "R008" },
  { actual: 22.3, predicted: 21.1, error: -1.2, route_id: "R009" },
  { actual: 38.5, predicted: 39.2, error: 0.7, route_id: "R010" },
  { actual: 45.2, predicted: 43.8, error: -1.4, route_id: "R011" },
  { actual: 19.8, predicted: 20.5, error: 0.7, route_id: "R012" },
  { actual: 33.6, predicted: 32.9, error: -0.7, route_id: "R013" },
  { actual: 27.4, predicted: 28.6, error: 1.2, route_id: "R014" },
  { actual: 41.1, predicted: 40.3, error: -0.8, route_id: "R015" },
  { actual: 16.9, predicted: 17.7, error: 0.8, route_id: "R016" },
  { actual: 35.7, predicted: 34.9, error: -0.8, route_id: "R017" },
  { actual: 48.3, predicted: 49.1, error: 0.8, route_id: "R018" },
  { actual: 25.8, predicted: 24.6, error: -1.2, route_id: "R019" },
  { actual: 39.2, predicted: 40.5, error: 1.3, route_id: "R020" },
];

// Reference line data (perfect prediction: y = x)
const referenceLine = [
  { value: 10 },
  { value: 50 },
];

const getErrorColor = (error: number) => {
  const absError = Math.abs(error);
  if (absError <= 2) return "hsl(var(--chart-2))"; // Green - good
  if (absError <= 5) return "hsl(var(--chart-3))"; // Yellow - acceptable
  return "hsl(var(--chart-5))"; // Red - needs improvement
};

export function ModelPerformanceCard() {
  return (
    <div className="space-y-6">
      {/* Performance Metrics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardDescription className="text-xs">R² Score</CardDescription>
            <CardTitle className="text-3xl font-bold text-success">
              {(modelMetrics.r_squared * 100).toFixed(0)}%
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">
              Model explains {(modelMetrics.r_squared * 100).toFixed(0)}% of energy variance
            </p>
            <Badge variant="outline" className="mt-2 text-xs bg-success/10 text-success border-success/30">
              <TrendingUp className="h-3 w-3 mr-1" />
              Excellent Fit
            </Badge>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardDescription className="text-xs">RMSE</CardDescription>
            <CardTitle className="text-3xl font-bold">
              {modelMetrics.rmse}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">
              Root mean square error in kWh
            </p>
            <Badge variant="outline" className="mt-2 text-xs">
              ±{modelMetrics.rmse} kWh avg
            </Badge>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardDescription className="text-xs">MAE</CardDescription>
            <CardTitle className="text-3xl font-bold">
              {modelMetrics.mae}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">
              Mean absolute error in kWh
            </p>
            <Badge variant="outline" className="mt-2 text-xs">
              ±{modelMetrics.mae} kWh typical
            </Badge>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardDescription className="text-xs">Sample Size</CardDescription>
            <CardTitle className="text-3xl font-bold">
              {modelMetrics.sample_size.toLocaleString()}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">
              Routes analyzed ({modelMetrics.training_period})
            </p>
            <Badge variant="outline" className="mt-2 text-xs">
              <Activity className="h-3 w-3 mr-1" />
              High confidence
            </Badge>
          </CardContent>
        </Card>
      </div>

      {/* Actual vs Predicted Chart */}
      <Card>
        <CardHeader>
          <CardTitle>Model Validation: Actual vs Predicted Energy</CardTitle>
          <CardDescription>
            Scatter plot showing model accuracy - points closer to the diagonal line indicate better predictions
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={400}>
            <ComposedChart>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis
                type="number"
                dataKey="actual"
                name="Actual Energy"
                unit=" kWh"
                domain={[0, 55]}
                label={{ value: "Actual Energy (kWh)", position: "insideBottom", offset: -5 }}
              />
              <YAxis
                type="number"
                dataKey="predicted"
                name="Predicted Energy"
                unit=" kWh"
                domain={[0, 55]}
                label={{ value: "Predicted Energy (kWh)", angle: -90, position: "insideLeft" }}
              />
              <RechartsTooltip
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    const data = payload[0].payload;
                    // Only show tooltip for scatter data (not reference line)
                    if (!data.route_id || data.error === undefined) return null;
                    return (
                      <div className="bg-popover border rounded-lg p-3 shadow-lg">
                        <p className="text-xs font-semibold mb-1">Route {data.route_id}</p>
                        <p className="text-xs">Actual: {data.actual} kWh</p>
                        <p className="text-xs">Predicted: {data.predicted} kWh</p>
                        <p className="text-xs font-semibold mt-1">
                          Error: {data.error > 0 ? "+" : ""}{data.error.toFixed(2)} kWh
                        </p>
                      </div>
                    );
                  }
                  return null;
                }}
              />
              {/* Perfect prediction reference line */}
              <Line
                dataKey="value"
                data={[{ value: 0 }, { value: 55 }]}
                stroke="hsl(var(--muted-foreground))"
                strokeWidth={2}
                strokeDasharray="5 5"
                dot={false}
                name="Perfect Fit"
              />
              {/* Actual data points */}
              <Scatter name="Predictions" data={actualVsPredictedData} fill="hsl(var(--chart-2))">
                {actualVsPredictedData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={getErrorColor(entry.error)} />
                ))}
              </Scatter>
            </ComposedChart>
          </ResponsiveContainer>
          
          <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="flex items-center justify-center p-3 bg-success/10 rounded-lg border border-success/20">
              <div className="text-center">
                <p className="text-2xl font-bold text-success">{modelMetrics.within_2kwh_percent}%</p>
                <p className="text-xs text-muted-foreground mt-1">Within ±2 kWh</p>
              </div>
            </div>
            <div className="flex items-center justify-center p-3 bg-warning/10 rounded-lg border border-warning/20">
              <div className="text-center">
                <p className="text-2xl font-bold text-warning">{modelMetrics.within_5kwh_percent}%</p>
                <p className="text-xs text-muted-foreground mt-1">Within ±5 kWh</p>
              </div>
            </div>
            <div className="flex items-center justify-center p-3 bg-muted/30 rounded-lg border">
              <div className="text-center">
                <p className="text-2xl font-bold">{100 - modelMetrics.within_5kwh_percent}%</p>
                <p className="text-xs text-muted-foreground mt-1">Outliers (&gt;±5 kWh)</p>
              </div>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
            <div className="flex items-center space-x-2">
              <div className="w-3 h-3 rounded-full bg-[hsl(var(--chart-2))]"></div>
              <span className="text-xs">Good (≤2 kWh error)</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-3 h-3 rounded-full bg-[hsl(var(--chart-3))]"></div>
              <span className="text-xs">Acceptable (2-5 kWh error)</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-3 h-3 rounded-full bg-[hsl(var(--chart-5))]"></div>
              <span className="text-xs">Needs Review (&gt;5 kWh error)</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-4 h-0.5 bg-muted-foreground" style={{ borderTop: "2px dashed" }}></div>
              <span className="text-xs">Perfect Prediction Line</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
