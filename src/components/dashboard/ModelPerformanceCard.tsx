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

interface ModelPerformanceCardProps {
  analyticsData: {
    model_summary: {
      prediction_accuracy: number;
      rmse: number;
      mae: number;
      sample_size: number;
      ev: {
        prediction_accuracy: number;
        rmse: number;
        mae: number;
        sample_size: number;
      };
      ice: {
        prediction_accuracy: number;
        rmse: number;
        mae: number;
        sample_size: number;
      };
      training_period?: string;
      within_2kwh_percent?: number;
      within_5kwh_percent?: number;
    };
    actual_vs_predicted: any[];
  };
}

const getErrorColor = (error: number) => {
  const absError = Math.abs(error);
  if (absError <= 2) return "hsl(var(--chart-2))"; // Green - good
  if (absError <= 5) return "hsl(var(--chart-3))"; // Yellow - acceptable
  return "hsl(var(--chart-5))"; // Red - needs improvement
};

export function ModelPerformanceCard({ analyticsData }: ModelPerformanceCardProps) {
  const modelMetrics = analyticsData?.model_summary;
  const actualVsPredictedData = analyticsData?.actual_vs_predicted;

  if (!modelMetrics || !actualVsPredictedData) {
    return <div className="p-4 text-center">No model performance data available.</div>;
  }

  return (
    <div className="space-y-6">
      {/* Performance Metrics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardDescription className="text-xs">R² Score</CardDescription>
            <CardTitle className="text-3xl font-bold text-success">
              {(modelMetrics.prediction_accuracy).toFixed(2)}%
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">
              Model explains {(modelMetrics.prediction_accuracy).toFixed(2)}% of energy variance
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
              {modelMetrics.rmse?.toFixed(2)}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">
              Root mean square error in kWh
            </p>
            <Badge variant="outline" className="mt-2 text-xs">
              ±{modelMetrics.rmse?.toFixed(2)} kWh avg
            </Badge>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardDescription className="text-xs">MAE</CardDescription>
            <CardTitle className="text-3xl font-bold">
              {modelMetrics.mae?.toFixed(2)}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">
              Mean absolute error in kWh
            </p>
            <Badge variant="outline" className="mt-2 text-xs">
              ±{modelMetrics.mae?.toFixed(2)} kWh typical
            </Badge>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardDescription className="text-xs">Sample Size</CardDescription>
            <CardTitle className="text-3xl font-bold">
              {modelMetrics.sample_size?.toLocaleString()}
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
              <Line
                dataKey="value"
                data={[{ value: 0 }, { value: 55 }]}
                stroke="hsl(var(--muted-foreground))"
                strokeWidth={2}
                strokeDasharray="5 5"
                dot={false}
                name="Perfect Fit"
              />
              <Scatter name="Predictions" data={actualVsPredictedData} fill="hsl(var(--chart-2))">
                {actualVsPredictedData.map((entry: any, index: number) => (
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
                <p className="2xl font-bold">{100 - modelMetrics.within_5kwh_percent}%</p>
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
