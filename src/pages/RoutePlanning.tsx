import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { RouteMapView } from "@/components/route-planning/RouteMapView";
import { RoutePlanningDialog } from "@/components/route-planning/RoutePlanningDialog";
import { toast } from "sonner";
import axios from "axios";
import { 
  Search, 
  Filter, 
  MapPin, 
  Clock, 
  Truck, 
  Route as RouteIcon,
  Map
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

// Helper functions for data validation
const formatNumber = (value: any, decimals: number = 1): string => {
  if (typeof value === 'number') {
    return value.toFixed(decimals);
  }
  if (typeof value === 'string') {
    const num = parseFloat(value);
    return isNaN(num) ? `0.${'0'.repeat(decimals)}` : num.toFixed(decimals);
  }
  return `0.${'0'.repeat(decimals)}`;
};

const formatDuration = (minutes: any): string => {
  const mins = typeof minutes === 'number' ? minutes : parseInt(minutes) || 0;
  return `${Math.floor(mins / 60)}h ${mins % 60}m`;
};

export default function RoutePlanning() {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [selectedRoute, setSelectedRoute] = useState<string | null>(null);

  // Stats state
  const [totalOrders, setTotalOrders] = useState(0);
  const [vehiclesUsed, setVehiclesUsed] = useState(0);
  const [avgOrdersPerVehicle, setAvgOrdersPerVehicle] = useState(0);

  // Routes data from backend
  const [routesData, setRoutesData] = useState<any[]>([]);

  // Fetch stats from backend
  useEffect(() => {
    const fetchStats = async () => {
      try {
        const ordersRes = await axios.get("http://localhost:3001/api/orders");
        const orders = Array.isArray(ordersRes.data) ? ordersRes.data : [];
        const assignedOrders = orders.filter((o: any) => o.status === "assigned").length;

        const vehiclesRes = await axios.get("http://localhost:3001/api/vehicles");
        const vehicles = Array.isArray(vehiclesRes.data) ? vehiclesRes.data : [];
        const assignedVehicles = vehicles.filter((v: any) => v.status === "assigned").length;

        setTotalOrders(assignedOrders);
        setVehiclesUsed(assignedVehicles);
        setAvgOrdersPerVehicle(assignedVehicles > 0 ? Math.round(assignedOrders / assignedVehicles) : 0);
      } catch (err) {
        console.error("Error fetching stats:", err);
        toast.error("Failed to fetch stats");
      }
    };

    fetchStats();
  }, []);

  // Fetch routes from backend
  useEffect(() => {
    const fetchRoutes = async () => {
      try {
        const res = await axios.get("http://localhost:3001/api/routes");
        setRoutesData(res.data);
      } catch (err) {
        console.error("Error fetching routes:", err);
        toast.error("Failed to fetch routes");
      }
    };

    fetchRoutes();
  }, []);

  const getStatusColor = (status: string) => {
    switch (status) {
      case "Active": return "bg-success text-success-foreground";
      case "Planned": return "bg-primary text-primary-foreground";
      case "Completed": return "bg-secondary text-secondary-foreground";
      case "Failed": return "bg-destructive text-destructive-foreground";
      default: return "bg-muted text-muted-foreground";
    }
  };

  const getOptimizationColor = (level: string) => {
    switch (level) {
      case "High": return "text-success";
      case "Medium": return "text-warning";
      case "Low": return "text-destructive";
      default: return "text-muted-foreground";
    }
  };

  // Handle row click
  const handleRowClick = (routeId: string) => {
    setSelectedRoute(routeId);
  };

  // Clear selected route
  const handleClearSelection = () => {
    setSelectedRoute(null);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Route Planning</h1>
          <p className="text-muted-foreground">
            Create and optimize delivery routes for maximum efficiency
          </p>
        </div>
        <div className="flex gap-2">
          {selectedRoute && (
            <Button variant="outline" onClick={handleClearSelection}>
              Show All Routes
            </Button>
          )}
          <RoutePlanningDialog onRouteCreated={() => {
            toast.success("Route created! Refresh the page to see updates.");
          }} />
        </div>
      </div>

      {/* Quick Stats Cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardContent className="p-4 flex items-center gap-2">
            <RouteIcon className="h-5 w-5 text-primary" />
            <div>
              <p className="text-sm text-muted-foreground">Total Orders Assigned</p>
              <p className="text-2xl font-bold">{totalOrders}</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 flex items-center gap-2">
            <Truck className="h-5 w-5 text-success" />
            <div>
              <p className="text-sm text-muted-foreground">Vehicles Used</p>
              <p className="text-2xl font-bold">{vehiclesUsed}</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 flex items-center gap-2">
            <Map className="h-5 w-5 text-warning" />
            <div>
              <p className="text-sm text-muted-foreground">Avg. Orders per Vehicle</p>
              <p className="text-2xl font-bold">{avgOrdersPerVehicle}</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 flex items-center gap-2">
            <Clock className="h-5 w-5 text-accent" />
            <div>
              <p className="text-sm text-muted-foreground">Efficiency Gain</p>
              <p className="text-2xl font-bold">+23%</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Map View */}
      <Card>
        <CardContent className="p-4">
          <RouteMapView 
            selectedRoute={selectedRoute} 
            onRouteSelect={setSelectedRoute}
          />
        </CardContent>
      </Card>

      {/* Main Route Table */}
      <Card>
        <CardHeader>
          <CardTitle>Route Planning & Optimization</CardTitle>
          <CardDescription>
            Plan, create, and optimize delivery routes with advanced algorithms
          </CardDescription>
        </CardHeader>
        <CardContent>
          {/* Search and Filters */}
          <div className="flex flex-col md:flex-row gap-4 mb-6">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search routes, drivers, locations..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm">
                Date Range
              </Button>
            </div>
          </div>

          {/* Routes Table */}
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Route Information</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Number of Orders</TableHead>
                  <TableHead>Locations</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {routesData.map((route) => (
                  <TableRow 
                    key={route.route_id}
                    className={`cursor-pointer hover:bg-muted/50 ${
                      selectedRoute === route.route_id ? 'bg-primary/10' : ''
                    }`}
                    onClick={() => handleRowClick(route.route_id)}
                  >
                    <TableCell>
                      <div>
                        <p className="font-medium">{route.route_name}</p>
                        <p className="text-sm text-muted-foreground">{route.route_id}</p>
                        <div className="flex items-center gap-4 text-xs text-muted-foreground mt-1">
                          <span className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {formatDuration(route.total_estimated_time_min)}
                          </span>
                          <span className="flex items-center gap-1">
                            <MapPin className="h-3 w-3" />
                            {formatNumber(route.total_distance_km, 1)} km
                          </span>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge className={getStatusColor("Planned")}>
                        Planned
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div>
                        <p className="font-medium text-sm">{route.vehicle_id}</p>
                        <div className="flex items-center gap-4 text-xs text-muted-foreground">
                          <span>{route.total_stops || 0} orders</span>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {/* Show first 2 locations from optimized_stops if available */}
                        {route.optimized_stops?.slice(0, 2).map((stop: any) => (
                          <Badge key={stop.stop_number} variant="outline" className="text-xs">
                            {stop.city || stop.address}
                          </Badge>
                        ))}
                        {(!route.optimized_stops && route.locations?.slice(0, 2).map((city: string) => (
                          <Badge key={city} variant="outline" className="text-xs">
                            {city}
                          </Badge>
                        )))}
                        {(route.optimized_stops?.length > 2 || route.locations?.length > 2) && (
                          <Badge variant="outline" className="text-xs">
                            +{(route.optimized_stops?.length || route.locations?.length || 0) - 2}
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button 
                            variant="ghost" 
                            size="sm"
                            onClick={(e) => e.stopPropagation()} // Prevent row click when clicking dropdown
                          >
                            More
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={(e) => e.stopPropagation()}>
                            View Details
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={(e) => e.stopPropagation()}>
                            Edit Route
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}