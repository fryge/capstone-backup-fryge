import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { signOut } from "firebase/auth";
import { auth } from "../firebase/firebaseConfig";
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
  MapPin,
  Info
} from "lucide-react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

export default function Dashboard() {
  const [exportOpen, setExportOpen] = useState(false);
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
  const routesPerPage = 5;

  // ✅ State for all dashboard metrics
  const [dashboardMetrics, setDashboardMetrics] = useState({
    activeRoutes: { today: 0, yesterday: 0, percentage_change: 0 },
    pendingOrders: { today: 0, yesterday: 0, percentage_change: 0 },
    vehiclesUtilized: { today: 0, total: 0, yesterday: 0, percentage_change: 0 },
    averageStops: { today: 0, yesterday: 0, percentage_change: 0 }
  });

  // ✅ State for today's routes from backend
  const [todayRoutes, setTodayRoutes] = useState([]);
  const [routesLoading, setRoutesLoading] = useState(true);

  const [loading, setLoading] = useState(true);

  // ✅ Fetch all dashboard metrics
  useEffect(() => {
    const fetchDashboardMetrics = async () => {
      try {
        setLoading(true);
        const res = await axios.get("http://localhost:3001/api/metrics/dashboard");
        setDashboardMetrics(res.data);
      } catch (err) {
        console.error("Error fetching dashboard metrics:", err);
        toast({
          title: "Error",
          description: "Failed to load dashboard metrics",
          variant: "destructive",
        });
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardMetrics();

    // Auto-refresh every 30 seconds
    const interval = setInterval(fetchDashboardMetrics, 30000);
    return () => clearInterval(interval);
  }, [toast]);

  // ✅ Fetch today's routes from backend
  useEffect(() => {
    const fetchTodayRoutes = async () => {
      try {
        setRoutesLoading(true);
        const today = new Date().toISOString().split('T')[0];
        const res = await axios.get(`http://localhost:3001/api/routes?date=${today}`);
        
        // Transform the backend data to match frontend format
        const transformedRoutes = res.data.map(route => ({
          id: route.route_id,
          name: route.route_name,
          vehicle: route.vehicle_id,
          locations: route.locations || [],
          stops: route.number_of_orders || 0,
          distance: route.total_distance_km,
          time: route.total_estimated_time_min
        }));
        
        setTodayRoutes(transformedRoutes);
      } catch (err) {
        console.error("Error fetching today's routes:", err);
        toast({
          title: "Error",
          description: "Failed to load today's routes",
          variant: "destructive",
        });
      } finally {
        setRoutesLoading(false);
      }
    };

    fetchTodayRoutes();
  }, [toast]);

  const handleNewRouteClick = () => {
    navigate('/routes', { state: { openNewRouteDialog: true } });
  };

  const handleAddVehicleClick = () => {
    navigate('/vehicles', { state: { openAddVehicleDialog: true } });
  };

  const handleNewOrderClick = () => {
    navigate('/orders', { state: { openNewOrderDialog: true } });
  };

  // Calculate routes to display for the current page
  const indexOfLastRoute = currentPage * routesPerPage;
  const indexOfFirstRoute = indexOfLastRoute - routesPerPage;
  const currentRoutes = todayRoutes.slice(indexOfFirstRoute, indexOfLastRoute);
  const totalPages = Math.ceil(todayRoutes.length / routesPerPage);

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

  const { activeRoutes, pendingOrders, vehiclesUtilized, averageStops } = dashboardMetrics;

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

          <Button size="sm" onClick={handleNewRouteClick}>
            <Route className="h-4 w-4 mr-2" />
            Plan New Route
          </Button>
        </div>
      </div>

      {/* Key Stats */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {/* Active Routes Card */}
        <StatCard
          title="Active Routes"
          value={loading ? "..." : activeRoutes.today}
          subtitle={`${loading ? "..." : activeRoutes.yesterday} from yesterday`}
          icon={<Route className="h-6 w-6" />}
          variant={activeRoutes.percentage_change >= 0 ? "success" : "destructive"}
          trend={activeRoutes.percentage_change >= 0 ? "up" : "down"}
          trendValue={loading ? "" : `${activeRoutes.percentage_change >= 0 ? "+" : ""}${activeRoutes.percentage_change}%`}
        />

        {/* Pending Orders Card */}
        <StatCard
          title="Pending Orders"
          value={loading ? "..." : pendingOrders.today}
          subtitle={`${loading ? "..." : pendingOrders.yesterday} from yesterday`}
          icon={<Package className="h-6 w-6" />}
          variant={pendingOrders.percentage_change >= 0 ? "warning" : "success"}
          trend={pendingOrders.percentage_change >= 0 ? "up" : "down"}
          trendValue={loading ? "" : `${pendingOrders.percentage_change >= 0 ? "+" : ""}${pendingOrders.percentage_change}%`}
        />

        {/* Vehicles Utilized Card */}
        <StatCard
          title="Vehicles Utilized"
          value={loading ? "..." : `${vehiclesUtilized.today}/${vehiclesUtilized.total}`}
          subtitle={`${loading ? "..." : vehiclesUtilized.yesterday} from yesterday`}
          icon={<Truck className="h-6 w-6" />}
          variant={vehiclesUtilized.percentage_change >= 0 ? "success" : "destructive"}
          trend={vehiclesUtilized.percentage_change >= 0 ? "up" : "down"}
          trendValue={loading ? "" : `${vehiclesUtilized.percentage_change >= 0 ? "+" : ""}${vehiclesUtilized.percentage_change}%`}
          info="Number of vehicles actively used in routes compared to total available fleet"
        />

        {/* Average Stops per Route Card */}
        <StatCard
          title="Average Stops per Route"
          value={loading ? "..." : averageStops.today.toFixed(1)}
          subtitle={`${loading ? "..." : averageStops.yesterday.toFixed(1)} from yesterday`}
          icon={<MapPin className="h-6 w-6" />}
          variant={averageStops.percentage_change >= 0 ? "success" : "destructive"}
          trend={averageStops.percentage_change >= 0 ? "up" : "down"}
          trendValue={loading ? "" : `${averageStops.percentage_change >= 0 ? "+" : ""}${averageStops.percentage_change}%`}
          info="Average number of delivery stops per route, indicating route density and efficiency"
        />
      </div>

      {/* Quick Actions & Today's Routes */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Quick Actions - REPLACED Route Optimization Impact */}
        <Card>
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Button variant="outline" className="w-full justify-start h-14 text-base" onClick={handleNewRouteClick}>
              <Route className="h-5 w-5 mr-3" />
              Create New Route
            </Button>
            <Button variant="outline" className="w-full justify-start h-14 text-base" onClick={handleAddVehicleClick}>
              <Truck className="h-5 w-5 mr-3" />
              Add Vehicle
            </Button>
            <Button variant="outline" className="w-full justify-start h-14 text-base" onClick={handleNewOrderClick}>
              <Package className="h-5 w-5 mr-3" />
              New Order
            </Button>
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
          <CardContent className="max-h-[300px] min-h-[300px] overflow-y-auto">
            {routesLoading ? (
              <div className="flex items-center justify-center h-32">
                <p className="text-muted-foreground">Loading routes...</p>
              </div>
            ) : currentRoutes.length === 0 ? (
              <div className="flex items-center justify-center h-32">
                <p className="text-muted-foreground">No routes for today</p>
              </div>
            ) : (
              <div className="space-y-3">
                {currentRoutes.map((route) => (
                  <div key={route.id} className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                    <div className="flex items-center gap-3">
                      <div className="w-2 h-2 rounded-full bg-primary"></div>
                      <div>
                        <p className="font-medium text-sm">{route.id} - {route.vehicle}</p>
                        <p className="text-xs text-muted-foreground flex items-center gap-1">
                          <MapPin className="h-3 w-3" />
                          {route.locations && route.locations.length > 0 
                            ? route.locations.join(', ') 
                            : 'No locations specified'
                          }
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
          {todayRoutes.length > routesPerPage && (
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
          )}
        </Card>
      </div>

      {/* Dialog */}
      <ExportReportDialog open={exportOpen} onOpenChange={setExportOpen} />
    </div>
  );
}