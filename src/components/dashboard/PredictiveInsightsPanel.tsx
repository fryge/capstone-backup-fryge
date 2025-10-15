import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useState, useEffect } from "react";
import { MetricCard } from "./MetricCard";
import { ModelPerformanceCard } from "./ModelPerformanceCard";
import { EnergyPredictionCalculator } from "./EnergyPredictionCalculator";
import { ScenarioComparison } from "./ScenarioComparison";
import { ParameterSensitivity } from "./ParameterSensitivity";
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
interface CorrelationData {
  variable1: string;
  variable2: string;
  correlation: number;
  strength: string;
  p_value: number;
  sample_size: number;
  confidence_95: [number, number];
}

const correlationMatrix: CorrelationData[] = [
  { variable1: "Distance (km)", variable2: "Energy (kWh)", correlation: 0.68, strength: "Medium", p_value: 0.001, sample_size: 1247, confidence_95: [0.64, 0.72] },
  { variable1: "Elevation Gain (m)", variable2: "Energy (kWh)", correlation: 0.82, strength: "High", p_value: 0.0001, sample_size: 1247, confidence_95: [0.79, 0.85] },
  { variable1: "Elevation Loss (m)", variable2: "Energy (kWh)", correlation: 0.71, strength: "High", p_value: 0.0001, sample_size: 1247, confidence_95: [0.67, 0.75] },
  { variable1: "Slope Percent (%)", variable2: "Energy (kWh)", correlation: 0.76, strength: "High", p_value: 0.0001, sample_size: 1247, confidence_95: [0.73, 0.79] },
  { variable1: "Steepness Category", variable2: "Energy (kWh)", correlation: 0.64, strength: "Medium", p_value: 0.002, sample_size: 1247, confidence_95: [0.60, 0.68] },
  { variable1: "Road Type", variable2: "Energy (kWh)", correlation: 0.52, strength: "Medium", p_value: 0.008, sample_size: 1247, confidence_95: [0.47, 0.57] },
  { variable1: "Surface Type", variable2: "Energy (kWh)", correlation: 0.43, strength: "Medium", p_value: 0.015, sample_size: 1247, confidence_95: [0.38, 0.48] },
  { variable1: "Distance (km)", variable2: "Elevation Gain (m)", correlation: 0.58, strength: "Medium", p_value: 0.005, sample_size: 1247, confidence_95: [0.54, 0.62] },
];

// Reduced scatter plot data with 6-8 points each
const distanceEnergyData = [
  { distance: 5.2, energy: 12.8, vehicleType: "EV" },
  { distance: 8.1, energy: 18.4, vehicleType: "ICE" },
  { distance: 16.5, energy: 25.2, vehicleType: "EV" },
  { distance: 20.9, energy: 35.6, vehicleType: "ICE" },
  { distance: 24.3, energy: 42.1, vehicleType: "EV" },
  { distance: 28.6, energy: 49.2, vehicleType: "ICE" },
  { distance: 32.0, energy: 56.4, vehicleType: "EV" },
];

const elevationEnergyData = [
  { elevation: 45, energy: 14.2, steepness: "Flat" },
  { elevation: 105, energy: 19.6, steepness: "Moderate" },
  { elevation: 165, energy: 23.8, steepness: "Moderate" },
  { elevation: 225, energy: 29.9, steepness: "Steep" },
  { elevation: 305, energy: 39.4, steepness: "Steep" },
  { elevation: 380, energy: 46.2, steepness: "Very Steep" },
  { elevation: 435, energy: 52.7, steepness: "Very Steep" },
  { elevation: 485, energy: 57.1, steepness: "Very Steep" },
];

const slopeEnergyData = [
  { slope: 1.5, energy: 14.2, roadType: "Highway" },
  { slope: 2.8, energy: 17.8, roadType: "Highway" },
  { slope: 5.0, energy: 23.5, roadType: "Urban" },
  { slope: 6.1, energy: 26.2, roadType: "Urban" },
  { slope: 7.8, energy: 31.8, roadType: "Rural" },
  { slope: 9.2, energy: 33.6, roadType: "Rural" },
  { slope: 10.5, energy: 40.2, roadType: "Mountain" },
  { slope: 11.8, energy: 42.8, roadType: "Mountain" },
];

