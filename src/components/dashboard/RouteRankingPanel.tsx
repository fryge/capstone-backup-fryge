import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Target, Route, Zap } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

// Mock data for MCDA scenarios
const scenarios = [
  { id: "max-co2", label: "Max CO₂ Reduction", weights: { co2: 0.50, time: 0.25, risk: 0.25 } },
  { id: "max-time", label: "Max Time Savings", weights: { co2: 0.15, time: 0.60, risk: 0.25 } },
  { id: "balanced", label: "Balanced Standard", weights: { co2: 0.40, time: 0.35, risk: 0.25 } },
];

// Mock candidate routes for EV-Based Algorithm with energy predictions
const evCandidateRoutes = [
  { id: "EV-R1", mcdaScore: 0.92, co2: 12.5, time: 28, risk: "Low", stops: 6, energyKwh: 20.7, energyConfidence: 1.8 },
  { id: "EV-R2", mcdaScore: 0.87, co2: 14.2, time: 25, risk: "Medium", stops: 5, energyKwh: 22.4, energyConfidence: 2.1 },
  { id: "EV-R3", mcdaScore: 0.84, co2: 13.8, time: 26, risk: "Low", stops: 6, energyKwh: 21.6, energyConfidence: 1.9 },
  { id: "EV-R4", mcdaScore: 0.79, co2: 15.1, time: 24, risk: "Medium", stops: 5, energyKwh: 23.8, energyConfidence: 2.3 },
];

// Mock candidate routes for ICE-Based Algorithm with energy predictions
const iceCandidateRoutes = [
  { id: "ICE-R1", mcdaScore: 0.78, co2: 18.5, time: 26, risk: "Low", stops: 6, energyKwh: 27.2, energyConfidence: 2.5 },
  { id: "ICE-R2", mcdaScore: 0.74, co2: 19.2, time: 24, risk: "Medium", stops: 5, energyKwh: 29.4, energyConfidence: 2.8 },
  { id: "ICE-R3", mcdaScore: 0.71, co2: 20.1, time: 25, risk: "Low", stops: 6, energyKwh: 28.8, energyConfidence: 2.6 },
  { id: "ICE-R4", mcdaScore: 0.68, co2: 21.3, time: 23, risk: "Medium", stops: 5, energyKwh: 31.2, energyConfidence: 3.0 },
];

export function RouteRankingPanel() {
  const [selectedScenario, setSelectedScenario] = useState("balanced");
  const [showEvAlgorithm, setShowEvAlgorithm] = useState(true);

  const currentScenario = scenarios.find(s => s.id === selectedScenario);
  const candidateRoutes = showEvAlgorithm ? evCandidateRoutes : iceCandidateRoutes;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center space-x-2">
          <Target className="h-5 w-5 text-primary" />
          <span>Route Analysis & Ranking</span>
        </CardTitle>
        <CardDescription>
          Routes ranked by MCDA score for selected optimization scenario
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Scenario Selector */}
        <div className="space-y-3">
          <Label className="text-sm font-semibold">Optimization Scenario</Label>
          <Select value={selectedScenario} onValueChange={setSelectedScenario}>
            <SelectTrigger className="w-full md:w-96">
              <SelectValue placeholder="Select scenario" />
            </SelectTrigger>
            <SelectContent>
              {scenarios.map((scenario) => (
                <SelectItem key={scenario.id} value={scenario.id}>
                  {scenario.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {currentScenario && (
            <div className="p-3 bg-muted/50 rounded-lg">
              <p className="text-sm font-medium mb-2">Scenario Weights:</p>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-2 text-xs">
                <div>CO₂: {(currentScenario.weights.co2 * 100).toFixed(0)}%</div>
                <div>Time: {(currentScenario.weights.time * 100).toFixed(0)}%</div>
                <div>Risk: {(currentScenario.weights.risk * 100).toFixed(0)}%</div>
              </div>
            </div>
          )}
        </div>

        {/* Algorithm Toggle and Routes Table */}
        <div className="space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div className="flex items-center space-x-2">
              <Route className="h-5 w-5 text-primary" />
              <h3 className="font-semibold">Top Candidate Routes</h3>
            </div>
            <div className="flex items-center space-x-3">
              <Label htmlFor="algorithm-toggle" className="text-sm font-normal">
                {showEvAlgorithm ? "EV-Based Candidates" : "ICE-Based Candidates"}
              </Label>
              <Switch
                id="algorithm-toggle"
                checked={showEvAlgorithm}
                onCheckedChange={setShowEvAlgorithm}
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Route ID</TableHead>
                  <TableHead>MCDA Score</TableHead>
                  <TableHead>Stops</TableHead>
                  <TableHead>Predicted Energy (kWh)</TableHead>
                  <TableHead>CO₂ (kg)</TableHead>
                  <TableHead>Time (min)</TableHead>
                  <TableHead>Risk</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {candidateRoutes.map((route) => (
                  <TableRow key={route.id}>
                    <TableCell className="font-medium">{route.id}</TableCell>
                    <TableCell>
                      <Badge variant="default" className="bg-success text-success-foreground">
                        {route.mcdaScore.toFixed(2)}
                      </Badge>
                    </TableCell>
                    <TableCell>{route.stops}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1.5">
                        <Zap className="h-3 w-3 text-primary" />
                        <span className="font-mono">{route.energyKwh} ± {route.energyConfidence}</span>
                        <Badge variant="secondary" className="text-xs ml-1">ML</Badge>
                      </div>
                    </TableCell>
                    <TableCell>{route.co2.toFixed(1)}</TableCell>
                    <TableCell>{route.time}</TableCell>
                    <TableCell>
                      <Badge
                        variant={route.risk === "Low" ? "secondary" : "destructive"}
                        className={
                          route.risk === "Low"
                            ? "bg-success/20 text-success"
                            : "bg-warning/20 text-warning"
                        }
                      >
                        {route.risk}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
