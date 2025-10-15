import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CheckCircle2, AlertCircle, XCircle } from "lucide-react";

type HealthStatus = "healthy" | "warning" | "critical";

export function ModelHealthCard() {
  const healthStatus: HealthStatus = "healthy";
  
  const getStatusConfig = () => {
    if (healthStatus === "healthy") {
      return {
        icon: CheckCircle2,
        color: "text-success",
        bgColor: "bg-success/10",
        borderColor: "border-success/20",
        badge: "Operational",
        badgeVariant: "default" as const,
        badgeClass: "bg-success text-success-foreground"
      };
    } else if (healthStatus === "warning") {
      return {
        icon: AlertCircle,
        color: "text-warning",
        bgColor: "bg-warning/10",
        borderColor: "border-warning/20",
        badge: "Degraded",
        badgeVariant: "secondary" as const,
        badgeClass: "bg-warning text-warning-foreground"
      };
    } else {
      return {
        icon: XCircle,
        color: "text-destructive",
        bgColor: "bg-destructive/10",
        borderColor: "border-destructive/20",
        badge: "Critical",
        badgeVariant: "destructive" as const,
        badgeClass: "bg-destructive text-destructive-foreground"
      };
    }
  };

  const config = getStatusConfig();
  const StatusIcon = config.icon;

  return (
    <Card className={`${config.bgColor} border ${config.borderColor}`}>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span className="text-lg">Model Health Status</span>
          <Badge className={config.badgeClass}>{config.badge}</Badge>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex items-center space-x-4">
          <StatusIcon className={`h-12 w-12 ${config.color}`} />
          <div className="flex-1 space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">Prediction Accuracy</span>
              <span className="font-semibold">94.2%</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">Last Training</span>
              <span className="font-semibold">2 days ago</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">Data Coverage</span>
              <span className="font-semibold">98.7%</span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
