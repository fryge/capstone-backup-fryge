import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import { 
  Download, 
  Calendar, 
  Target, 
  TrendingUp,
  AlertTriangle,
  CheckCircle,
  Clock,
  MapPin,
  Fuel
} from "lucide-react";
import ScheduleReportDialog from "@/components/dialogs/ScheduleReportDialog";
import EfficiencyExportDialog from "@/components/dialogs/EfficiencyExportDialog";
import { useToast } from "@/hooks/use-toast";

export default function EfficiencyReport() {
  const [reportType, setReportType] = useState("weekly");
  const [department, setDepartment] = useState("all");
  const [scheduleDialogOpen, setScheduleDialogOpen] = useState(false);
  const [exportDialogOpen, setExportDialogOpen] = useState(false);
  const { toast } = useToast();

  const handleExportPDF = () => {
    setExportDialogOpen(true);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Efficiency Report</h1>
          <p className="text-muted-foreground">
            Comprehensive route optimization and performance analysis
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={handleExportPDF}>
            <Download className="h-4 w-4 mr-2" />
            Export Report
          </Button>
          <Button variant="outline" size="sm" onClick={() => setScheduleDialogOpen(true)}>
            <Calendar className="h-4 w-4 mr-2" />
            Schedule Report
          </Button>
        </div>
      </div>

      {/* Report Filters */}
      <div className="flex gap-4">
        <Select value={reportType} onValueChange={setReportType}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Report Type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="daily">Daily Report</SelectItem>
            <SelectItem value="weekly">Weekly Report</SelectItem>
            <SelectItem value="monthly">Monthly Report</SelectItem>
            <SelectItem value="quarterly">Quarterly Report</SelectItem>
          </SelectContent>
        </Select>

        <Select value={department} onValueChange={setDepartment}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Department" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Departments</SelectItem>
            <SelectItem value="logistics">Logistics</SelectItem>
            <SelectItem value="operations">Operations</SelectItem>
            <SelectItem value="maintenance">Maintenance</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Overall Performance */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-success/10 rounded-lg">
                <Target className="h-8 w-8 text-success" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Overall Efficiency</p>
                <p className="text-3xl font-bold text-success">94.5%</p>
                <p className="text-sm text-success">+2.1% from last week</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-primary/10 rounded-lg">
                <TrendingUp className="h-8 w-8 text-primary" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Improvement Rate</p>
                <p className="text-3xl font-bold text-primary">15.6%</p>
                <p className="text-sm text-primary">Month over month</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-accent/10 rounded-lg">
                <CheckCircle className="h-8 w-8 text-accent" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Target Achievement</p>
                <p className="text-3xl font-bold text-accent">87%</p>
                <p className="text-sm text-accent">13% above baseline</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Detailed Metrics */}
      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Performance Breakdown</CardTitle>
            <CardDescription>Key metrics for route optimization</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div>
              <div className="flex justify-between text-sm mb-2">
                <span className="flex items-center gap-2">
                  <Clock className="h-4 w-4" />
                  Time Efficiency
                </span>
                <span className="font-medium">94%</span>
              </div>
              <Progress value={94} className="h-2" />
            </div>

            <div>
              <div className="flex justify-between text-sm mb-2">
                <span className="flex items-center gap-2">
                  <MapPin className="h-4 w-4" />
                  Distance Optimization
                </span>
                <span className="font-medium">95%</span>
              </div>
              <Progress value={95} className="h-2" />
            </div>

            <div>
              <div className="flex justify-between text-sm mb-2">
                <span className="flex items-center gap-2">
                  <Fuel className="h-4 w-4" />
                  Carbon Emission Efficiency
                </span>
                <span className="font-medium">90%</span>
              </div>
              <Progress value={90} className="h-2" />
            </div>

            <div>
              <div className="flex justify-between text-sm mb-2">
                <span className="flex items-center gap-2">
                  <Target className="h-4 w-4" />
                  Delivery Accuracy
                </span>
                <span className="font-medium">99%</span>
              </div>
              <Progress value={99} className="h-2" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Issues & Recommendations</CardTitle>
            <CardDescription>Areas requiring attention</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-start gap-3 p-3 border rounded-lg">
                <AlertTriangle className="h-5 w-5 text-warning mt-0.5" />
                <div>
                  <p className="font-medium text-sm">Peak Hour Delays</p>
                  <p className="text-xs text-muted-foreground">
                    3 routes experiencing 15% efficiency drop during rush hours
                  </p>
                  <Badge variant="outline" className="mt-1 text-xs">Action Required</Badge>
                </div>
              </div>

              <div className="flex items-start gap-3 p-3 border rounded-lg">
                <CheckCircle className="h-5 w-5 text-success mt-0.5" />
                <div>
                  <p className="font-medium text-sm">Route Consolidation</p>
                  <p className="text-xs text-muted-foreground">
                    Successfully merged 2 underperforming routes
                  </p>
                  <Badge variant="outline" className="mt-1 text-xs">Completed</Badge>
                </div>
              </div>

              <div className="flex items-start gap-3 p-3 border rounded-lg">
                <AlertTriangle className="h-5 w-5 text-warning mt-0.5" />
                <div>
                  <p className="font-medium text-sm">Vehicle Maintenance</p>
                  <p className="text-xs text-muted-foreground">
                    5 vehicles require scheduled maintenance affecting efficiency
                  </p>
                  <Badge variant="outline" className="mt-1 text-xs">Scheduled</Badge>
                </div>
              </div>

              <div className="flex items-start gap-3 p-3 border rounded-lg">
                <CheckCircle className="h-5 w-5 text-success mt-0.5" />
                <div>
                  <p className="font-medium text-sm">New Route Optimization</p>
                  <p className="text-xs text-muted-foreground">
                    AI algorithm improved 4 routes by average 12% efficiency
                  </p>
                  <Badge variant="outline" className="mt-1 text-xs">In Progress</Badge>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Route Comparison */}
      <Card>
        <CardHeader>
          <CardTitle>Route Performance Comparison</CardTitle>
          <CardDescription>Efficiency scores across all active routes</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="grid grid-cols-5 gap-4 text-sm font-medium text-muted-foreground">
              <span>Route</span>
              <span>Efficiency</span>
              <span>Distance</span>
              <span>Time Saved</span>
              <span>Status</span>
            </div>
            
            <div className="grid grid-cols-5 gap-4 items-center py-3 border-t">
              <div>
                <p className="font-medium">Metro Manila Route A</p>
                <p className="text-sm text-muted-foreground">R001</p>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-success font-medium">94%</span>
                <Progress value={94} className="h-2 flex-1" />
              </div>
              <span className="text-sm">190.2 km</span>
              <span className="text-sm">+6.7 hrs</span>
              <Badge className="bg-success text-success-foreground">Excellent</Badge>
            </div>

            <div className="grid grid-cols-5 gap-4 items-center py-3 border-t">
              <div>
                <p className="font-medium">Southern Metro Route</p>
                <p className="text-sm text-muted-foreground">R002</p>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-warning font-medium">89%</span>
                <Progress value={89} className="h-2 flex-1" />
              </div>
              <span className="text-sm">156.9 km</span>
              <span className="text-sm">+4.2 hrs</span>
              <Badge className="bg-warning text-warning-foreground">Good</Badge>
            </div>

            <div className="grid grid-cols-5 gap-4 items-center py-3 border-t">
              <div>
                <p className="font-medium">Northern Metro Route</p>
                <p className="text-sm text-muted-foreground">R003</p>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-success font-medium">96%</span>
                <Progress value={96} className="h-2 flex-1" />
              </div>
              <span className="text-sm">183.2 km</span>
              <span className="text-sm">+8.1 hrs</span>
              <Badge className="bg-success text-success-foreground">Excellent</Badge>
            </div>
          </div>
        </CardContent>
      </Card>

      <ScheduleReportDialog 
        open={scheduleDialogOpen} 
        onOpenChange={setScheduleDialogOpen} 
      />
      
      <EfficiencyExportDialog 
        open={exportDialogOpen} 
        onOpenChange={setExportDialogOpen} 
      />
    </div>
  );
}