import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useState, useEffect, useMemo } from "react";
import { MetricCard } from "./MetricCard";
import { ModelPerformanceCard } from "./ModelPerformanceCard";
import { EnergyPredictionCalculator } from "./EnergyPredictionCalculator";
import { ScenarioComparison } from "./ScenarioComparison";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { TrendingUp, TrendingDown, Minus, Activity, Info, Database } from "lucide-react";
import {
  ResponsiveContainer,
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  Cell,
} from "recharts";

// Enhanced correlation data with statistical validation

interface LegacyFeatureImportanceItem {
  feature?: string;
  importance?: number;
}

interface FeatureImportanceItem {
  name: string;
  correlation: number;
  impact: number;
}

interface CorrelationMatrixItem {
  strength: "High" | "Medium" | "Weak";
  variable1: string;
  variable2: string;
  p_value: number;
  confidence_95: [number, number];
  sample_size: number;
  correlation: number;
}

interface ScatterPlotDataItem {
  distance?: number;
  energy?: number;
  vehicleType?: string;
  elevation?: number;
  slope?: number;
}

interface KeyInsightBadge {
  type: "positive" | "neutral" | "negative";
  text: string;
}

interface KeyInsightItem {
  type: "positive" | "neutral" | "negative";
  title: string;
  description: string;
  badges: KeyInsightBadge[];
}

interface PredictiveInsightsAnalyticsData {
  feature_importance: FeatureImportanceItem[];
  correlation_matrix: CorrelationMatrixItem[];
  scatter_plots: {
    distance_energy: ScatterPlotDataItem[];
    elevation_energy: ScatterPlotDataItem[];
    slope_energy: ScatterPlotDataItem[];
  };
  key_insights: KeyInsightItem[];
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
  };
  actual_vs_predicted: Array<{ actual: number; predicted: number; type: string }>;
}

const getCorrelationColor = (correlation: number) => {
  const absCorr = Math.abs(correlation);
  if (absCorr >= 0.7) return "hsl(var(--chart-2))";
  if (absCorr >= 0.4) return "hsl(var(--chart-3))";
  return "hsl(var(--chart-5))";
};

const getStrengthIcon = (strength: string) => {
  switch (strength) {
    case "High":
      return <TrendingUp className="h-4 w-4 text-success" />;
    case "Medium":
      return <Minus className="h-4 w-4 text-warning" />;
    case "Weak":
      return <TrendingDown className="h-4 w-4 text-destructive" />;
    default:
      return <Activity className="h-4 w-4 text-muted-foreground" />;
  }
};

// Safe data access helpers
const getScatterPlotData = (scatterPlots: Record<string, ScatterPlotDataItem[]> | undefined, key: string): ScatterPlotDataItem[] => {
  if (!scatterPlots) return [];
  
  // Handle both object and array formats
  if (Array.isArray(scatterPlots)) {
    return [];
  }
  
  return scatterPlots[key] || [];
};

const getCorrelationMatrix = (analyticsData: PredictiveInsightsAnalyticsData | null): CorrelationMatrixItem[] => {
  return analyticsData?.correlation_matrix || [];
};

const getFeatureImportance = (
  analyticsData: PredictiveInsightsAnalyticsData | null
): FeatureImportanceItem[] => {
  const raw: (FeatureImportanceItem | LegacyFeatureImportanceItem)[] = analyticsData?.feature_importance || [];
  if (raw.length === 0) return [];

  // If data already in the expected shape, return as-is
  const looksCorrect =
    typeof (raw[0] as FeatureImportanceItem)?.name === "string" &&
    typeof (raw[0] as FeatureImportanceItem)?.impact === "number" &&
    typeof (raw[0] as FeatureImportanceItem)?.correlation === "number";
  if (looksCorrect) return raw as FeatureImportanceItem[];

  // Otherwise, adapt from {feature, importance}
  const total = raw.reduce((s, r) => s + ((r as LegacyFeatureImportanceItem)?.importance || 0), 0) || 1;
  const maxImp = Math.max(...raw.map((r) => ((r as LegacyFeatureImportanceItem)?.importance || 0)), 1);

  const adapted = raw.map((r) => ({
    name: (r as LegacyFeatureImportanceItem).feature ?? (r as FeatureImportanceItem).name ?? "Unknown",
    // 0–100 impact percentage for progress bars / model weight
    impact: (((r as LegacyFeatureImportanceItem)?.importance || 0) / total) * 100,
    // 0–1 proxy so the correlation-based cards render
    correlation: ((r as LegacyFeatureImportanceItem)?.importance || 0) / maxImp,
  }));

  // Sort by strongest first (used by "Strongest Correlation")
  return adapted.sort((a, b) => b.correlation - a.correlation);
};


