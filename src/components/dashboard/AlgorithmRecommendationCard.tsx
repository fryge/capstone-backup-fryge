import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Leaf, TrendingDown, AlertTriangle } from "lucide-react";

interface CarbonSummary {
  total_emissions_ice: number;
  total_emissions_ev: number;
  reduction_percentage: number;
  glec_compliance_score: number;
}

interface EnergySummary {
  avg_energy_ice: number;
  avg_energy_ev: number;
}

interface OverviewData {
  executive_summary?: {
    total_routes?: number;
    total_ice_routes?: number;
    total_ev_routes?: number;
    total_ice_emissions?: number;
    total_ev_emissions?: number;
    total_energy_ice?: number;
    total_energy_ev?: number;
    avg_emissions_ice?: number;
    avg_emissions_ev?: number;
    avg_energy_ice?: number;
    avg_energy_ev?: number;
    energy_savings_percent?: number;
    emissions_reduction_kg?: number;
    emissions_reduction_percent?: number;
    fleet_avg_efficiency_ev?: number;
    fleet_avg_efficiency_ice?: number;
  };
}

interface AlgorithmRecommendation {
  recommendedAlgorithm: "EV-Based" | "ICE-Based";
  confidence: number;
  optimizationBasis: string;
  reasons: string[];
  expectedOutcomes: {
    co2Reduction: number;
    timeTradeoff: number;
  };
  reconsiderWhen: string;
}

