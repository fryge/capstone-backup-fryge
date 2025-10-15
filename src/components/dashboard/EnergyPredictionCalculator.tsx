import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Slider } from "@/components/ui/slider";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Calculator, TrendingUp, Zap, AlertCircle } from "lucide-react";

interface PredictionResult {
  predicted_energy_kwh: number;
  confidence_interval_lower: number;
  confidence_interval_upper: number;
  fleet_average: number;
  similar_routes_average: number;
  percentile: number;
}

export function EnergyPredictionCalculator() {
  const [distance, setDistance] = useState<string>("");
  const [elevation, setElevation] = useState<string>("");
  const [slope, setSlope] = useState<string>("");
  const [highwayPct, setHighwayPct] = useState<number>(0);
  const [urbanPct, setUrbanPct] = useState<number>(0);
  const [ruralPct, setRuralPct] = useState<number>(0);
  const [mountainPct, setMountainPct] = useState<number>(0);
  const [selectedRoadType, setSelectedRoadType] = useState<string>("custom");
  const [vehicleType, setVehicleType] = useState<string>("");
  const [prediction, setPrediction] = useState<PredictionResult | null>(null);
  const [isCalculating, setIsCalculating] = useState(false);

  // Calculate total percentage for road types
  const totalRoadPct = highwayPct + urbanPct + ruralPct + mountainPct;
  const isRoadTypeValid = totalRoadPct === 100;

  const handleRoadTypeSelect = (type: string) => {
    setSelectedRoadType(type);
    if (type === "highway") {
      setHighwayPct(100);
      setUrbanPct(0);
      setRuralPct(0);
      setMountainPct(0);
    } else if (type === "urban") {
      setHighwayPct(0);
      setUrbanPct(100);
      setRuralPct(0);
      setMountainPct(0);
    } else if (type === "rural") {
      setHighwayPct(0);
      setUrbanPct(0);
      setRuralPct(100);
      setMountainPct(0);
    } else if (type === "mountain") {
      setHighwayPct(0);
      setUrbanPct(0);
      setRuralPct(0);
      setMountainPct(100);
    }
    // "custom" doesn't change slider values
  };

  const handleSliderChange = (sliderType: string, value: number) => {
    // Auto-switch to custom when user manually adjusts sliders
    if (selectedRoadType !== "custom") {
      setSelectedRoadType("custom");
    }
    
    if (sliderType === "highway") setHighwayPct(value);
    else if (sliderType === "urban") setUrbanPct(value);
    else if (sliderType === "rural") setRuralPct(value);
    else if (sliderType === "mountain") setMountainPct(value);
  };

  const handleCalculate = () => {
    // Simulate calculation
    setIsCalculating(true);
    
    setTimeout(() => {
      // Simple prediction formula based on correlations
      const distanceKm = parseFloat(distance) || 0;
      const elevationM = parseFloat(elevation) || 0;
      const slopePercent = parseFloat(slope) || 0;
      
      // Weighted formula: elevation (0.82), slope (0.76), distance (0.68)
      const baseEnergy = 
        (distanceKm * 0.68) + 
        (elevationM * 0.082) + 
        (slopePercent * 1.52);
      
      // Multi-road type adjustment (weighted average)
      const roadMultiplier = 
        (highwayPct / 100 * 0.9) + 
        (urbanPct / 100 * 1.0) + 
        (ruralPct / 100 * 1.05) + 
        (mountainPct / 100 * 1.15);
      
      // Vehicle type adjustment
      const vehicleMultiplier = vehicleType === "EV" ? 0.95 : 1.05;
      
      const predictedEnergy = baseEnergy * roadMultiplier * vehicleMultiplier;
      const margin = predictedEnergy * 0.12; // 95% confidence interval
      
      setPrediction({
        predicted_energy_kwh: predictedEnergy,
        confidence_interval_lower: predictedEnergy - margin,
        confidence_interval_upper: predictedEnergy + margin,
        fleet_average: 28.5,
        similar_routes_average: predictedEnergy * 0.95,
        percentile: Math.min(95, Math.max(5, 50 + ((28.5 - predictedEnergy) / 28.5) * 50)),
      });
      
      setIsCalculating(false);
    }, 800);
  };

  const isFormValid = distance && elevation && slope && isRoadTypeValid && vehicleType;

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <Calculator className="h-5 w-5 text-primary" />
          <CardTitle>Interactive Energy Prediction Calculator</CardTitle>
        </div>
        <CardDescription>
          Enter route parameters to get real-time energy consumption predictions
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Input Form */}
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="distance">Distance (km)</Label>
              <Input
                id="distance"
                type="number"
                placeholder="e.g., 25.5"
                value={distance}
                onChange={(e) => setDistance(e.target.value)}
                min="0"
                step="0.1"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="elevation">Elevation Gain (m)</Label>
              <Input
                id="elevation"
                type="number"
                placeholder="e.g., 250"
                value={elevation}
                onChange={(e) => setElevation(e.target.value)}
                min="0"
                step="1"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="slope">Average Slope (%)</Label>
              <Input
                id="slope"
                type="number"
                placeholder="e.g., 5.5"
                value={slope}
                onChange={(e) => setSlope(e.target.value)}
                min="0"
                step="0.1"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="roadTypeQuick">Road Type</Label>
              <Select value={selectedRoadType} onValueChange={handleRoadTypeSelect}>
                <SelectTrigger id="roadTypeQuick">
                  <SelectValue placeholder="Select road type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="custom">Custom Mix</SelectItem>
                  <SelectItem value="highway">Highway (100%)</SelectItem>
                  <SelectItem value="urban">Urban (100%)</SelectItem>
                  <SelectItem value="rural">Rural (100%)</SelectItem>
                  <SelectItem value="mountain">Mountain (100%)</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                Quick select for single road type or choose "Custom Mix" to adjust sliders below
              </p>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label>Road Type Mix</Label>
                <Badge variant={isRoadTypeValid ? "default" : "destructive"} className="text-xs">
                  {totalRoadPct}%
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground">
                Adjust percentages to match your route's terrain mix (must total 100%)
              </p>
              
              <div className="space-y-4 p-4 bg-muted/30 rounded-lg">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="highway" className="text-sm">Highway</Label>
                    <span className="text-sm font-mono font-semibold">{highwayPct}%</span>
                  </div>
                  <Slider
                    id="highway"
                    value={[highwayPct]}
                    onValueChange={(value) => handleSliderChange("highway", value[0])}
                    max={100}
                    step={5}
                    className="w-full"
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="urban" className="text-sm">Urban</Label>
                    <span className="text-sm font-mono font-semibold">{urbanPct}%</span>
                  </div>
                  <Slider
                    id="urban"
                    value={[urbanPct]}
                    onValueChange={(value) => handleSliderChange("urban", value[0])}
                    max={100}
                    step={5}
                    className="w-full"
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="rural" className="text-sm">Rural</Label>
                    <span className="text-sm font-mono font-semibold">{ruralPct}%</span>
                  </div>
                  <Slider
                    id="rural"
                    value={[ruralPct]}
                    onValueChange={(value) => handleSliderChange("rural", value[0])}
                    max={100}
                    step={5}
                    className="w-full"
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="mountain" className="text-sm">Mountain</Label>
                    <span className="text-sm font-mono font-semibold">{mountainPct}%</span>
                  </div>
                  <Slider
                    id="mountain"
                    value={[mountainPct]}
                    onValueChange={(value) => handleSliderChange("mountain", value[0])}
                    max={100}
                    step={5}
                    className="w-full"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="vehicleType">Vehicle Type</Label>
              <Select value={vehicleType} onValueChange={setVehicleType}>
                <SelectTrigger id="vehicleType">
                  <SelectValue placeholder="Select vehicle type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="EV">Electric Vehicle (EV)</SelectItem>
                  <SelectItem value="ICE">Internal Combustion (ICE)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <Button 
              onClick={handleCalculate} 
              disabled={!isFormValid || isCalculating}
              className="w-full"
              size="lg"
            >
              <Calculator className="h-4 w-4 mr-2" />
              {isCalculating ? "Calculating..." : "Calculate Prediction"}
            </Button>
          </div>

          {/* Prediction Results */}
          <div className="space-y-4">
            {prediction ? (
              <>
                {/* Main Prediction */}
                <div className="p-6 bg-primary/5 border-2 border-primary rounded-lg text-center">
                  <p className="text-sm text-muted-foreground mb-2">Predicted Energy Consumption</p>
                  <p className="text-5xl font-bold text-primary mb-2">
                    {prediction.predicted_energy_kwh.toFixed(1)}
                  </p>
                  <p className="text-lg text-muted-foreground">kWh</p>
                  <Badge variant="outline" className="mt-3 bg-primary/10 border-primary/30">
                    <Zap className="h-3 w-3 mr-1" />
                    95% Confidence Interval
                  </Badge>
                  <p className="text-sm mt-2 text-muted-foreground">
                    {prediction.confidence_interval_lower.toFixed(1)} - {prediction.confidence_interval_upper.toFixed(1)} kWh
                  </p>
                </div>

                {/* Comparison Metrics */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-4 bg-muted/30 rounded-lg border">
                    <p className="text-xs text-muted-foreground mb-1">Fleet Average</p>
                    <p className="text-2xl font-bold">{prediction.fleet_average.toFixed(1)}</p>
                    <p className="text-xs text-muted-foreground">kWh</p>
                    <Badge 
                      variant={prediction.predicted_energy_kwh < prediction.fleet_average ? "default" : "secondary"}
                      className={`mt-2 text-xs ${
                        prediction.predicted_energy_kwh < prediction.fleet_average 
                          ? "bg-success text-success-foreground" 
                          : "bg-warning text-warning-foreground"
                      }`}
                    >
                      {prediction.predicted_energy_kwh < prediction.fleet_average ? (
                        <>
                          <TrendingUp className="h-3 w-3 mr-1" />
                          {((1 - prediction.predicted_energy_kwh / prediction.fleet_average) * 100).toFixed(0)}% better
                        </>
                      ) : (
                        <>
                          <AlertCircle className="h-3 w-3 mr-1" />
                          {((prediction.predicted_energy_kwh / prediction.fleet_average - 1) * 100).toFixed(0)}% higher
                        </>
                      )}
                    </Badge>
                  </div>

                  <div className="p-4 bg-muted/30 rounded-lg border">
                    <p className="text-xs text-muted-foreground mb-1">Similar Routes</p>
                    <p className="text-2xl font-bold">{prediction.similar_routes_average.toFixed(1)}</p>
                    <p className="text-xs text-muted-foreground">kWh avg</p>
                    <Badge variant="outline" className="mt-2 text-xs">
                      {prediction.percentile.toFixed(0)}th percentile
                    </Badge>
                  </div>
                </div>

                {/* Insights */}
                <div className="p-4 bg-success/10 border border-success/20 rounded-lg">
                  <p className="text-xs font-semibold text-success mb-2">💡 Prediction Insight</p>
                  <p className="text-xs text-muted-foreground">
                    {prediction.predicted_energy_kwh < prediction.fleet_average
                      ? "This route is more energy-efficient than your fleet average. Consider using it for cost optimization."
                      : "This route requires more energy than average. Consider route optimization or timing adjustments."}
                  </p>
                </div>
              </>
            ) : (
              <div className="h-full flex items-center justify-center p-8 bg-muted/20 rounded-lg border-2 border-dashed">
                <div className="text-center">
                  <Calculator className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
                  <p className="text-sm text-muted-foreground">
                    Fill in the route parameters and click Calculate to see predictions
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
