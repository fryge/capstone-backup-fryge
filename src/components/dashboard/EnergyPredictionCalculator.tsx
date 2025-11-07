import { useState } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Slider } from "@/components/ui/slider";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Calculator, TrendingUp, TrendingDown, Zap, AlertCircle } from "lucide-react";

interface PredictionResult {
  predicted_energy_kwh: number;
  confidence_interval_lower: number;
  confidence_interval_upper: number;
  fleet_average: number;
  similar_routes_average: number;
  percentile: number;
}

// helpers
const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));

export function EnergyPredictionCalculator() {
  // Dual control state (tiny input beside label + slider)
  const [distanceVal, setDistanceVal] = useState<number>(20); // 5..50
  const [distanceText, setDistanceText] = useState<string>("20");

  const [elevationVal, setElevationVal] = useState<number>(200); // 0..500
  const [elevationText, setElevationText] = useState<string>("200");

  const [slopeVal, setSlopeVal] = useState<number>(5); // 0..15
  const [slopeText, setSlopeText] = useState<string>("5");

  // Road mix
  const [highwayPct, setHighwayPct] = useState<number>(25);
  const [urbanPct, setUrbanPct] = useState<number>(25);
  const [ruralPct, setRuralPct] = useState<number>(25);
  const [mountainPct, setMountainPct] = useState<number>(25);
  const [selectedRoadType, setSelectedRoadType] = useState<string>("custom");

  // Vehicle + results
  const [vehicleType, setVehicleType] = useState<string>("");
  const [prediction, setPrediction] = useState<PredictionResult | null>(null);
  const [isCalculating, setIsCalculating] = useState(false);

  const totalRoadPct = highwayPct + urbanPct + ruralPct + mountainPct;
  const isRoadTypeValid = totalRoadPct === 100;

  const handleRoadTypeSelect = (type: string) => {
    setSelectedRoadType(type);
    if (type === "highway")      { setHighwayPct(100); setUrbanPct(0);   setRuralPct(0);   setMountainPct(0); }
    else if (type === "urban")   { setHighwayPct(0);   setUrbanPct(100); setRuralPct(0);   setMountainPct(0); }
    else if (type === "rural")   { setHighwayPct(0);   setUrbanPct(0);   setRuralPct(100); setMountainPct(0); }
    else if (type === "mountain"){ setHighwayPct(0);   setUrbanPct(0);   setRuralPct(0);   setMountainPct(100); }
  };

  const handleSliderChange = (
    name: "highway" | "urban" | "rural" | "mountain",
    value: number
  ) => {
    if (name === "highway") setHighwayPct(value);
    if (name === "urban") setUrbanPct(value);
    if (name === "rural") setRuralPct(value);
    if (name === "mountain") setMountainPct(value);
    if (selectedRoadType !== "custom") setSelectedRoadType("custom");
  };

  // --- Calculation (always uses clamped values) ---
  const resolvedDistance = clamp(Number(distanceText) || distanceVal, 5, 50);
  const resolvedElevation = clamp(Number(elevationText) || elevationVal, 0, 500);
  const resolvedSlope = clamp(Number(slopeText) || slopeVal, 0, 15);

  const calculateEnergy = () => {
    const baseEnergy =
      resolvedDistance * 0.68 + resolvedElevation * 0.082 + resolvedSlope * 1.52;

    const roadMultiplier =
      (highwayPct / 100) * 0.9 +
      (urbanPct / 100) * 1.0 +
      (ruralPct / 100) * 1.05 +
      (mountainPct / 100) * 1.15;

    const vehicleMultiplier =
      vehicleType === "EV" ? 0.95 : vehicleType === "ICE" ? 1.05 : 1.0;

    return baseEnergy * roadMultiplier * vehicleMultiplier;
  };

  const currentEnergy = calculateEnergy();
  const baselineEnergy = 28.5;

  const handleCalculate = () => {
    setIsCalculating(true);

    setTimeout(() => {
      const baseEnergy =
        resolvedDistance * 0.68 + resolvedElevation * 0.082 + resolvedSlope * 1.52;

      const roadMultiplier =
        (highwayPct / 100) * 0.9 +
        (urbanPct / 100) * 1.0 +
        (ruralPct / 100) * 1.05 +
        (mountainPct / 100) * 1.15;

      const vehicleMultiplier =
        vehicleType === "EV" ? 0.95 : vehicleType === "ICE" ? 1.05 : 1.0;

      const predictedEnergy = baseEnergy * roadMultiplier * vehicleMultiplier;
      const margin = predictedEnergy * 0.12; // pseudo 95% CI
      const fleetAvg = 28.5;

      setPrediction({
        predicted_energy_kwh: predictedEnergy,
        confidence_interval_lower: predictedEnergy - margin,
        confidence_interval_upper: predictedEnergy + margin,
        fleet_average: fleetAvg,
        similar_routes_average: predictedEnergy * 0.95,
        percentile: Math.min(
          95,
          Math.max(5, 50 + ((fleetAvg - predictedEnergy) / fleetAvg) * 50)
        ),
      });
      setIsCalculating(false);
    }, 500);
  };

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
          {/* ===== Left: Controls ===== */}
          <div className="space-y-4">
            {/* Distance */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="distance">Distance (km)</Label>
                <div className="flex items-center gap-2">
                  <Input
                    type="number"
                    className="h-8 w-20 px-2 text-right"
                    value={distanceText}
                    onChange={(e) => {
                      const raw = e.target.value;
                      setDistanceText(raw);
                      const n = Number(raw);
                      if (!Number.isNaN(n)) {
                        const clampedVal = clamp(n, 5, 50); // <-- hard clamp to 50
                        setDistanceVal(clampedVal);
                      }
                    }}
                    onBlur={() => setDistanceText(String(resolvedDistance))}
                  />
                  <span className="text-xs text-muted-foreground">km</span>
                </div>
              </div>

              <Slider
                value={[distanceVal]}
                onValueChange={(vals) => {
                  const n = vals[0];
                  setDistanceVal(clamp(n, 5, 50));
                  setDistanceText(String(clamp(n, 5, 50)));
                }}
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

            {/* Elevation Gain */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="elevation">Elevation Gain (m)</Label>
                <div className="flex items-center gap-2">
                  <Input
                    type="number"
                    className="h-8 w-20 px-2 text-right"
                    value={elevationText}
                    onChange={(e) => {
                      const raw = e.target.value;
                      setElevationText(raw);
                      const n = Number(raw);
                      if (!Number.isNaN(n)) {
                        const clampedVal = clamp(n, 0, 500); // <-- hard clamp to 500
                        setElevationVal(clampedVal);
                      }
                    }}
                    onBlur={() => setElevationText(String(resolvedElevation))}
                  />
                  <span className="text-xs text-muted-foreground">m</span>
                </div>
              </div>

              <Slider
                value={[elevationVal]}
                onValueChange={(vals) => {
                  const n = vals[0];
                  setElevationVal(clamp(n, 0, 500));
                  setElevationText(String(clamp(n, 0, 500)));
                }}
                min={0}
                max={500}
                step={5}
                className="w-full"
              />
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>0 m (Flat)</span>
                <span>500 m (Very Steep)</span>
              </div>
            </div>

            {/* Average Slope */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="slope">Average Slope (%)</Label>
                <div className="flex items-center gap-2">
                  <Input
                    type="number"
                    className="h-8 w-20 px-2 text-right"
                    value={slopeText}
                    onChange={(e) => {
                      const raw = e.target.value;
                      setSlopeText(raw);
                      const n = Number(raw);
                      if (!Number.isNaN(n)) {
                        const clampedVal = clamp(n, 0, 15); // <-- hard clamp to 15
                        setSlopeVal(clampedVal);
                      }
                    }}
                    onBlur={() => setSlopeText(String(resolvedSlope))}
                  />
                  <span className="text-xs text-muted-foreground">%</span>
                </div>
              </div>

              <Slider
                value={[slopeVal]}
                onValueChange={(vals) => {
                  const n = vals[0];
                  setSlopeVal(clamp(n, 0, 15));
                  setSlopeText(String(clamp(n, 0, 15)));
                }}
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

            {/* Road Type Quick Select */}
            <div className="space-y-2">
              <Label htmlFor="roadTypeQuick">Road Type</Label>
              <Select value={selectedRoadType} onValueChange={handleRoadTypeSelect}>
                <SelectTrigger id="roadTypeQuick">
                  <SelectValue placeholder="Select road type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="custom">Custom Mix</SelectItem>
                  <SelectItem value="highway">Highway</SelectItem>
                  <SelectItem value="urban">Urban</SelectItem>
                  <SelectItem value="rural">Rural</SelectItem>
                  <SelectItem value="mountain">Mountain</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Road Type Mix */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label className="text-sm">Road Type Mix</Label>
                <Badge
                  variant={isRoadTypeValid ? "default" : "destructive"}
                  className={isRoadTypeValid ? "" : "bg-destructive text-destructive-foreground"}
                >
                  {totalRoadPct}%
                </Badge>
              </div>

              {["highway", "urban", "rural", "mountain"].map((type) => (
                <div key={type} className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label className="capitalize text-sm">{type}</Label>
                    <span className="text-sm font-mono font-semibold">
                      {
                        { highway: highwayPct, urban: urbanPct, rural: ruralPct, mountain: mountainPct }[
                          type as "highway" | "urban" | "rural" | "mountain"
                        ]
                      }
                      %
                    </span>
                  </div>
                  <Slider
                    value={[
                      { highway: highwayPct, urban: urbanPct, rural: ruralPct, mountain: mountainPct }[
                        type as "highway" | "urban" | "rural" | "mountain"
                      ],
                    ]}
                    onValueChange={(v) =>
                      handleSliderChange(type as "highway" | "urban" | "rural" | "mountain", v[0])
                    }
                    max={100}
                    step={5}
                  />
                </div>
              ))}
            </div>

            {/* Vehicle Type */}
            <div className="space-y-2">
              <Label>Vehicle Type</Label>
              <Select value={vehicleType} onValueChange={setVehicleType}>
                <SelectTrigger>
                  <SelectValue placeholder="Select vehicle type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="EV">EV</SelectItem>
                  <SelectItem value="ICE">ICE</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <Button
              className="w-full"
              onClick={handleCalculate}
              disabled={!isRoadTypeValid || isCalculating}
            >
              <Zap className="h-4 w-4 mr-2" />
              {isCalculating ? "Calculating…" : "Calculate Prediction"}
            </Button>

            {!isRoadTypeValid && (
              <div className="flex items-center gap-2 text-destructive text-sm">
                <AlertCircle className="h-4 w-4" />
                Road Type Mix must total exactly 100%.
              </div>
            )}
          </div>

          {/* ===== Right: Results / Preview ===== */}
          <div className="space-y-4">
            <Card className="border-dashed">
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">Current (live preview)</p>
                    <p className="text-3xl font-bold">{currentEnergy.toFixed(1)} kWh</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-muted-foreground mb-1">vs Fleet Average</p>
                    <p
                      className={`text-2xl font-bold ${
                        currentEnergy < baselineEnergy ? "text-success" : "text-destructive"
                      }`}
                    >
                      {currentEnergy < baselineEnergy ? (
                        <span className="inline-flex items-center gap-1">
                          <TrendingDown className="h-5 w-5" />
                          -{(baselineEnergy - currentEnergy).toFixed(1)}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1">
                          <TrendingUp className="h-5 w-5" />
                          +{(currentEnergy - baselineEnergy).toFixed(1)}
                        </span>
                      )}
                    </p>
                    <Badge
                      variant={currentEnergy < baselineEnergy ? "default" : "destructive"}
                      className={
                        currentEnergy < baselineEnergy
                          ? "bg-success text-success-foreground"
                          : "bg-destructive text-destructive-foreground"
                      }
                    >
                      {((currentEnergy / baselineEnergy - 1) * 100).toFixed(0)}%
                    </Badge>
                  </div>
                </div>
              </CardContent>
            </Card>

            {prediction ? (
              <Card>
                <CardContent className="pt-6">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <p className="text-xs text-muted-foreground mb-1">Predicted Energy</p>
                      <p className="text-3xl font-bold">
                        {prediction.predicted_energy_kwh.toFixed(1)} kWh
                      </p>
                      <p className="text-xs text-muted-foreground">
                        95% CI: {prediction.confidence_interval_lower.toFixed(1)} –{" "}
                        {prediction.confidence_interval_upper.toFixed(1)} kWh
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground mb-1">Fleet Average</p>
                      <p className="text-2xl font-semibold">
                        {prediction.fleet_average.toFixed(1)} kWh
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground mb-1">Similar Routes Avg</p>
                      <p className="text-2xl font-semibold">
                        {prediction.similar_routes_average.toFixed(1)} kWh
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <div className="border rounded-lg p-8 text-center text-muted-foreground">
                <Calculator className="h-12 w-12 mx-auto mb-3" />
                <p className="text-sm">
                  Adjust the parameters and click Calculate to see predictions
                </p>
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default EnergyPredictionCalculator;