export function AlgorithmRecommendationCard() {
  const [carbonData, setCarbonData] = useState<CarbonSummary | null>(null);
  const [energyData, setEnergyData] = useState<EnergySummary | null>(null);
   const [overviewData, setOverviewData] = useState<OverviewData | null>(null);

  useEffect(() => {
    // Fetch carbon emissions analytics
    fetch("/analytics/carbon_emissions_analytics.json")
      .then((res) => res.json())
      .then((json) => setCarbonData(json.summary))
      .catch((err) => console.error("Failed to load carbon analytics:", err));

    // Fetch energy analysis analytics
    fetch("/analytics/energy_analysis_analytics.json")
      .then((res) => res.json())
      .then((json) => setEnergyData({
        avg_energy_ev: json.summary.avg_energy_ev,
        avg_energy_ice: json.summary.avg_energy_ice
      }))
      .catch((err) => console.error("Failed to load energy analytics:", err));
  }, []);

    useEffect(() => {
      fetch("/analytics/overview_analytics.json")
        .then((res) => {
          if (!res.ok) throw new Error("Failed to load overview analytics");
          return res.json();
        })
        .then((json) => setOverviewData(json))
        .catch((err) => console.error("Error loading overview analytics:", err))
       
    }, []);

  if (!carbonData || !energyData) {
    return (
      <Card>
        <CardContent>
          <p className="text-sm text-muted-foreground">Loading analytics...</p>
        </CardContent>
      </Card>
    );
  }

  // 🧮 Compute display values dynamically
  const reduction = carbonData.reduction_percentage.toLocaleString(undefined, { maximumFractionDigits: 3 });;
  const evEmission = carbonData.total_emissions_ev.toLocaleString(undefined, { maximumFractionDigits: 3 });
  const iceEmission = carbonData.total_emissions_ice.toLocaleString(undefined, { maximumFractionDigits: 3 });
  const glecScore = carbonData.glec_compliance_score;

  // EV and ICE durations (example values, can be replaced with dynamic values if available)
  const evDuration = 15.85475789;
  const iceDuration = 17.00227096;

  // ⏱ Compute time trade-off
  const timeTradeoff = +(iceDuration - evDuration).toFixed(2);

  // ⚡ Manually compute energy efficiency advantage using avg_energy_ev and avg_energy_ice
  const energyEfficiencyAdvantage = ((energyData.avg_energy_ice - energyData.avg_energy_ev) / energyData.avg_energy_ice) * 100;
  const energyEfficiencyText = `EV route is approximately ${energyEfficiencyAdvantage.toFixed(2)}% more energy efficient than ICE route`;

  // 🧮 Example MCDA values
  const mcdaScoreEV = 0.99916;
  const mcdaScoreICE = 0.98386;
  const mcdaPercentageDiff = ((mcdaScoreEV - mcdaScoreICE) / mcdaScoreICE) * 100;
  const mcdaReason = `${mcdaPercentageDiff.toFixed(1)}% higher MCDA score (0.99 vs ${mcdaScoreICE.toFixed(2)}) for balanced optimization`;

  // ⚠️ Reconsider condition
  const reconsiderWhen =
    carbonData.total_emissions_ice < carbonData.total_emissions_ev && iceDuration < evDuration
      ? "Reconsider EV-Based if ICE route has lower CO₂ emissions and shorter duration"
      : "EV is currently optimal; Use if ICE route has lower CO₂ emissions and shorter duration";

  const recommendation: AlgorithmRecommendation = {
    recommendedAlgorithm: "EV-Based",
    confidence: 79,
    optimizationBasis: "Based on carbon reduction optimization",
    reasons: [
      `${reduction}% lower carbon emissions ((EV) ${evEmission} kg vs (ICE) ${iceEmission} kg CO₂)`,
      mcdaReason,
      energyEfficiencyText, // manually computed
    ],
    expectedOutcomes: {
      co2Reduction: Number(reduction),
      timeTradeoff: timeTradeoff,
    },
    reconsiderWhen: reconsiderWhen,
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between">
          <div className="flex items-start space-x-3">
            <div className="p-2 bg-success/10 rounded-lg">
              <Leaf className="h-5 w-5 text-success" />
            </div>
            <div>
              <CardTitle className="text-lg">Recommended Algorithm</CardTitle>
              <p className="text-sm text-muted-foreground mt-1">
                {recommendation.optimizationBasis}
              </p>
            </div>
          </div>
          <Badge className="bg-success text-success-foreground px-4 py-1.5">
            {recommendation.recommendedAlgorithm}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-6">
        {/* Confidence Bar */}
        <div className="space-y-2">
          <div className="flex justify-between items-center">
            <span className="text-sm font-medium">Confidence Level</span>
            <span className="text-sm font-bold">{recommendation.confidence}%</span>
          </div>
          <Progress value={recommendation.confidence} className="h-2" />
          <p className="text-xs text-muted-foreground">
            Based on ML model accuracy (R²=0.79)
          </p>
        </div>

        {/* Why Use Section */}
        <div className="space-y-3">
          <h4 className="text-sm font-semibold flex items-center space-x-2">
            <TrendingDown className="h-4 w-4 text-success" />
            <span>Why Use {recommendation.recommendedAlgorithm} Algorithm?</span>
          </h4>
          <ul className="space-y-2">
            {recommendation.reasons.map((reason, idx) => (
              <li
                key={idx}
                className="flex items-start space-x-2 text-sm text-muted-foreground"
              >
                <span className="text-primary mt-0.5">•</span>
                <span>{reason}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Expected Outcomes */}
        <div className="grid grid-cols-2 gap-4">
          <div className="p-4 bg-success/5 border border-success/20 rounded-lg">
            <p className="text-xs text-muted-foreground mb-1">CO₂ Reduction</p>
            <p className="text-3xl font-bold text-success flex items-center">
              <TrendingDown className="h-5 w-5 mr-1" />
              {recommendation.expectedOutcomes.co2Reduction}%
            </p>
          </div>
          <div className="p-4 bg-muted/50 border rounded-lg">
            <p className="text-xs text-muted-foreground mb-1">Time Saved</p>
            <p className="text-3xl font-bold">+{recommendation.expectedOutcomes.timeTradeoff} min</p>
          </div>
        </div>

        {/* When to Reconsider */}
        <div className="p-4 bg-warning/5 border border-warning/20 rounded-lg">
          <div className="flex items-start space-x-2">
            <AlertTriangle className="h-4 w-4 text-warning mt-0.5" />
            <div>
              <h4 className="text-sm font-semibold mb-1">When to Reconsider using ICE algorithm</h4>
              <p className="text-sm text-muted-foreground">{recommendation.reconsiderWhen}</p>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
