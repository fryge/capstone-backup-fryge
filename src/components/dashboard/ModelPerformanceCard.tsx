import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { TrendingUp, TrendingDown, Minus, Activity, Info, Database, Target, Gauge, BarChart3 } from "lucide-react";

interface ModelPerformanceCardProps {
  analyticsData: any;
}

// Safe value formatter
const safeToFixed = (value: number | undefined, decimals: number = 2): string => {
  if (value === undefined || value === null || isNaN(value)) return "0.00";
  return value.toFixed(decimals);
};

export function ModelPerformanceCard({ analyticsData }: ModelPerformanceCardProps) {
  const modelSummary = analyticsData?.model_summary || {
    prediction_accuracy: 0,
    rmse: 0,
    mae: 0,
    sample_size: 0,
    ev: { prediction_accuracy: 0, rmse: 0, mae: 0, sample_size: 0 },
    ice: { prediction_accuracy: 0, rmse: 0, mae: 0, sample_size: 0 }
  };

  const overallAccuracy = modelSummary.prediction_accuracy || 0;
  const rmse = modelSummary.rmse || 0;
  const mae = modelSummary.mae || 0;
  const sampleSize = modelSummary.sample_size || 0;

  const evAccuracy = modelSummary.ev?.prediction_accuracy || 0;
  const evRmse = modelSummary.ev?.rmse || 0;
  const evMae = modelSummary.ev?.mae || 0;

  const iceAccuracy = modelSummary.ice?.prediction_accuracy || 0;
  const iceRmse = modelSummary.ice?.rmse || 0;
  const iceMae = modelSummary.ice?.mae || 0;

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <CardTitle>Model Performance Dashboard</CardTitle>
            <Tooltip>
              <TooltipTrigger asChild>
                <Info className="h-4 w-4 text-muted-foreground cursor-help" />
              </TooltipTrigger>
              <TooltipContent side="right" className="max-w-xs">
                <div className="space-y-2">
                  <p className="font-semibold text-sm">Model Performance Metrics</p>
                  <p className="text-xs">RMSE (Root Mean Square Error) and MAE (Mean Absolute Error) measure prediction accuracy:</p>
                  <ul className="text-xs space-y-1 list-disc list-inside">
                    <li><span className="font-semibold">Lower values</span> indicate better performance</li>
                    <li>Values are in kWh units</li>
                  </ul>
                </div>
              </TooltipContent>
            </Tooltip>
          </div>
          <Badge variant="outline" className="bg-primary/10 text-primary">
            Production Ready
          </Badge>
        </div>
        <CardDescription>
          Machine learning model performance metrics and validation results
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Overall Model Performance */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-4 bg-primary/5 border border-primary/20 rounded-lg">
            <div className="flex items-center gap-2 mb-2">
              <Target className="h-4 w-4 text-primary" />
              <p className="text-xs font-semibold text-primary">Prediction Accuracy</p>
            </div>
            <p className="text-2xl font-bold">{safeToFixed(overallAccuracy * 100)}%</p>
            <p className="text-xs text-muted-foreground mt-1">Overall model accuracy</p>
          </div>
          <div className="p-4 bg-success/10 border border-success/20 rounded-lg">
            <div className="flex items-center gap-2 mb-2">
              <Gauge className="h-4 w-4 text-success" />
              <p className="text-xs font-semibold text-success">RMSE</p>
            </div>
            <p className="text-2xl font-bold">{safeToFixed(rmse)}</p>
            <p className="text-xs text-muted-foreground mt-1">Root Mean Square Error (kWh)</p>
          </div>
          <div className="p-4 bg-warning/10 border border-warning/20 rounded-lg">
            <div className="flex items-center gap-2 mb-2">
              <BarChart3 className="h-4 w-4 text-warning" />
              <p className="text-xs font-semibold text-warning">MAE</p>
            </div>
            <p className="text-2xl font-bold">{safeToFixed(mae)}</p>
            <p className="text-xs text-muted-foreground mt-1">Mean Absolute Error (kWh)</p>
          </div>
        </div>

        {/* Vehicle Type Comparison */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* EV Performance */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-[hsl(var(--chart-2))]"></div>
                Electric Vehicles (EV)
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Accuracy:</span>
                <span className="font-mono font-bold">{safeToFixed(evAccuracy * 100)}%</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">RMSE:</span>
                <span className="font-mono font-bold">{safeToFixed(evRmse)} kWh</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">MAE:</span>
                <span className="font-mono font-bold">{safeToFixed(evMae)} kWh</span>
              </div>
            </CardContent>
          </Card>

          {/* ICE Performance */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-[hsl(var(--chart-1))]"></div>
                Internal Combustion (ICE)
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Accuracy:</span>
                <span className="font-mono font-bold">{safeToFixed(iceAccuracy * 100)}%</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">RMSE:</span>
                <span className="font-mono font-bold">{safeToFixed(iceRmse)} kWh</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">MAE:</span>
                <span className="font-mono font-bold">{safeToFixed(iceMae)} kWh</span>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Dataset Information */}
        <div className="p-4 bg-muted/30 rounded-lg">
          <div className="flex items-center gap-2 mb-2">
            <Database className="h-4 w-4 text-muted-foreground" />
            <p className="text-xs font-semibold">Training Dataset</p>
          </div>
          <p className="text-sm">
            Model trained on <span className="font-semibold">{sampleSize.toLocaleString()}</span> route samples with comprehensive feature engineering and cross-validation.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}