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
  const [data, setData] = useState<CarbonSummary | null>(null);

  useEffect(() => {
    fetch("/analytics/output/carbon_emissions_analytics.json")
      .then((res) => res.json())
      .then((json) => setData(json.summary))
      .catch((err) => console.error("Failed to load analytics:", err));
  }, []);

  if (!data) {
    return (
      <Card>
        <CardContent>
          <p className="text-sm text-muted-foreground">Loading analytics...</p>
        </CardContent>
      </Card>
    );
  }

// 🧮 Compute display values dynamically
const reduction = data.reduction_percentage.toFixed(1);

// Format with commas for readability
const evEmission = data.total_emissions_ev.toLocaleString(undefined, { maximumFractionDigits: 1 });
const iceEmission = data.total_emissions_ice.toLocaleString(undefined, { maximumFractionDigits: 1 });
const glecScore = data.glec_compliance_score.toFixed(2);



// Example values
const mcdaScoreEV = 0.92;
const mcdaScoreICE = 0.78;

// Compute percentage difference
const mcdaPercentageDiff = ((mcdaScoreEV - mcdaScoreICE) / mcdaScoreICE) * 100;

// Format as string
const mcdaReason = `${mcdaPercentageDiff.toFixed(1)}% higher MCDA score (${mcdaScoreEV.toFixed(2)} vs ${mcdaScoreICE.toFixed(2)}) for balanced optimization`;



  const recommendation: AlgorithmRecommendation = {
    recommendedAlgorithm: "EV-Based",
    confidence: 79,
    optimizationBasis: "Based on carbon reduction optimization",
    reasons: [
      `${reduction}% lower carbon emissions (${evEmission} kg vs ${iceEmission} kg CO₂)`,
      mcdaReason,
      "ML model predicts 24% energy efficiency advantage",
    ],
    expectedOutcomes: {
      co2Reduction: Number(reduction),
      timeTradeoff: 2,
    },
    reconsiderWhen:
      "Consider ICE-Based if time constraint < 26 min or elevation gain > 400m",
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
            <span className="text-sm font-bold">
              {recommendation.confidence}%
            </span>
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
            <span>
              Why Use {recommendation.recommendedAlgorithm} Algorithm?
            </span>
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
            <p className="text-xs text-muted-foreground mb-1">Time Trade-off</p>
            <p className="text-3xl font-bold">
              +{recommendation.expectedOutcomes.timeTradeoff} min
            </p>
          </div>
        </div>

        {/* When to Reconsider */}
        <div className="p-4 bg-warning/5 border border-warning/20 rounded-lg">
          <div className="flex items-start space-x-2">
            <AlertTriangle className="h-4 w-4 text-warning mt-0.5" />
            <div>
              <h4 className="text-sm font-semibold mb-1">When to Reconsider</h4>
              <p className="text-sm text-muted-foreground">
                {recommendation.reconsiderWhen}
              </p>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
