import { LucideIcon } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { ReactNode } from "react";
import { Badge } from "@/components/ui/badge";

interface MetricCardProps {
  title: string;
  value: string;
  change?: string;
  changeType?: "positive" | "negative" | "neutral";
  subChange?: string;
  subChangeType?: "positive" | "negative" | "neutral";
  icon?: LucideIcon;
  subtitle?: string;
  colorAccent?: string;
  tooltip?: ReactNode;
  badgeText?: string;
  valueChangeType?: "positive" | "negative" | "neutral";
}

export function MetricCard({
  title,
  value,
  change,
  changeType = "neutral",
  subChange,
  subChangeType = "neutral",
  icon: Icon,
  subtitle,
  colorAccent = "border-l-primary",
  tooltip,
  badgeText,
  valueChangeType = "neutral",
}: MetricCardProps) {
  const getChangeColor = (type: string) => {
    switch (type) {
      case "positive":
        return "text-success";
      case "negative":
        return "text-destructive";
      default:
        return "text-foreground";
    }
  };

  const cardContent = (
    <Card className="bg-card border h-full">
      <CardContent className="p-6 h-full flex flex-col justify-between">
        <div className="flex items-center justify-between h-full">
          <div className="space-y-2 flex-1">
            <p className="text-sm font-medium text-muted-foreground">{title}</p>
            <div className="space-y-1">
              <p className={cn("text-2xl font-bold", getChangeColor(valueChangeType))}>{value}</p>
              {subtitle && (
                <p className="text-xs text-muted-foreground">{subtitle}</p>
              )}
            </div>
            {change && (
              <p className={cn("text-xs font-medium", getChangeColor(changeType))}>
                {change}
              </p>
            )}
            {subChange && (
              <p className={cn("text-xs font-medium", getChangeColor(subChangeType))}>
                {subChange}
              </p>
            )}
            {badgeText && (
              <Badge variant="outline" className="mt-2 text-xs">
                {badgeText}
              </Badge>
            )}
          </div>
          <div className="h-8 w-8 text-muted-foreground flex-shrink-0">
            {Icon && <Icon className="h-full w-full" />}
          </div>
        </div>
      </CardContent>
    </Card>
  );

  if (tooltip) {
    return (
      <Tooltip>
        <TooltipTrigger asChild>
          {cardContent}
        </TooltipTrigger>
        <TooltipContent side="top" className="max-w-xs">
          {tooltip}
        </TooltipContent>
      </Tooltip>
    );
  }

  return cardContent;
}