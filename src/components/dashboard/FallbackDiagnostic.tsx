import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AlertTriangle, CheckCircle2, TrendingUp } from "lucide-react";

const fallbackScenarios = [
  { 
    scenario: "Missing Elevation Data",
    frequency: "2.3%",
    fallback: "Use flat terrain assumption",
    impact: "Low",
    impactColor: "success"
  },
  { 
    scenario: "Traffic API Unavailable",
    frequency: "0.8%",
    fallback: "Historical averages",
    impact: "Medium",
    impactColor: "warning"
  },
  { 
    scenario: "Incomplete Route Data",
    frequency: "1.2%",
    fallback: "Nearest route interpolation",
    impact: "Medium",
    impactColor: "warning"
  },
  { 
    scenario: "Vehicle Type Unknown",
    frequency: "0.3%",
    fallback: "EV default parameters",
    impact: "High",
    impactColor: "destructive"
  },
];

export function FallbackDiagnostic() {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center space-x-2">
          <AlertTriangle className="h-5 w-5 text-warning" />
          <span>Fallback Diagnostics</span>
        </CardTitle>
        <CardDescription>
          Model behavior when data is missing or incomplete
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {fallbackScenarios.map((item, index) => (
            <div 
              key={index}
              className="p-4 bg-muted/30 rounded-lg border border-border"
            >
              <div className="flex items-start justify-between mb-2">
                <div className="flex-1">
                  <p className="font-semibold text-sm">{item.scenario}</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Fallback: {item.fallback}
                  </p>
                </div>
                <Badge 
                  className={
                    item.impactColor === "success" 
                      ? "bg-success text-success-foreground" 
                      : item.impactColor === "warning"
                      ? "bg-warning text-warning-foreground"
                      : "bg-destructive text-destructive-foreground"
                  }
                >
                  {item.impact} Impact
                </Badge>
              </div>
              <div className="flex items-center space-x-2 mt-2">
                <div className="flex-1 bg-secondary/20 rounded-full h-2">
                  <div 
                    className="bg-primary h-2 rounded-full" 
                    style={{ width: item.frequency }}
                  ></div>
                </div>
                <span className="text-xs text-muted-foreground font-mono">{item.frequency}</span>
              </div>
            </div>
          ))}
        </div>
        
        <div className="mt-4 p-3 bg-success/10 border border-success/20 rounded-lg flex items-center space-x-2">
          <CheckCircle2 className="h-5 w-5 text-success flex-shrink-0" />
          <p className="text-sm text-muted-foreground">
            Overall fallback rate: <span className="font-semibold text-success">4.6%</span> - Model handles edge cases reliably
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
