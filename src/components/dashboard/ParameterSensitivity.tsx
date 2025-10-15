import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sliders, TrendingUp, TrendingDown } from "lucide-react";

export function ParameterSensitivity() {
  const [distance, setDistance] = useState([20]);
  const [elevation, setElevation] = useState([200]);
  const [slope, setSlope] = useState([5]);
  const [roadType, setRoadType] = useState("Highway");

  // Calculate energy based on parameters
  const calculateEnergy = () => {
    const baseEnergy = (distance[0] * 0.68) + (elevation[0] * 0.082) + (slope[0] * 1.52);
    const roadMultiplier = roadType === "Highway" ? 0.9 : 
                          roadType === "Urban" ? 1.0 : 
                          roadType === "Rural" ? 1.05 : 1.15;
    return baseEnergy * roadMultiplier;
  };

  const currentEnergy = calculateEnergy();
  const baselineEnergy = 28.5; // Fleet average

  // Calculate impact when each parameter changes
  const distanceImpact = ((distance[0] - 20) * 0.68 * 0.9).toFixed(1);
  const elevationImpact = ((elevation[0] - 200) * 0.082 * 0.9).toFixed(1);
  const slopeImpact = ((slope[0] - 5) * 1.52 * 0.9).toFixed(1);

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <Sliders className="h-5 w-5 text-primary" />
          <CardTitle>Parameter Sensitivity Analysis</CardTitle>
        </div>
        <CardDescription>
          Adjust route parameters to see real-time impact on energy predictions
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Parameter Controls */}
          <div className="lg:col-span-2 space-y-6">
            {/* Distance Slider */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label>Distance: {distance[0]} km</Label>
                {parseFloat(distanceImpact) !== 0 && (
                  <Badge variant="outline" className={`text-xs ${
                    parseFloat(distanceImpact) > 0 ? "text-destructive" : "text-success"
                  }`}>
                    {parseFloat(distanceImpact) > 0 ? "+" : ""}{distanceImpact} kWh
                  </Badge>
                )}
              </div>
              <Slider
                value={distance}
                onValueChange={setDistance}
                min={5}
                max={50}
                step={1}
                className="w-full"
              />
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>5 km</span>
                <span>50 km</span>
              </div>
            </div>

            {/* Elevation Slider */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label>Elevation Gain: {elevation[0]} m</Label>
                {parseFloat(elevationImpact) !== 0 && (
                  <Badge variant="outline" className={`text-xs ${
                    parseFloat(elevationImpact) > 0 ? "text-destructive" : "text-success"
                  }`}>
                    {parseFloat(elevationImpact) > 0 ? "+" : ""}{elevationImpact} kWh
                  </Badge>
                )}
              </div>
              <Slider
                value={elevation}
                onValueChange={setElevation}
                min={0}
                max={500}
                step={10}
                className="w-full"
              />
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>0 m (Flat)</span>
                <span>500 m (Very Steep)</span>
              </div>
            </div>

            {/* Slope Slider */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label>Average Slope: {slope[0]}%</Label>
                {parseFloat(slopeImpact) !== 0 && (
                  <Badge variant="outline" className={`text-xs ${
                    parseFloat(slopeImpact) > 0 ? "text-destructive" : "text-success"
                  }`}>
                    {parseFloat(slopeImpact) > 0 ? "+" : ""}{slopeImpact} kWh
                  </Badge>
                )}
              </div>
              <Slider
                value={slope}
                onValueChange={setSlope}
                min={0}
                max={15}
                step={0.5}
                className="w-full"
              />
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>0% (Flat)</span>
                <span>15% (Steep)</span>
              </div>
            </div>

            {/* Road Type Selector */}
            <div className="space-y-2">
              <Label>Road Type</Label>
              <Select value={roadType} onValueChange={setRoadType}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Highway">Highway (-10% energy)</SelectItem>
                  <SelectItem value="Urban">Urban (baseline)</SelectItem>
                  <SelectItem value="Rural">Rural (+5% energy)</SelectItem>
                  <SelectItem value="Mountain">Mountain (+15% energy)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Live Results Panel */}
          <div className="space-y-4">
            {/* Current Prediction */}
            <div className="p-5 bg-primary/5 border-2 border-primary rounded-lg text-center">
              <p className="text-xs text-muted-foreground mb-2">Current Prediction</p>
              <p className="text-4xl font-bold text-primary">{currentEnergy.toFixed(1)}</p>
              <p className="text-sm text-muted-foreground">kWh</p>
            </div>

            {/* vs Baseline */}
            <div className={`p-4 rounded-lg border ${
              currentEnergy < baselineEnergy 
                ? "bg-success/10 border-success/20" 
                : "bg-destructive/10 border-destructive/20"
            }`}>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-muted-foreground mb-1">vs Fleet Average</p>
                  <p className={`text-2xl font-bold ${
                    currentEnergy < baselineEnergy ? "text-success" : "text-destructive"
                  }`}>
                    {currentEnergy < baselineEnergy ? (
                      <span className="flex items-center gap-1">
                        <TrendingDown className="h-5 w-5" />
                        -{(baselineEnergy - currentEnergy).toFixed(1)}
                      </span>
                    ) : (
                      <span className="flex items-center gap-1">
                        <TrendingUp className="h-5 w-5" />
                        +{(currentEnergy - baselineEnergy).toFixed(1)}
                      </span>
                    )}
                  </p>
                  <p className="text-xs text-muted-foreground">kWh difference</p>
                </div>
                <Badge variant={currentEnergy < baselineEnergy ? "default" : "destructive"}
                  className={currentEnergy < baselineEnergy 
                    ? "bg-success text-success-foreground" 
                    : "bg-destructive text-destructive-foreground"
                  }
                >
                  {((currentEnergy / baselineEnergy - 1) * 100).toFixed(0)}%
                </Badge>
              </div>
            </div>

            {/* Parameter Impact Summary */}
            <div className="p-4 bg-muted/30 rounded-lg border">
              <p className="text-xs font-semibold mb-3">Impact Breakdown</p>
              <div className="space-y-2">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-muted-foreground">Distance Impact:</span>
                  <span className={`font-mono font-semibold ${
                    parseFloat(distanceImpact) > 0 ? "text-destructive" : "text-success"
                  }`}>
                    {parseFloat(distanceImpact) > 0 ? "+" : ""}{distanceImpact} kWh
                  </span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-muted-foreground">Elevation Impact:</span>
                  <span className={`font-mono font-semibold ${
                    parseFloat(elevationImpact) > 0 ? "text-destructive" : "text-success"
                  }`}>
                    {parseFloat(elevationImpact) > 0 ? "+" : ""}{elevationImpact} kWh
                  </span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-muted-foreground">Slope Impact:</span>
                  <span className={`font-mono font-semibold ${
                    parseFloat(slopeImpact) > 0 ? "text-destructive" : "text-success"
                  }`}>
                    {parseFloat(slopeImpact) > 0 ? "+" : ""}{slopeImpact} kWh
                  </span>
                </div>
              </div>
            </div>

            {/* Insight */}
            <div className="p-3 bg-warning/10 border border-warning/20 rounded-lg">
              <p className="text-xs font-semibold text-warning mb-1">💡 Insight</p>
              <p className="text-xs text-muted-foreground">
                {elevation[0] > 300 
                  ? "High elevation gain is the primary energy driver. Consider flatter routes."
                  : slope[0] > 8
                  ? "Steep slopes significantly impact energy. Look for gradual inclines."
                  : distance[0] > 35
                  ? "Long distance contributes to higher energy. Shorter routes may be more efficient."
                  : roadType === "Mountain"
                  ? "Mountain roads increase energy use. Highway routes are more efficient."
                  : "Current parameters show efficient energy profile. Well optimized!"}
              </p>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
