import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { signOut } from "firebase/auth";
import { auth } from "../firebase/firebaseConfig";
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
  AlertTriangle,
  Info
} from "lucide-react";
import { InfoCircledIcon } from "@radix-ui/react-icons";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

export default function Dashboard() {
  const [exportOpen, setExportOpen] = useState(false);
  const [addVehicleOpen, setAddVehicleOpen] = useState(false);
  const [newOrderOpen, setNewOrderOpen] = useState(false);
  const { toast } = useToast();
  const navigate = useNavigate();

  const [currentDateTime, setCurrentDateTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentDateTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const formattedDateTime = currentDateTime.toLocaleString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
    second: 'numeric',
    hour12: true,
  });

  // Pagination state for Today's Routes
  const [currentPage, setCurrentPage] = useState(1);
  const routesPerPage = 5; // Display 5 routes per page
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

  // Example data for Today's Routes (expanded to demonstrate pagination)
  const allRoutes = [
    { id: "R001", status: "Routed", vehicle: "EV #1", location: "Quezon City" },
    { id: "R002", status: "To be Routed", vehicle: "EV #3", location: "Makati City" },
    { id: "R003", status: "Routed", vehicle: "EV #2", location: "Pasig City" },
    { id: "R004", status: "Routed", vehicle: "EV #5", location: "Manila" },
    { id: "R005", status: "Routed", vehicle: "EV #4", location: "Cebu City" },
    { id: "R006", status: "To be Routed", vehicle: "EV #6", location: "Davao City" },
    { id: "R007", status: "Routed", vehicle: "EV #7", location: "Baguio City" },
    { id: "R008", status: "Routed", vehicle: "EV #8", location: "Iloilo City" },
    { id: "R009", status: "To be Routed", vehicle: "EV #9", location: "Zamboanga City" },
    { id: "R010", status: "Routed", vehicle: "EV #10", location: "Cagayan de Oro" },
    { id: "R011", status: "Routed", vehicle: "EV #11", location: "Taguig City" },
    { id: "R012", status: "To be Routed", vehicle: "EV #12", location: "Mandaluyong City" },
    { id: "R013", status: "Routed", vehicle: "EV #13", location: "Parañaque City" },
    { id: "R014", status: "Routed", vehicle: "EV #14", location: "Las Piñas City" },
    { id: "R015", status: "To be Routed", vehicle: "EV #15", location: "Muntinlupa City" },
    { id: "R016", status: "Routed", vehicle: "EV #16", location: "Caloocan City" },
    { id: "R017", status: "Routed", vehicle: "EV #17", location: "Malabon City" },
    { id: "R018", status: "To be Routed", vehicle: "EV #18", location: "Navotas City" },
  ];

  // Calculate routes to display for the current page
  const indexOfLastRoute = currentPage * routesPerPage;
  const indexOfFirstRoute = indexOfLastRoute - routesPerPage;
  const currentRoutes = allRoutes.slice(indexOfFirstRoute, indexOfLastRoute);
  const totalPages = Math.ceil(allRoutes.length / routesPerPage);

  const handleNextPage = () => {
    setCurrentPage(prevPage => Math.min(prevPage + 1, totalPages));
  };

  const handlePrevPage = () => {
    setCurrentPage(prevPage => Math.max(prevPage - 1, 1));
  };

  const handleLogout = async () => {
    await signOut(auth);
    localStorage.removeItem("moberLoggedIn");
    localStorage.removeItem("moberUserEmail");
    localStorage.removeItem("moberLoginTime");
    sessionStorage.removeItem("moberLoggedIn");
    sessionStorage.removeItem("moberUserEmail");
    navigate("/login");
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
        <div className="flex gap-2 items-center">
          <span className="text-sm text-muted-foreground">{formattedDateTime}</span>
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
          value="153 km"
          subtitle="132.81 km yesterday"
          icon={<Leaf className="h-6 w-6" />}
          variant="success"
          trend="up"
          trendValue="+15.2%"
          info="Quantifies the total distance saved by using optimized routes compared to a non-optimized baseline. The percentage indicates the improvement from the previous day."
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
                <p className="text-sm text-muted-foreground flex items-center gap-1">
                  Distance Optimized
                  <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger>
                      <Info className="h-3 w-3 text-muted-foreground" />
                    </TooltipTrigger>
                    <TooltipContent>
                      <p className="max-w-xs">
                      Total distance saved by using optimized routes compared to non-optimized routes on a weekly basis. This is calculated by subtracting the total distance of optimized routes from the total distance of non-optimized routes.
                      </p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
                </p>
                <p className="text-2xl font-bold text-success">2,847 km</p>
              </div>
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground flex items-center gap-1">
                  Time Saved
                  <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger>
                      <Info className="h-3 w-3 text-muted-foreground" />
                    </TooltipTrigger>
                    <TooltipContent>
                      <p className="max-w-xs">
                      Total time saved by using optimized routes compared to non-optimized routes on weekly basis. This is calculated by subtracting the total travel time of optimized routes from the total travel time of non-optimized routes.
                      </p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
                </p>
                <p className="text-2xl font-bold text-success">47.3 hrs</p>
              </div>
            </div>
            
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-sm flex items-center gap-1">
                  Route Efficiency
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger>
                        <Info className="h-3 w-3 text-muted-foreground" />
                      </TooltipTrigger>
                      <TooltipContent>
                        <p className="max-w-xs">
                          Overall route efficiency score calculated as: (Time Efficiency × 0.25) + (Distance Optimization × 0.25) + (Carbon Emission Efficiency × 0.25) + (Delivery Accuracy × 0.25), rounded to one decimal place. The change is compared to the previous week.
                        </p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </span>
                <div className="flex flex-col items-end">
                  <Badge variant="outline" className="text-success border-success">94.5% Excellent</Badge>
                  <span className="text-xs text-muted-foreground">92.4% last week, <span className="text-success">+2.1%</span></span>
                </div>
              </div>
              <div className="w-full bg-muted rounded-full h-2">
                <div className="bg-success h-2 rounded-full" style={{ width: '94.5%' }}></div>
              </div>
              <p className="text-xs text-muted-foreground flex items-center gap-1">
                Routes are 94.5% more efficient than standard planning
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger>
                      <Info className="h-3 w-3 text-muted-foreground" />
                    </TooltipTrigger>
                    <TooltipContent>
                      <p className="max-w-xs">
                        <b>Standard Planning:</b> Refers to traditional, non-optimized route generation methods (e.g., manual planning, basic mapping tools). It serves as a baseline to measure the effectiveness of our optimized routes.
                      </p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </p>

              <div className="mt-4">
                <br></br>
                <h4 className="text-sm font-semibold">Performance Tiers:</h4>
                <ul className="list-disc pl-5 text-sm space-y-1">
                  <li><span className="text-success">Excellent (90-100%):</span> Routes are highly optimized, consistently exceeding expectations.</li>
                  <li><span className="text-[#032A6C]">Good (75-89%):</span> Routes are well-optimized, performing efficiently with minor room for improvement.</li>
                  <li><span className="text-[#FAC10C]">Normal/Acceptable (50-74%):</span> Routes meet basic efficiency standards but could benefit from further optimization.</li>
                  <li><span className="text-red-500">Needs Improvement (25-49%):</span> Routes show significant inefficiencies and require immediate attention.</li>
                  <li><span className="text-red-800">Poor (0-24%):</span> Routes are highly inefficient, indicating major issues in planning or execution that need urgent resolution.</li>
                </ul>
              </div>
            </div>

            {/* Removed the duplicate Route Efficiency section here */}

          </CardContent>
        </Card>

        {/* Today's Routes */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Route className="h-5 w-5 text-primary" />
              Today's Routes
            </CardTitle>
            <CardDescription className="flex items-center gap-1">
              Active and planned delivery routes
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger className="cursor-pointer">
                    <Info className="h-3 w-3 text-muted-foreground" />
                  </TooltipTrigger>
                  <TooltipContent className="space-y-2">
                    <p><span className="font-semibold">Routed:</span> Route has been dispatched and is currently in progress or completed.</p>
                    <p><span className="font-semibold">To be Routed:</span> Route is scheduled and awaiting dispatch.</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </CardDescription>
          </CardHeader>
          <CardContent className="max-h-[300px] min-h-[300px] overflow-y-auto">
            <div className="space-y-3">
              {currentRoutes.map((route) => (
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
                  <Badge variant={route.status === "Routed" ? "default" : "outline"}>
                    {route.status}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
          <div className="flex justify-center items-center p-4 border-t space-x-4">
            <Button variant="outline" onClick={handlePrevPage} disabled={currentPage === 1} className="w-24">
              Previous
            </Button>
            <span className="text-sm text-muted-foreground">
              Page {currentPage} of {totalPages}
            </span>
            <Button variant="outline" onClick={handleNextPage} disabled={currentPage === totalPages} className="w-24">
              Next
            </Button>
          </div>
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

        {/* Performance Breakdown */}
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
            <CardDescription>Key metrics for route optimization</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm">Time Efficiency</span>
                </div>
                <span className="font-medium">94%</span>
              </div>
              <div className="w-full bg-success rounded-full h-2">
                <div className="bg-[#032A6C] h-2 rounded-full" style={{ width: '94%' }}></div>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm">Distance Optimization</span>
                </div>
                <span className="font-medium">95%</span>
              </div>
              <div className="w-full bg-success rounded-full h-2">
                <div className="bg-[#032A6C] h-2 rounded-full" style={{ width: '95%' }}></div>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Leaf className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm">Carbon Emission Efficiency</span>
                </div>
                <span className="font-medium">90%</span>
              </div>
              <div className="w-full bg-success rounded-full h-2">
                <div className="bg-[#032A6C] h-2 rounded-full" style={{ width: '90%' }}></div>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Package className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm">Delivery Accuracy</span>
                </div>
                <span className="font-medium">99%</span>
              </div>
              <div className="w-full bg-success rounded-full h-2">
                <div className="bg-[#032A6C] h-2 rounded-full" style={{ width: '99%' }}></div>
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
