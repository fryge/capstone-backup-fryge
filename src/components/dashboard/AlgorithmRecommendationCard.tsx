import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Leaf, TrendingDown, AlertTriangle } from "lucide-react";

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

const mockRecommendation: AlgorithmRecommendation = {
  recommendedAlgorithm: "EV-Based",
  confidence: 87,
  optimizationBasis: "Based on carbon reduction optimization",
  reasons: [
    "32% lower carbon emissions (12.5 kg vs 18.5 kg CO₂)",
    "15% higher MCDA score (0.92 vs 0.78) for balanced optimization",
    "ML model predicts 24% energy efficiency advantage",
  ],
  expectedOutcomes: {
    co2Reduction: 32,
    timeTradeoff: 2,
  },
  reconsiderWhen: "Consider ICE-Based if time constraint < 26 min or elevation gain > 400m",
};

export function AlgorithmRecommendationCard() {
  const recommendation = mockRecommendation;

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
              <p className="text-sm text-muted-foreground mt-1">{recommendation.optimizationBasis}</p>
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
            Based on MCDA score gap, ML model accuracy (R²=0.87), and route characteristics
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
              <li key={idx} className="flex items-start space-x-2 text-sm text-muted-foreground">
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
            <p className="text-3xl font-bold">+{recommendation.expectedOutcomes.timeTradeoff} min</p>
          </div>
        </div>

        {/* When to Reconsider */}
        <div className="p-4 bg-warning/5 border border-warning/20 rounded-lg">
          <div className="flex items-start space-x-2">
            <AlertTriangle className="h-4 w-4 text-warning mt-0.5" />
            <div>
              <h4 className="text-sm font-semibold mb-1">When to Reconsider</h4>
              <p className="text-sm text-muted-foreground">{recommendation.reconsiderWhen}</p>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