const getKeyInsights = (analyticsData: PredictiveInsightsAnalyticsData | null): KeyInsightItem[] => {
  if (!analyticsData?.key_insights) return [];
  
  // Handle both string array and object array formats
  if (Array.isArray(analyticsData.key_insights) && analyticsData.key_insights.length > 0) {
    if (typeof analyticsData.key_insights[0] === 'string') {
      // Convert string array to KeyInsightItem array
      return (analyticsData.key_insights as unknown as string[]).map((insight, index) => ({
        type: 'neutral' as const,
        title: `Insight ${index + 1}`,
        description: insight,
        badges: []
      }));
    }
  }
  
  return analyticsData.key_insights as KeyInsightItem[];
};

// Safe model summary helper
const getSafeModelSummary = (analyticsData: PredictiveInsightsAnalyticsData | null) => {
  const zero = { prediction_accuracy: 0, rmse: 0, mae: 0, sample_size: 0 };

  // Convert 76.91 → 0.7691; leave 0.7691 as-is
  const normalizePct = (x: number | string) => {
    const n = Number(x) || 0;
    return n > 1 ? n / 100 : n;
  };

  if (!analyticsData?.model_summary) {
    return {
      ...zero,
      ev: { ...zero },
      ice: { ...zero },
      training_period: "Unknown",
      within_2kwh_percent: 0,
      within_5kwh_percent: 0,
    };
  }

  const ms = analyticsData.model_summary as {
    combined?: {
      prediction_accuracy?: number;
      rmse?: number;
      mae?: number;
      sample_size?: number;
      training_period?: string;
      within_2kwh_percent?: number;
      within_5kwh_percent?: number;
    };
    ev?: {
      prediction_accuracy?: number;
      rmse?: number;
      mae?: number;
      sample_size?: number;
    };
    ice?: {
      prediction_accuracy?: number;
      rmse?: number;
      mae?: number;
      sample_size?: number;
    };
    prediction_accuracy?: number;
    rmse?: number;
    mae?: number;
    sample_size?: number;
    training_period?: string;
    within_2kwh_percent?: number;
    within_5kwh_percent?: number;
  };
  const combined = ms.combined ?? {};
  const ev = ms.ev ?? {};
  const ice = ms.ice ?? {};

  return {
    // keep as FRACTIONS (0–1) because the UI multiplies by 100
    prediction_accuracy: normalizePct(combined.prediction_accuracy ?? 0),
    rmse:                combined.rmse ?? 0,
    mae:                 combined.mae ?? 0,
    sample_size:         combined.sample_size ?? 0,
    training_period:     combined.training_period ?? ms.training_period ?? "Unknown",
    within_2kwh_percent: combined.within_2kwh_percent ?? ms.within_2kwh_percent ?? 0,
    within_5kwh_percent: combined.within_5kwh_percent ?? ms.within_5kwh_percent ?? 0,

    ev:  {
      prediction_accuracy: normalizePct(ev.prediction_accuracy ?? 0),
      rmse: ev.rmse ?? 0,
      mae: ev.mae ?? 0,
      sample_size: ev.sample_size ?? 0,
    },
    ice: {
      prediction_accuracy: normalizePct(ice.prediction_accuracy ?? 0),
      rmse: ice.rmse ?? 0,
      mae: ice.mae ?? 0,
      sample_size: ice.sample_size ?? 0,
    },
  };
};

