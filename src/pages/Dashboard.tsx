import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { StatCard } from "@/components/ui/stat-card";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ExportReportDialog } from "@/components/dialogs/ExportReportDialog";
import { useToast } from "@/hooks/use-toast";
import { 
  Truck, 
  Route, 
  Package, 
  Zap, 
  Leaf, 
  TrendingUp,
  MapPin,
  Clock,
  BarChart3,
  AlertTriangle
} from "lucide-react";

export default function Dashboard() {
  const [exportOpen, setExportOpen] = useState(false);
  const [addVehicleOpen, setAddVehicleOpen] = useState(false);
  const [newOrderOpen, setNewOrderOpen] = useState(false);
  const { toast } = useToast();
  const navigate = useNavigate();

  // ✅ State for Active Routes metrics
  const [activeRoutes, setActiveRoutes] = useState({
    today: 0,
    yesterday: 0,
    percentage_change: 0
  });

  // ✅ Fetch metrics from backend
  useEffect(() => {
    const fetchActiveRoutes = async () => {
      try {
        const res = await axios.get("http://localhost:3001/api/metrics/active-routes");
        setActiveRoutes(res.data);
      } catch (err) {
        console.error("Error fetching active routes metrics:", err);
      }
    };

    fetchActiveRoutes();

    // Optional: auto-refresh every 30 seconds
    const interval = setInterval(fetchActiveRoutes, 30000);
    return () => clearInterval(interval);
  }, []);

  // ✅ State for Pending Orders metrics
const [pendingOrders, setPendingOrders] = useState({
  today: 0,
  yesterday: 0,
  percentage_change: 0
});

// ✅ Fetch pending orders metrics
useEffect(() => {
  const fetchPendingOrders = async () => {
    try {
      const res = await axios.get("http://localhost:3001/api/metrics/pending-orders");
      setPendingOrders(res.data);
    } catch (err) {
      console.error("Error fetching pending orders metrics:", err);
    }
  };

  fetchPendingOrders();

  // Auto-refresh every 30 seconds (real-time feel)
  const interval = setInterval(fetchPendingOrders, 30000);
  return () => clearInterval(interval);
}, []);


  const handleNewRouteClick = () => {
    navigate('/routes', { state: { openNewRouteDialog: true } });
  };

  const handleAddVehicleClick = () => {
    navigate('/vehicles', { state: { openAddVehicleDialog: true } });
  };

  const handleNewOrderClick = () => {
    navigate('/orders', { state: { openNewOrderDialog: true } });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Route Operations Dashboard</h1>
          <p className="text-muted-foreground">
            Monitor route performance, delivery efficiency, and optimization metrics
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => setExportOpen(true)}>
            <BarChart3 className="h-4 w-4 mr-2" />
            Export Report
          </Button>
          <Button size="sm" onClick={handleNewRouteClick}>
            <Route className="h-4 w-4 mr-2" />
            Plan New Route
          </Button>
        </div>
      </div>

      {/* Key Stats */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {/* ✅ Active Routes Card (Dynamic) */}
        <StatCard
          title="Active Routes"
          value={activeRoutes.today}
          subtitle={`${activeRoutes.yesterday} from yesterday`}
          icon={<Route className="h-6 w-6" />}
          variant={activeRoutes.percentage_change >= 0 ? "success" : "destructive"}
          trend={activeRoutes.percentage_change >= 0 ? "up" : "down"}
          trendValue={`${activeRoutes.percentage_change >= 0 ? "+" : ""}${activeRoutes.percentage_change}%`}
        />

        <StatCard
          title="Pending Orders"
          value={pendingOrders.today}
          subtitle={`${pendingOrders.yesterday} from yesterday`}
          icon={<Package className="h-6 w-6" />}
          variant={pendingOrders.percentage_change >= 0 ? "warning" : "success"}
          trend={pendingOrders.percentage_change >= 0 ? "up" : "down"}
          trendValue={`${pendingOrders.percentage_change >= 0 ? "+" : ""}${pendingOrders.percentage_change}%`}
        />

        <StatCard
          title="Route Efficiency"
          value="94.2%"
          subtitle="This week"
          icon={<TrendingUp className="h-6 w-6" />}
          variant="warning"
          trend="up"
          trendValue="+2.1%"
        />
        <StatCard
          title="Distance Saved"
          value="1,847 km"
          subtitle="Through optimization"
          icon={<Leaf className="h-6 w-6" />}
          variant="success"
          trend="up"
          trendValue="+15.2%"
        />
      </div>

      {/* Environmental Impact & Route Overview */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Environmental Impact */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Leaf className="h-5 w-5 text-success" />
              Route Optimization Impact
            </CardTitle>
            <CardDescription>
              Efficiency gains through smart routing
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground">Distance Optimized</p>
                <p className="text-2xl font-bold text-success">2,847 km</p>
              </div>
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground">Time Saved</p>
                <p className="text-2xl font-bold text-success">47.3 hrs</p>
              </div>
            </div>
            
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-sm">Route Efficiency</span>
                <Badge variant="outline" className="text-success border-success">94% Excellent</Badge>
              </div>
              <div className="w-full bg-muted rounded-full h-2">
                <div className="bg-success h-2 rounded-full" style={{ width: '94%' }}></div>
              </div>
              <p className="text-xs text-muted-foreground">
                Routes are 94% more efficient than standard planning
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Today's Routes */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Route className="h-5 w-5 text-primary" />
              Today's Routes
            </CardTitle>
            <CardDescription>
              Active and planned delivery routes
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {[ // static example
                { id: "R001", status: "Active", vehicle: "EV #1", location: "Quezon City", progress: 75 },
                { id: "R002", status: "Planned", vehicle: "EV #3", location: "Makati City", progress: 0 },
                { id: "R003", status: "Active", vehicle: "EV #2", location: "Pasig City", progress: 45 },
                { id: "R004", status: "Completed", vehicle: "EV #5", location: "Manila", progress: 100 },
              ].map((route) => (
                <div key={route.id} className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                  <div className="flex items-center gap-3">
                    <div className="w-2 h-2 rounded-full bg-primary"></div>
                    <div>
                      <p className="font-medium text-sm">{route.id} - {route.vehicle}</p>
                      <p className="text-xs text-muted-foreground flex items-center gap-1">
                        <MapPin className="h-3 w-3" />
                        {route.location}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <Badge 
                      variant={route.status === "Active" ? "default" : route.status === "Completed" ? "secondary" : "outline"}
                      className="text-xs"
                    >
                      {route.status}
                    </Badge>
                    <p className="text-xs text-muted-foreground mt-1">{route.progress}%</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Alerts and Performance */}
      <div className="grid gap-6 md:grid-cols-3">
        {/* Quick Actions */}
        <Card>
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Button variant="outline" className="w-full justify-start" onClick={handleNewRouteClick}>
              <Route className="h-4 w-4 mr-2" />
              Create New Route
            </Button>
            <Button variant="outline" className="w-full justify-start" onClick={handleAddVehicleClick}>
              <Truck className="h-4 w-4 mr-2" />
              Add Vehicle
            </Button>
            <Button variant="outline" className="w-full justify-start" onClick={handleNewOrderClick}>
              <Package className="h-4 w-4 mr-2" />
              New Order
            </Button>
            <Button variant="outline" className="w-full justify-start" onClick={() => navigate('/analytics')}>
              <BarChart3 className="h-4 w-4 mr-2" />
              View Analytics
            </Button>
          </CardContent>
        </Card>

        {/* System Alerts */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-warning" />
              System Alerts
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-start gap-3 p-3 bg-warning/10 rounded-lg border border-warning/20">
              <div className="w-2 h-2 rounded-full bg-warning mt-2"></div>
              <div>
                <p className="text-sm font-medium">Low Battery Alert</p>
                <p className="text-xs text-muted-foreground">EV #4 battery at 15%</p>
                <p className="text-xs text-muted-foreground">2 minutes ago</p>
              </div>
            </div>
            <div className="flex items-start gap-3 p-3 bg-muted/50 rounded-lg">
              <div className="w-2 h-2 rounded-full bg-muted-foreground mt-2"></div>
              <div>
                <p className="text-sm font-medium">Route Completed</p>
                <p className="text-xs text-muted-foreground">R003 finished successfully</p>
                <p className="text-xs text-muted-foreground">15 minutes ago</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Performance */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-success" />
              Performance
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>On-time Delivery</span>
                <span className="font-medium">98.1%</span>
              </div>
              <div className="w-full bg-muted rounded-full h-2">
                <div className="bg-success h-2 rounded-full" style={{ width: '98%' }}></div>
              </div>
            </div>
            
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>Fleet Utilization</span>
                <span className="font-medium">87.5%</span>
              </div>
              <div className="w-full bg-muted rounded-full h-2">
                <div className="bg-primary h-2 rounded-full" style={{ width: '87%' }}></div>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>Energy Efficiency</span>
                <span className="font-medium">94.2%</span>
              </div>
              <div className="w-full bg-muted rounded-full h-2">
                <div className="bg-accent h-2 rounded-full" style={{ width: '94%' }}></div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Dialog */}
      <ExportReportDialog open={exportOpen} onOpenChange={setExportOpen} />
    </div>
  );
}