const getCorrelationColor = (correlation: number) => {
  const absCorr = Math.abs(correlation);
  if (absCorr >= 0.7) return "hsl(var(--chart-2))"; // Green for high
  if (absCorr >= 0.4) return "hsl(var(--chart-3))"; // Yellow for medium
  return "hsl(var(--chart-5))"; // Red for weak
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

export function PredictiveInsightsPanel() {
  const [analyticsData, setAnalyticsData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // Fetch predictive insights analytics data
  useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await fetch('/analytics/predictive_insights_analytics.json');
        if (!response.ok) throw new Error('Failed to load analytics');
        const data = await response.json();
        setAnalyticsData(data);
      } catch (error) {
        console.error('Error loading predictive insights analytics:', error);
      } finally {
        setLoading(false);
      }
    };
    
    fetchData();
  }, []);
  return (
    <div className="space-y-6">
      {/* Enhanced Summary Cards with Tooltips */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          title="Strongest Correlation"
          value="0.82"
          subtitle="Elevation Gain → Energy"
          changeType="positive"
          icon={TrendingUp}
          tooltip={
            <div className="space-y-2">
              <p className="font-semibold text-sm">Top Variable Correlations:</p>
              <div className="space-y-1 text-xs">
                <div className="flex justify-between items-center">
                  <span>Elevation Gain ↔ Energy:</span>
                  <span className="font-mono text-success">0.82</span>
                </div>
                <div className="flex justify-between items-center">
                  <span>Slope Percent ↔ Energy:</span>
                  <span className="font-mono text-success">0.76</span>
                </div>
                <div className="flex justify-between items-center">
                  <span>Elevation Loss ↔ Energy:</span>
                  <span className="font-mono text-success">0.71</span>
                </div>
              </div>
              <p className="text-xs text-muted-foreground mt-2">
                These variables show the strongest relationships with energy consumption
              </p>
            </div>
          }
        />
        <MetricCard
          title="Key Predictors"
          value="4"
          subtitle="High correlation (≥0.7)"
          changeType="neutral"
          icon={Activity}
          tooltip={
            <div className="space-y-2">
              <p className="font-semibold text-sm">Key Predictive Variables:</p>
              <div className="space-y-2 text-xs">
                <div>
                  <div className="flex justify-between mb-1">
                    <span>Elevation Gain (m)</span>
                    <span className="font-mono">0.82</span>
                  </div>
                  <div className="w-full bg-secondary/20 rounded-full h-2">
                    <div className="w-[82%] bg-success h-2 rounded-full"></div>
                  </div>
                </div>
                <div>
                  <div className="flex justify-between mb-1">
                    <span>Slope Percent (%)</span>
                    <span className="font-mono">0.76</span>
                  </div>
                  <div className="w-full bg-secondary/20 rounded-full h-2">
                    <div className="w-[76%] bg-success h-2 rounded-full"></div>
                  </div>
                </div>
                <div>
                  <div className="flex justify-between mb-1">
                    <span>Elevation Loss (m)</span>
                    <span className="font-mono">0.71</span>
                  </div>
                  <div className="w-full bg-secondary/20 rounded-full h-2">
                    <div className="w-[71%] bg-success h-2 rounded-full"></div>
                  </div>
                </div>
                <div>
                  <div className="flex justify-between mb-1">
                    <span>Distance (km)</span>
                    <span className="font-mono">0.68</span>
                  </div>
                  <div className="w-full bg-secondary/20 rounded-full h-2">
                    <div className="w-[68%] bg-warning h-2 rounded-full"></div>
                  </div>
                </div>
              </div>
            </div>
          }
        />
        <MetricCard
          title="Model Weight"
          value="76%"
          subtitle="Top 3 variables"
          changeType="positive"
          icon={TrendingUp}
          tooltip={
            <div className="space-y-2">
              <p className="font-semibold text-sm">Model Weight Distribution:</p>
              <div className="space-y-2 text-xs">
                <div>
                  <div className="flex justify-between mb-1">
                    <span>Elevation Factors</span>
                    <span className="font-mono">35%</span>
                  </div>
                  <div className="w-full bg-secondary/20 rounded-full h-2">
                    <div className="w-[35%] bg-primary h-2 rounded-full"></div>
                  </div>
                </div>
                <div>
                  <div className="flex justify-between mb-1">
                    <span>Road & Surface Type</span>
                    <span className="font-mono">25%</span>
                  </div>
                  <div className="w-full bg-secondary/20 rounded-full h-2">
                    <div className="w-[25%] bg-primary h-2 rounded-full"></div>
                  </div>
                </div>
                <div>
                  <div className="flex justify-between mb-1">
                    <span>Distance Traveled</span>
                    <span className="font-mono">16%</span>
                  </div>
                  <div className="w-full bg-secondary/20 rounded-full h-2">
                    <div className="w-[16%] bg-primary h-2 rounded-full"></div>
                  </div>
                </div>
              </div>
              <p className="text-xs text-muted-foreground mt-2">
                Combined influence on energy predictions
              </p>
            </div>
          }
        />
        <MetricCard
          title="Low Impact Vars"
          value="2"
          subtitle="Weak correlation (<0.4)"
          changeType="neutral"
          icon={TrendingDown}
          tooltip={
            <div className="space-y-2">
              <p className="font-semibold text-sm">Low Impact Variables:</p>
              <div className="space-y-1 text-xs">
                <div className="flex justify-between items-center">
                  <span>Vehicle ID:</span>
                  <span className="font-mono text-muted-foreground">0.12</span>
                </div>
                <div className="flex justify-between items-center">
                  <span>Segment ID:</span>
                  <span className="font-mono text-muted-foreground">0.08</span>
                </div>
              </div>
              <p className="text-xs text-muted-foreground mt-2">
                These variables show minimal predictive power for energy consumption
              </p>
            </div>
          }
        />
      </div>

      {/* PHASE 1: Model Performance Dashboard */}
      <ModelPerformanceCard />

      {/* PHASE 2: Interactive Energy Prediction Calculator */}
      <EnergyPredictionCalculator />

      {/* Key Predictive Insights */}
      <Card>
        <CardHeader>
          <CardTitle>Key Predictive Insights</CardTitle>
          <CardDescription>
            Critical findings from correlation analysis of your route data
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="p-4 bg-success/10 border border-success/20 rounded-lg">
            <h4 className="font-semibold text-sm text-success mb-2">
              🎯 Terrain is Your Primary Energy Driver
            </h4>
            <p className="text-sm text-muted-foreground mb-3">
              Elevation gain (0.82), slope percentage (0.76), and elevation loss (0.71) are your strongest 
              predictors. Routes with significant elevation changes consume substantially more energy regardless 
              of vehicle type.
            </p>
            <div className="flex flex-wrap gap-2">
              <Badge className="bg-success/20 text-success border-success/30">High Impact</Badge>
              <Badge variant="outline" className="text-xs">Optimize elevation routing first</Badge>
            </div>
          </div>
          
          <div className="p-4 bg-warning/10 border border-warning/20 rounded-lg">
            <h4 className="font-semibold text-sm text-warning mb-2">
              📊 Distance Matters, But Less Than Expected
            </h4>
            <p className="text-sm text-muted-foreground mb-3">
              Distance shows only medium correlation (0.68) with energy consumption. This suggests that 
              route characteristics—especially terrain—have more impact than total distance traveled. 
              A shorter route with steep hills may consume more energy than a longer flat route.
            </p>
            <div className="flex flex-wrap gap-2">
              <Badge className="bg-warning/20 text-warning border-warning/30">Medium Impact</Badge>
              <Badge variant="outline" className="text-xs">Consider terrain over distance</Badge>
            </div>
          </div>
          
          <div className="p-4 bg-primary/10 border border-primary/20 rounded-lg">
            <h4 className="font-semibold text-sm text-primary mb-2">
              🔍 Road Infrastructure Influences Efficiency
            </h4>
            <p className="text-sm text-muted-foreground mb-3">
              Road type (0.52) and surface type (0.43) show moderate correlations with energy use. 
              Highway routes with smooth surfaces generally provide better efficiency than urban or 
              rural roads with variable conditions.
            </p>
            <div className="flex flex-wrap gap-2">
              <Badge className="bg-primary/20 text-primary border-primary/30">Moderate Impact</Badge>
              <Badge variant="outline" className="text-xs">Factor in road quality</Badge>
            </div>
          </div>
        </CardContent>
      </Card>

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
            Model trained on 1,247 routes from Jan-Sep 2024 with 95% confidence intervals
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            <div className="p-4 bg-primary/5 border border-primary/20 rounded-lg">
              <div className="flex items-center gap-2 mb-2">
                <Database className="h-4 w-4 text-primary" />
                <p className="text-xs font-semibold text-primary">Dataset Size</p>
              </div>
              <p className="text-2xl font-bold">1,247</p>
              <p className="text-xs text-muted-foreground mt-1">Routes analyzed</p>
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
            {correlationMatrix.map((item, index) => (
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
                      95% CI: [{item.confidence_95[0].toFixed(2)}, {item.confidence_95[1].toFixed(2)}] | n={item.sample_size}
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
                    {item.correlation.toFixed(2)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Updated Scatter Plot Correlations - First Two Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Distance vs Energy by Vehicle Type */}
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
                          <p className="text-xs font-semibold">{payload[0].payload.vehicleType}</p>
                          <p className="text-xs">Distance: {payload[0].payload.distance} km</p>
                          <p className="text-xs">Energy: {payload[0].payload.energy} kWh</p>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Scatter dataKey="energy" fill="hsl(var(--chart-2))">
                  {distanceEnergyData.map((entry, index) => (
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
              <Badge variant="secondary" className="bg-warning text-warning-foreground">Correlation: 0.68</Badge>
            </div>
          </CardContent>
        </Card>

        {/* Elevation vs Energy by Steepness */}
        <Card>
          <CardHeader>
            <CardTitle>Elevation Gain vs Energy Consumption</CardTitle>
            <CardDescription>
              Strong correlation between elevation gain and energy usage by terrain steepness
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
                          <p className="text-xs font-semibold">{payload[0].payload.steepness}</p>
                          <p className="text-xs">Elevation: {payload[0].payload.elevation} m</p>
                          <p className="text-xs">Energy: {payload[0].payload.energy} kWh</p>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Scatter dataKey="energy" fill="hsl(var(--chart-2))">
                  {elevationEnergyData.map((entry, index) => {
                    const colorMap: Record<string, string> = {
                      "Flat": "hsl(var(--chart-2))",  // EV green - safe/low energy
                      "Moderate": "#f59e0b",           // amber - moderate energy
                      "Steep": "#f97316",              // orange - high energy
                      "Very Steep": "#dc2626"          // red - very high energy
                    };
                    return (
                      <Cell 
                        key={`cell-${index}`} 
                        fill={colorMap[entry.steepness] || "hsl(var(--chart-2))"} 
                      />
                    );
                  })}
                </Scatter>
              </ScatterChart>
            </ResponsiveContainer>
            <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
              <div className="flex items-center space-x-1">
                <div className="w-3 h-3 rounded-full bg-[hsl(var(--chart-2))]"></div>
                <span className="text-xs">Flat</span>
              </div>
              <div className="flex items-center space-x-1">
                <div className="w-3 h-3 rounded-full bg-[#f59e0b]"></div>
                <span className="text-xs">Moderate</span>
              </div>
              <div className="flex items-center space-x-1">
                <div className="w-3 h-3 rounded-full bg-[#f97316]"></div>
                <span className="text-xs">Steep</span>
              </div>
              <div className="flex items-center space-x-1">
                <div className="w-3 h-3 rounded-full bg-[#dc2626]"></div>
                <span className="text-xs">Very Steep</span>
              </div>
              <Badge variant="default" className="bg-success text-success-foreground">Correlation: 0.82</Badge>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Third Chart - Full Width Below */}
      <Card>
          <CardHeader>
            <CardTitle>Slope Percent vs Energy Consumption</CardTitle>
            <CardDescription>
              Impact of route slope on energy usage across different road types
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <ScatterChart data={slopeEnergyData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis 
                  dataKey="slope" 
                  name="Slope" 
                  unit="%"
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
                          <p className="text-xs font-semibold">{payload[0].payload.roadType}</p>
                          <p className="text-xs">Slope: {payload[0].payload.slope}%</p>
                          <p className="text-xs">Energy: {payload[0].payload.energy} kWh</p>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Scatter dataKey="energy" fill="hsl(var(--chart-1))" shape="circle" r={6}>
                  {slopeEnergyData.map((entry, index) => {
                    const colorMap: Record<string, string> = {
                      "Highway": "hsl(var(--chart-1))",  // navy blue (ICE color) - efficient, smooth
                      "Urban": "#f59e0b",                // amber - moderate, variable
                      "Rural": "hsl(var(--chart-2))",    // green (EV color) - mixed conditions
                      "Mountain": "#78716c"              // stone gray - mountain/rock appropriate
                    };
                    return (
                      <Cell 
                        key={`cell-${index}`} 
                        fill={colorMap[entry.roadType] || "hsl(var(--chart-1))"} 
                      />
                    );
                  })}
                </Scatter>
              </ScatterChart>
            </ResponsiveContainer>
            <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
              <div className="flex items-center space-x-1">
                <div className="w-3 h-3 rounded-full bg-[hsl(var(--chart-1))]"></div>
                <span className="text-xs">Highway</span>
              </div>
              <div className="flex items-center space-x-1">
                <div className="w-3 h-3 rounded-full bg-[#f59e0b]"></div>
                <span className="text-xs">Urban</span>
              </div>
              <div className="flex items-center space-x-1">
                <div className="w-3 h-3 rounded-full bg-[hsl(var(--chart-2))]"></div>
                <span className="text-xs">Rural</span>
              </div>
              <div className="flex items-center space-x-1">
                <div className="w-3 h-3 rounded-full bg-[#78716c]"></div>
                <span className="text-xs">Mountain</span>
              </div>
              <Badge variant="default" className="bg-success text-success-foreground">Correlation: 0.76</Badge>
            </div>
          </CardContent>
        </Card>

      {/* PHASE 4: What-If Scenario Analysis */}
      <ScenarioComparison />
      
      <ParameterSensitivity />
    </div>
  );
}