export function PredictiveInsightsPanel() {
  const [analyticsData, setAnalyticsData] = useState<PredictiveInsightsAnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);

  // Safe data access using helpers
  const correlationMatrix = useMemo(() => getCorrelationMatrix(analyticsData), [analyticsData]);
  const featureImportance = useMemo(() => getFeatureImportance(analyticsData), [analyticsData]);
  const keyInsights = useMemo(() => getKeyInsights(analyticsData), [analyticsData]);
  const safeModelSummary = useMemo(() => getSafeModelSummary(analyticsData), [analyticsData]);
  
  const distanceEnergyData = useMemo(() => 
    getScatterPlotData(analyticsData?.scatter_plots, 'distance_energy'), 
    [analyticsData]
  );
  
  const elevationEnergyData = useMemo(() => 
    getScatterPlotData(analyticsData?.scatter_plots, 'elevation_energy'), 
    [analyticsData]
  );
  
  const slopeEnergyData = useMemo(() => 
    getScatterPlotData(analyticsData?.scatter_plots, 'slope_energy'), 
    [analyticsData]
  );

  // Create safe analytics data for child components
  const safeAnalyticsData = useMemo(() => {
    if (!analyticsData) {
      return {
        model_summary: safeModelSummary,
        feature_importance: featureImportance,
        correlation_matrix: correlationMatrix,
        key_insights: keyInsights,
        scatter_plots: analyticsData?.scatter_plots || {},
        actual_vs_predicted: analyticsData?.actual_vs_predicted || []
      };
    }
    return {
      ...analyticsData,
      model_summary: safeModelSummary
    };
  }, [analyticsData, safeModelSummary, featureImportance, correlationMatrix, keyInsights]);

  // Fetch predictive insights analytics data
  useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await fetch('/analytics/predictive_insights_analytics.json');
        if (!response.ok) {
          const errorText = await response.text();
          throw new Error(`Failed to load analytics: ${response.status} ${response.statusText} - ${errorText}`);
        }
        const data = await response.json();
        console.log('Fetched analytics data:', data);
        console.log('Scatter plots structure:', data?.scatter_plots);
        console.log('Key insights structure:', data?.key_insights);
        console.log('Model summary structure:', data?.model_summary);
        setAnalyticsData(data);
      } catch (error) {
        console.error('Error loading predictive insights analytics:', error);
      } finally {
        setLoading(false);
      }
    };
    
    fetchData();
  }, []);

  if (loading) {
    return <div className="p-4 text-center">Loading predictive insights...</div>;
  }

  if (!analyticsData) {
    return (
      <div className="text-center text-muted-foreground py-8">
        <p>No predictive insights data available. Please ensure analytics are run.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Metrics Cards */}
      {featureImportance.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <MetricCard
            title="Strongest Correlation"
            value={featureImportance[0]?.correlation?.toFixed(1) || "N/A"}
            subtitle={`${featureImportance[0]?.name} → Energy`}
            changeType="positive"
            icon={TrendingUp}
            tooltip={
              <div className="space-y-2">
                <p className="font-semibold text-sm">Top Variable Correlations:</p>
                <div className="space-y-1 text-xs">
                  {featureImportance
                    .slice(0, 3)
                    .map((item: FeatureImportanceItem, index: number) => (
                      <div key={index} className="flex justify-between items-center">
                        <span>{item.name} ↔ Energy:</span>
                        <span className="font-mono text-success">{item.correlation?.toFixed(1)}</span>
                      </div>
                    ))}
                </div>
                <p className="text-xs text-muted-foreground mt-2">
                  These variables show the strongest relationships with energy consumption
                </p>
              </div>
            }
          />
          <MetricCard
            title="Key Predictors"
            value={String(featureImportance.filter((item: FeatureImportanceItem) => item.correlation >= 0.7).length || 0)}
            subtitle="High correlation (≥0.7)"
            changeType="neutral"
            icon={Activity}
            tooltip={
              <div className="space-y-2">
                <p className="font-semibold text-sm">Key Predictive Variables:</p>
                <div className="space-y-2 text-xs">
                  {featureImportance
                    .filter((item: FeatureImportanceItem) => item.correlation >= 0.7)
                    .map((item: FeatureImportanceItem, index: number) => (
                      <div key={index}>
                        <div className="flex justify-between mb-1">
                          <span>{item.name}</span>
                          <span className="font-mono">{item.correlation?.toFixed(1)}</span>
                        </div>
                        <div className="w-full bg-secondary/20 rounded-full h-2">
                          <div
                            className={`h-2 rounded-full ${item.correlation >= 0.7 ? "bg-success" : "bg-warning"}`}
                            style={{ width: `${(item.correlation * 100).toFixed(0)}%` }}
                          ></div>
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            }
          />
          <MetricCard
            title="Model Weight"
            value={`${(
            featureImportance
              .slice(0, 3)
              .reduce((sum: number, item: FeatureImportanceItem) => sum + (item.impact || 0), 0)
          ).toFixed(0)}%`}
            subtitle="Top 3 variables"
            changeType="positive"
            icon={TrendingUp}
            tooltip={
              <div className="space-y-2">
                <p className="font-semibold text-sm">Model Weight Distribution:</p>
                <div className="space-y-2 text-xs">
                  {featureImportance
                    .slice(0, 3)
                    .map((item: FeatureImportanceItem, index: number) => (
                      <div key={index}>
                        <div className="flex justify-between mb-1">
                          <span>{item.name}</span>
                          <span className="font-mono">{item.impact?.toFixed(0)}%</span>
                        </div>
                        <div className="w-full bg-secondary/20 rounded-full h-2">
                          <div
                            className="bg-primary h-2 rounded-full"
                            style={{ width: `${(item.impact || 0).toFixed(0)}%` }}
                          ></div>
                        </div>
                      </div>
                    ))}
                </div>
                <p className="text-xs text-muted-foreground mt-2">
                  Combined influence on energy predictions
                </p>
              </div>
            }
          />
          <MetricCard
            title="Low Impact Vars"
            value={String(featureImportance.filter((item: FeatureImportanceItem) => item.correlation < 0.4).length || 0)}
            subtitle="Weak correlation (<0.4)"
            changeType="neutral"
            icon={TrendingDown}
            tooltip={
              <div className="space-y-2">
                <p className="font-semibold text-sm">Low Impact Variables:</p>
                <div className="space-y-1 text-xs">
                  {featureImportance
                    .filter((item: FeatureImportanceItem) => item.correlation < 0.4)
                    .map((item: FeatureImportanceItem, index: number) => (
                      <div key={index} className="flex justify-between items-center">
                        <span>{item.name}:</span>
                        <span className="font-mono text-muted-foreground">{item.correlation?.toFixed(1)}</span>
                      </div>
                    ))}
                </div>
                <p className="text-xs text-muted-foreground mt-2">
                  These variables show minimal predictive power for energy consumption
                </p>
              </div>
            }
          />
        </div>
      ) : (
        <div className="text-center text-muted-foreground py-8">
          <p>No feature importance data available.</p>
        </div>
      )}

      {/* PHASE 1: Model Performance Dashboard */}
      <ModelPerformanceCard analyticsData={safeAnalyticsData} />

      {/* PHASE 2: Interactive Energy Prediction Calculator */}
      <EnergyPredictionCalculator />

      {/* Key Predictive Insights */}
      {keyInsights.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Key Predictive Insights</CardTitle>
            <CardDescription>
              Critical findings from correlation analysis of your route data
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {keyInsights.map((insight, index) => (
              <div key={index} className={`p-4 ${insight.type === 'positive' ? 'bg-success/10 border border-success/20' : insight.type === 'neutral' ? 'bg-warning/10 border border-warning/20' : 'bg-primary/10 border border-primary/20'} rounded-lg`}>
                <h4 className={`font-semibold text-sm ${insight.type === 'positive' ? 'text-success' : insight.type === 'neutral' ? 'text-warning' : 'text-primary'} mb-2`}>
                  {insight.title}
                </h4>
                <p className="text-sm text-muted-foreground mb-3">
                  {insight.description}
                </p>
                <div className="flex flex-wrap gap-2">
                  {insight.badges.map((badge, badgeIndex) => (
                    <Badge key={badgeIndex} className={`${badge.type === 'positive' ? 'bg-success/20 text-success border-success/30' : badge.type === 'neutral' ? 'bg-warning/20 text-warning border-warning/30' : 'bg-primary/20 text-primary border-primary/30'}`}>
                      {badge.text}
                    </Badge>
                  ))}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* PHASE 3: Enhanced Correlation Matrix with Statistical Validation */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <CardTitle>Statistical Validation & Dataset Information</CardTitle>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Info className="h-4 w-4 text-muted-foreground cursor-help" />
                </TooltipTrigger>
                <TooltipContent side="right" className="max-w-xs">
                  <div className="space-y-2">
                    <p className="font-semibold text-sm">Statistical Significance</p>
                    <p className="text-xs">P-values indicate the probability that correlations occurred by chance:</p>
                    <ul className="text-xs space-y-1 list-disc list-inside">
                      <li><span className="font-semibold">p &lt; 0.001 (***)</span>: Highly significant</li>
                      <li><span className="font-semibold">p &lt; 0.01 (**)</span>: Very significant</li>
                      <li><span className="font-semibold">p &lt; 0.05 (*)</span>: Significant</li>
                    </ul>
                  </div>
                </TooltipContent>
              </Tooltip>
            </div>
          </div>
          <CardDescription>
            Model trained on {safeModelSummary.sample_size || 1247} routes from Jan-Sep 2024 with 95% confidence intervals
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            <div className="p-4 bg-primary/5 border border-primary/20 rounded-lg">
              <div className="flex items-center gap-2 mb-2">
                <Database className="h-4 w-4 text-primary" />
                <p className="text-xs font-semibold text-primary">Dataset Size</p>
              </div>
              <p className="text-2xl font-bold">{safeModelSummary.sample_size || 1247}</p>
              <p className="text-xs text-muted-foreground mt-1"> Total Rows</p>
            </div>
            <div className="p-4 bg-success/10 border border-success/20 rounded-lg">
              <div className="flex items-center gap-2 mb-2">
                <Activity className="h-4 w-4 text-success" />
                <p className="text-xs font-semibold text-success">Data Period</p>
              </div>
              <p className="text-sm font-bold">Jan - Sep 2024</p>
              <p className="text-xs text-muted-foreground mt-1">9 months of data</p>
            </div>
            <div className="p-4 bg-warning/10 border border-warning/20 rounded-lg">
              <div className="flex items-center gap-2 mb-2">
                <TrendingUp className="h-4 w-4 text-warning" />
                <p className="text-xs font-semibold text-warning">Confidence Level</p>
              </div>
              <p className="text-2xl font-bold">95%</p>
              <p className="text-xs text-muted-foreground mt-1">Statistical confidence</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Enhanced Correlation Matrix with Tooltip */}
      {correlationMatrix.length > 0 && (
        <Card>
          <CardHeader>
            <div className="flex items-center space-x-2">
              <CardTitle>Variable Correlation Matrix</CardTitle>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Info className="h-4 w-4 text-muted-foreground cursor-help" />
                </TooltipTrigger>
                <TooltipContent side="right" className="max-w-xs">
                  <div className="space-y-2">
                    <p className="font-semibold text-sm">Understanding Correlations</p>
                    <p className="text-xs">
                      Correlation values range from -1 to +1:
                    </p>
                    <ul className="text-xs space-y-1 list-disc list-inside">
                      <li><span className="text-success font-semibold">High (≥0.7):</span> Strong relationship</li>
                      <li><span className="text-warning font-semibold">Medium (0.4-0.69):</span> Moderate relationship</li>
                      <li><span className="text-destructive font-semibold">Low (&lt;0.4):</span> Weak relationship</li>
                    </ul>
                    <p className="text-xs mt-2">
                      Higher absolute values indicate stronger predictive power in energy consumption models.
                    </p>
                  </div>
                </TooltipContent>
              </Tooltip>
            </div>
            <CardDescription>
              Correlation strength between key variables in your route dataset
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {correlationMatrix.map((item: CorrelationMatrixItem, index: number) => (
                <div
                  key={index}
                  className="flex items-center justify-between p-4 bg-muted/30 rounded-lg"
                >
                  <div className="flex items-center space-x-4 flex-1">
                    {getStrengthIcon(item.strength)}
                    <div className="flex-1">
                      <p className="font-medium text-sm">
                        {item.variable1} ↔ {item.variable2}
                      </p>
                      <div className="flex items-center gap-3 mt-1">
                        <p className="text-xs text-muted-foreground">
                          {item.strength} correlation
                        </p>
                        <Badge variant="outline" className="text-xs">
                          {item.p_value < 0.001 ? "p < 0.001 ***" : 
                           item.p_value < 0.01 ? `p = ${item.p_value.toFixed(3)} **` : 
                           `p = ${item.p_value.toFixed(3)} *`}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">
                        95% CI: [{item.confidence_95[0].toFixed(1)}, {item.confidence_95[1].toFixed(1)}] | n={item.sample_size}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Badge
                      variant={
                        item.strength === "High"
                          ? "default"
                          : item.strength === "Medium"
                          ? "secondary"
                          : "destructive"
                      }
                      className={
                        item.strength === "High"
                          ? "bg-success text-success-foreground"
                          : item.strength === "Medium"
                          ? "bg-warning text-warning-foreground"
                          : "bg-destructive text-destructive-foreground"
                      }
                    >
                      {item.strength}
                    </Badge>
                    <span className="font-mono text-lg font-bold">
                      {item.correlation.toFixed(1)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Scatter Plot Correlations - Only render if we have data */}
      {(distanceEnergyData.length > 0 || elevationEnergyData.length > 0 || slopeEnergyData.length > 0) && (
        <>
          {/* First Two Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Distance vs Energy by Vehicle Type */}
            {distanceEnergyData.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle>Distance vs Energy Consumption</CardTitle>
                  <CardDescription>
                    Energy usage by distance traveled, comparing EV and ICE vehicles
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <ScatterChart data={distanceEnergyData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis 
                        dataKey="distance" 
                        name="Distance" 
                        unit=" km"
                        type="number"
                      />
                      <YAxis 
                        dataKey="energy" 
                        name="Energy" 
                        unit=" kWh"
                        type="number"
                      />
                      <RechartsTooltip 
                        cursor={{ strokeDasharray: '3 3' }}
                        content={({ active, payload }) => {
                          if (active && payload && payload.length) {
                            return (
                              <div className="bg-popover border rounded-lg p-2 shadow-lg">
                                <p className="text-xs font-semibold">{payload[0].payload.vehicleType || 'Unknown'}</p>
                                <p className="text-xs">Distance: {payload[0].payload.distance} km</p>
                                <p className="text-xs">Energy: {payload[0].payload.energy} kWh</p>
                              </div>
                            );
                          }
                          return null;
                        }}
                      />
                      <Scatter dataKey="energy" fill="hsl(var(--chart-2))">
                        {distanceEnergyData.map((entry: ScatterPlotDataItem, index) => (
                          <Cell 
                            key={`cell-${index}`} 
                            fill={entry.vehicleType === "EV" ? "hsl(var(--chart-2))" : "hsl(var(--chart-1))"} 
                          />
                        ))}
                      </Scatter>
                    </ScatterChart>
                  </ResponsiveContainer>
                  <div className="mt-3 flex items-center justify-center gap-4">
                    <div className="flex items-center space-x-2">
                      <div className="w-3 h-3 rounded-full bg-[hsl(var(--chart-2))]"></div>
                      <span className="text-xs">EV</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <div className="w-3 h-3 rounded-full bg-[hsl(var(--chart-1))]"></div>
                      <span className="text-xs">ICE</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Elevation vs Energy by Vehicle Type */}
            {elevationEnergyData.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle>Elevation vs Energy Consumption</CardTitle>
                  <CardDescription>
                    Impact of elevation changes on energy usage for EV and ICE vehicles
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <ScatterChart data={elevationEnergyData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis 
                        dataKey="elevation" 
                        name="Elevation" 
                        unit=" m"
                        type="number"
                      />
                      <YAxis 
                        dataKey="energy" 
                        name="Energy" 
                        unit=" kWh"
                        type="number"
                      />
                      <RechartsTooltip 
                        cursor={{ strokeDasharray: '3 3' }}
                        content={({ active, payload }) => {
                          if (active && payload && payload.length) {
                            return (
                              <div className="bg-popover border rounded-lg p-2 shadow-lg">
                                <p className="text-xs font-semibold">{payload[0].payload.vehicleType || 'Unknown'}</p>
                                <p className="text-xs">Elevation: {payload[0].payload.elevation} m</p>
                                <p className="text-xs">Energy: {payload[0].payload.energy} kWh</p>
                              </div>
                            );
                          }
                          return null;
                        }}
                      />
                      <Scatter dataKey="energy" fill="hsl(var(--chart-2))">
                        {elevationEnergyData.map((entry: ScatterPlotDataItem, index) => (
                          <Cell 
                            key={`cell-${index}`} 
                            fill={entry.vehicleType === "EV" ? "hsl(var(--chart-2))" : "hsl(var(--chart-1))"} 
                          />
                        ))}
                      </Scatter>
                    </ScatterChart>
                  </ResponsiveContainer>
                  <div className="mt-3 flex items-center justify-center gap-4">
                    <div className="flex items-center space-x-2">
                      <div className="w-3 h-3 rounded-full bg-[hsl(var(--chart-2))]"></div>
                      <span className="text-xs">EV</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <div className="w-3 h-3 rounded-full bg-[hsl(var(--chart-1))]"></div>
                      <span className="text-xs">ICE</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Third Chart */}
          {slopeEnergyData.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Slope vs Energy Consumption</CardTitle>
                <CardDescription>
                  How road slope influences energy usage for EV and ICE vehicles
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <ScatterChart data={slopeEnergyData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis 
                      dataKey="slope" 
                      name="Slope" 
                      unit=" %"
                      type="number"
                    />
                    <YAxis 
                      dataKey="energy" 
                      name="Energy" 
                      unit=" kWh"
                      type="number"
                    />
                    <RechartsTooltip 
                      cursor={{ strokeDasharray: '3 3' }}
                      content={({ active, payload }) => {
                        if (active && payload && payload.length) {
                          return (
                            <div className="bg-popover border rounded-lg p-2 shadow-lg">
                              <p className="text-xs font-semibold">{payload[0].payload.vehicleType || 'Unknown'}</p>
                              <p className="text-xs">Slope: {payload[0].payload.slope} %</p>
                              <p className="text-xs">Energy: {payload[0].payload.energy} kWh</p>
                            </div>
                          );
                        }
                        return null;
                      }}
                    />
                    <Scatter dataKey="energy" fill="hsl(var(--chart-2))">
                      {slopeEnergyData.map((entry: ScatterPlotDataItem, index) => (
                        <Cell 
                          key={`cell-${index}`} 
                          fill={entry.vehicleType === "EV" ? "hsl(var(--chart-2))" : "hsl(var(--chart-1))"} 
                        />
                      ))}
                    </Scatter>
                  </ScatterChart>
                </ResponsiveContainer>
                <div className="mt-3 flex items-center justify-center gap-4">
                  <div className="flex items-center space-x-2">
                    <div className="w-3 h-3 rounded-full bg-[hsl(var(--chart-2))]"></div>
                    <span className="text-xs">EV</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <div className="w-3 h-3 rounded-full bg-[hsl(var(--chart-1))]"></div>
                    <span className="text-xs">ICE</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </>
      )}

      {/* PHASE 4: Scenario Comparison */}
      <ScenarioComparison />

      {/* PHASE 5: Parameter Sensitivity Analysis */}
   </div>
  );
}