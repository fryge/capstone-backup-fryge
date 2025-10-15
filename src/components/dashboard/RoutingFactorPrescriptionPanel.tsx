import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Mountain, TrendingUp, Navigation, MapPin, Gauge } from "lucide-react";

interface RoutingFactor {
  name: string;
  icon: JSX.Element;
  priority: number;
  recommendedWeight: number;
  mlCorrelation: number;
  configurationAdvice: string;
}

interface RoutingFactorPrescription {
  algorithm: "EV-Based" | "ICE-Based";
  factors: RoutingFactor[];
  totalOptimizationPotential: number;
  configurationSummary: {
    primaryFocus: string;
    secondaryFocus: string;
    minimize: string;
  };
}

const mockPrescription: RoutingFactorPrescription = {
  algorithm: "EV-Based",
  factors: [
    {
      name: "Elevation Gain",
      icon: <Mountain className="h-4 w-4" />,
      priority: 1,
      recommendedWeight: 35,
      mlCorrelation: 0.82,
      configurationAdvice: "Minimize total elevation gain; prioritize routes with <200m cumulative climb",
    },
    {
      name: "Slope Percentage",
      icon: <TrendingUp className="h-4 w-4" />,
      priority: 2,
      recommendedWeight: 25,
      mlCorrelation: 0.76,
      configurationAdvice: "Avoid road segments with slopes >8%; use gentler inclines even if longer",
    },
    {
      name: "Road Type",
      icon: <Navigation className="h-4 w-4" />,
      priority: 3,
      recommendedWeight: 20,
      mlCorrelation: 0.52,
      configurationAdvice: "Prioritize highways and major roads for energy efficiency; avoid urban stop-and-go",
    },
    {
      name: "Distance",
      icon: <MapPin className="h-4 w-4" />,
      priority: 4,
      recommendedWeight: 20,
      mlCorrelation: 0.68,
      configurationAdvice: "Use as secondary optimization metric; accept +10% distance if elevation savings justify",
    },
  ],
  totalOptimizationPotential: 28,
  configurationSummary: {
    primaryFocus: "Elevation & Slope Management",
    secondaryFocus: "Road Type Selection",
    minimize: "Stop-and-go traffic patterns",
  },
};

export function RoutingFactorPrescriptionPanel() {
  const prescription = mockPrescription;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center space-x-2">
          <Gauge className="h-5 w-5 text-primary" />
          <span>Routing Factor Prescription</span>
        </CardTitle>
        <CardDescription>
          ML-recommended configuration for {prescription.algorithm} routing algorithm
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Configuration Summary */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-3 bg-muted/50 rounded-lg">
            <p className="text-xs font-medium text-muted-foreground mb-1">Primary Focus</p>
            <p className="text-sm font-semibold">{prescription.configurationSummary.primaryFocus}</p>
          </div>
          <div className="p-3 bg-muted/50 rounded-lg">
            <p className="text-xs font-medium text-muted-foreground mb-1">Secondary Focus</p>
            <p className="text-sm font-semibold">{prescription.configurationSummary.secondaryFocus}</p>
          </div>
          <div className="p-3 bg-muted/50 rounded-lg">
            <p className="text-xs font-medium text-muted-foreground mb-1">Minimize</p>
            <p className="text-sm font-semibold">{prescription.configurationSummary.minimize}</p>
          </div>
        </div>

        {/* Optimization Potential */}
        <div className="p-4 bg-primary/10 border border-primary/20 rounded-lg">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium">Total Optimization Potential</span>
            <Badge className="bg-primary text-primary-foreground">
              +{prescription.totalOptimizationPotential}% efficiency
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground">
            Expected improvement by following ML-prescribed factor configuration
          </p>
        </div>

        {/* Priority-Ranked Factors - Simplified */}
        <div className="space-y-3">
          <h4 className="font-semibold text-sm">Priority-Ranked Routing Factors</h4>
          <div className="space-y-2">
            {prescription.factors.map((factor, idx) => (
              <div key={idx} className="p-3 bg-muted/30 rounded-lg">
                <div className="flex items-start space-x-3">
                  <div className="p-2 bg-primary/10 rounded-lg text-primary flex-shrink-0">
                    {factor.icon}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <h5 className="font-semibold text-sm">
                        {factor.priority}. {factor.name}
                      </h5>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        <Badge variant="secondary" className="text-xs">
                          {factor.recommendedWeight}%
                        </Badge>
                        <Badge variant="outline" className="text-xs">
                          ML {(factor.mlCorrelation * 100).toFixed(0)}%
                        </Badge>
                      </div>
                    </div>
                    <p className="text-xs text-muted-foreground">{factor.configurationAdvice}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
