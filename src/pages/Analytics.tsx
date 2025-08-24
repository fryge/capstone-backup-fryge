import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { 
  TrendingUp, 
  TrendingDown, 
  BarChart3, 
  MapPin, 
  Clock, 
  Fuel,
  Download,
  Calendar,
  Filter
} from "lucide-react";
import { ExportReportDialog } from "@/components/dialogs/ExportReportDialog";
import { DateRangeDialog } from "@/components/dialogs/DateRangeDialog";
import { NewRouteDialog } from "@/components/dialogs/NewRouteDialog";

export default function Analytics() {
  const [timeFilter, setTimeFilter] = useState("7days");
  const [routeFilter, setRouteFilter] = useState("all");
  const [exportOpen, setExportOpen] = useState(false);
  const [dateRangeOpen, setDateRangeOpen] = useState(false);
  const [newRouteOpen, setNewRouteOpen] = useState(false);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Route Analytics</h1>
          <p className="text-muted-foreground">
            Analyze route performance and optimization metrics
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => setExportOpen(true)}>
            <Download className="h-4 w-4 mr-2" />
            Export Report
          </Button>
          <Button variant="outline" size="sm" onClick={() => setDateRangeOpen(true)}>
            <Calendar className="h-4 w-4 mr-2" />
            Date Range
          </Button>
          <Button size="sm" onClick={() => setNewRouteOpen(true)}>
            <BarChart3 className="h-4 w-4 mr-2" />
            New Route
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex gap-4">
        <Select value={timeFilter} onValueChange={setTimeFilter}>
          <SelectTrigger className="w-[180px]">
            <Filter className="h-4 w-4 mr-2" />
            <SelectValue placeholder="Time Period" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="7days">Last 7 Days</SelectItem>
            <SelectItem value="30days">Last 30 Days</SelectItem>
            <SelectItem value="3months">Last 3 Months</SelectItem>
            <SelectItem value="year">This Year</SelectItem>
          </SelectContent>
        </Select>

        <Select value={routeFilter} onValueChange={setRouteFilter}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Route Type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Routes</SelectItem>
            <SelectItem value="metro">Metro Routes</SelectItem>
            <SelectItem value="express">Express Routes</SelectItem>
            <SelectItem value="local">Local Routes</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Key Metrics */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Distance</p>
                <p className="text-2xl font-bold">2,847 km</p>
                <div className="flex items-center text-sm text-success">
                  <TrendingUp className="h-4 w-4 mr-1" />
                  +12.5%
                </div>
              </div>
              <MapPin className="h-8 w-8 text-primary" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Time Saved</p>
                <p className="text-2xl font-bold">47.3 hrs</p>
                <div className="flex items-center text-sm text-success">
                  <TrendingUp className="h-4 w-4 mr-1" />
                  +8.2%
                </div>
              </div>
              <Clock className="h-8 w-8 text-secondary" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Efficiency</p>
                <p className="text-2xl font-bold">94.2%</p>
                <div className="flex items-center text-sm text-success">
                  <TrendingUp className="h-4 w-4 mr-1" />
                  +2.1%
                </div>
              </div>
              <BarChart3 className="h-8 w-8 text-accent" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Fuel Saved</p>
                <p className="text-2xl font-bold">387 L</p>
                <div className="flex items-center text-sm text-destructive">
                  <TrendingDown className="h-4 w-4 mr-1" />
                  -15.6%
                </div>
              </div>
              <Fuel className="h-8 w-8 text-warning" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Performance Analysis */}
      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Route Performance Trends</CardTitle>
            <CardDescription>Weekly efficiency and time optimization</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between p-3 border rounded-lg">
                <div>
                  <p className="font-medium">Week 1</p>
                  <p className="text-sm text-muted-foreground">Aug 1-7</p>
                </div>
                <div className="text-right">
                  <p className="font-medium">92.1%</p>
                  <Badge variant="secondary" className="bg-success text-success-foreground">
                    +3.2%
                  </Badge>
                </div>
              </div>
              <div className="flex items-center justify-between p-3 border rounded-lg">
                <div>
                  <p className="font-medium">Week 2</p>
                  <p className="text-sm text-muted-foreground">Aug 8-14</p>
                </div>
                <div className="text-right">
                  <p className="font-medium">94.8%</p>
                  <Badge variant="secondary" className="bg-success text-success-foreground">
                    +2.7%
                  </Badge>
                </div>
              </div>
              <div className="flex items-center justify-between p-3 border rounded-lg">
                <div>
                  <p className="font-medium">Week 3</p>
                  <p className="text-sm text-muted-foreground">Aug 15-21</p>
                </div>
                <div className="text-right">
                  <p className="font-medium">96.3%</p>
                  <Badge variant="secondary" className="bg-success text-success-foreground">
                    +1.5%
                  </Badge>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Top Performing Routes</CardTitle>
            <CardDescription>Routes with highest efficiency scores</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Northern Metro Route</p>
                  <p className="text-sm text-muted-foreground">R003</p>
                </div>
                <div className="text-right">
                  <p className="font-medium text-success">96.8%</p>
                  <p className="text-xs text-muted-foreground">183.2 km</p>
                </div>
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Metro Manila Route A</p>
                  <p className="text-sm text-muted-foreground">R001</p>
                </div>
                <div className="text-right">
                  <p className="font-medium text-success">94.5%</p>
                  <p className="text-xs text-muted-foreground">190.2 km</p>
                </div>
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">East Metro Express</p>
                  <p className="text-sm text-muted-foreground">R004</p>
                </div>
                <div className="text-right">
                  <p className="font-medium text-warning">91.2%</p>
                  <p className="text-xs text-muted-foreground">142.6 km</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recommendations */}
      <Card>
        <CardHeader>
          <CardTitle>Optimization Recommendations</CardTitle>
          <CardDescription>AI-powered suggestions to improve route efficiency</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="p-4 border rounded-lg bg-success/10">
              <h4 className="font-medium text-success mb-2">Route Consolidation</h4>
              <p className="text-sm text-muted-foreground">
                Combine 3 underutilized routes in the southern area to improve efficiency by 18%
              </p>
            </div>
            <div className="p-4 border rounded-lg bg-warning/10">
              <h4 className="font-medium text-warning mb-2">Peak Hour Optimization</h4>
              <p className="text-sm text-muted-foreground">
                Adjust departure times by 30 minutes to avoid traffic congestion
              </p>
            </div>
            <div className="p-4 border rounded-lg bg-primary/10">
              <h4 className="font-medium text-primary mb-2">Vehicle Reallocation</h4>
              <p className="text-sm text-muted-foreground">
                Move 2 high-capacity vehicles to Route A for better load distribution
              </p>
            </div>
            <div className="p-4 border rounded-lg bg-accent/10">
              <h4 className="font-medium text-accent mb-2">Alternative Routes</h4>
              <p className="text-sm text-muted-foreground">
                New express routes could save 45 minutes daily across Metro Manila
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
      <ExportReportDialog open={exportOpen} onOpenChange={setExportOpen} />
      <DateRangeDialog open={dateRangeOpen} onOpenChange={setDateRangeOpen} />
      <NewRouteDialog open={newRouteOpen} onOpenChange={setNewRouteOpen} />
    </div>
  );
}