import { useState } from "react";
import { ExportReportDialog } from "@/components/dialogs/ExportReportDialog";
import { NewRouteDialog } from "@/components/dialogs/NewRouteDialog";
import { DateRangeDialog } from "@/components/dialogs/DateRangeDialog";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { 
  Plus, 
  Search, 
  Filter, 
  MapPin, 
  Clock, 
  Truck, 
  Route as RouteIcon,
  Eye,
  Edit,
  Trash2,
  MoreHorizontal,
  Navigation,
  Calendar,
  Download
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const routes = [
  {
    id: "R001",
    name: "Metro Manila Route A",
    date: "15/08/2025",
    status: "Active",
    vehicles: 6,
    deliveries: 33,
    distance: "190.238 km",
    estimatedTime: "6h 45m",
    driver: "Michael Jugo",
    efficiency: 94,
    locations: ["Quezon City", "Manila", "Makati"],
  },
  {
    id: "R002", 
    name: "Southern Metro Route",
    date: "15/08/2025",
    status: "Planned",
    vehicles: 4,
    deliveries: 25,
    distance: "156.892 km", 
    estimatedTime: "5h 30m",
    driver: "Rogelio Angeles",
    efficiency: 89,
    locations: ["Pasig", "Taguig", "Paranaque"],
  },
  {
    id: "R003",
    name: "Northern Metro Route",
    date: "14/08/2025", 
    status: "Completed",
    vehicles: 7,
    deliveries: 41,
    distance: "183.232 km",
    estimatedTime: "7h 15m",
    driver: "Carlo Concepcion",
    efficiency: 96,
    locations: ["Caloocan", "Malabon", "Navotas"],
  },
  {
    id: "R004",
    name: "East Metro Express",
    date: "14/08/2025",
    status: "Completed", 
    vehicles: 5,
    deliveries: 29,
    distance: "142.567 km",
    estimatedTime: "4h 50m",
    driver: "Gary Salazar",
    efficiency: 91,
    locations: ["Marikina", "San Juan", "Mandaluyong"],
  },
  {
    id: "R005",
    name: "Weekend Special Route",
    date: "13/08/2025",
    status: "Failed",
    vehicles: 3,
    deliveries: 18,
    distance: "98.451 km",
    estimatedTime: "3h 20m",
    driver: "Arvin Pagarao",
    efficiency: 67,
    locations: ["Pasay", "Las Pinas", "Muntinlupa"],
  },
];

export default function RouteManagement() {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [showExportDialog, setShowExportDialog] = useState(false);
  const [showNewRouteDialog, setShowNewRouteDialog] = useState(false);
  const [showDateRangeDialog, setShowDateRangeDialog] = useState(false);

  const getStatusColor = (status: string) => {
    switch (status) {
      case "Active":
        return "bg-success text-success-foreground";
      case "Planned":
        return "bg-primary text-primary-foreground";
      case "Completed":
        return "bg-secondary text-secondary-foreground";
      case "Failed":
        return "bg-destructive text-destructive-foreground";
      default:
        return "bg-muted text-muted-foreground";
    }
  };

  const getEfficiencyColor = (efficiency: number) => {
    if (efficiency >= 90) return "text-success";
    if (efficiency >= 75) return "text-warning";
    return "text-destructive";
  };

  const filteredRoutes = routes.filter(route => {
    const matchesSearch = route.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         route.driver.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         route.id.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === "all" || route.status.toLowerCase() === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Route Management</h1>
          <p className="text-muted-foreground">
            Plan, optimize, and monitor delivery routes for maximum efficiency
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => setShowExportDialog(true)}>
            <Download className="h-4 w-4 mr-2" />
            Export Routes
          </Button>
          <Button size="sm" onClick={() => setShowNewRouteDialog(true)}>
            <Plus className="h-4 w-4 mr-2" />
            New Route
          </Button>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <RouteIcon className="h-5 w-5 text-primary" />
              <div>
                <p className="text-sm text-muted-foreground">Total Routes</p>
                <p className="text-2xl font-bold">23</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Navigation className="h-5 w-5 text-success" />
              <div>
                <p className="text-sm text-muted-foreground">Active Routes</p>
                <p className="text-2xl font-bold">6</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <MapPin className="h-5 w-5 text-warning" />
              <div>
                <p className="text-sm text-muted-foreground">Total Distance</p>
                <p className="text-2xl font-bold">1,847 km</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-accent" />
              <div>
                <p className="text-sm text-muted-foreground">Avg. Efficiency</p>
                <p className="text-2xl font-bold">92.4%</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters and Search */}
      <Card>
        <CardHeader>
          <CardTitle>Route Operations</CardTitle>
          <CardDescription>
            Search, filter, and manage your delivery routes
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col md:flex-row gap-4 mb-6">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search routes, drivers, or route IDs..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <div className="flex gap-2">
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-[150px]">
                  <Filter className="h-4 w-4 mr-2" />
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="planned">Planned</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                  <SelectItem value="failed">Failed</SelectItem>
                </SelectContent>
              </Select>
              <Button variant="outline" size="sm" onClick={() => setShowDateRangeDialog(true)}>
                <Calendar className="h-4 w-4 mr-2" />
                Date Range
              </Button>
            </div>
          </div>

          {/* Routes Table */}
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Route Info</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Assignment</TableHead>
                  <TableHead>Performance</TableHead>
                  <TableHead>Locations</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredRoutes.map((route) => (
                  <TableRow key={route.id}>
                    <TableCell>
                      <div>
                        <p className="font-medium">{route.name}</p>
                        <p className="text-sm text-muted-foreground">{route.id}</p>
                        <div className="flex items-center gap-4 text-xs text-muted-foreground mt-1">
                          <span className="flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            {route.date}
                          </span>
                          <span className="flex items-center gap-1">
                            <MapPin className="h-3 w-3" />
                            {route.distance}
                          </span>
                          <span className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {route.estimatedTime}
                          </span>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge className={getStatusColor(route.status)}>
                        {route.status}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div>
                        <p className="font-medium text-sm">{route.driver}</p>
                        <div className="flex items-center gap-4 text-xs text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <Truck className="h-3 w-3" />
                            {route.vehicles} vehicles
                          </span>
                          <span>{route.deliveries} deliveries</span>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div>
                        <p className={`font-medium text-sm ${getEfficiencyColor(route.efficiency)}`}>
                          {route.efficiency}% Efficiency
                        </p>
                        <div className="w-full bg-muted rounded-full h-1.5 mt-1">
                          <div 
                            className="bg-current h-1.5 rounded-full" 
                            style={{ width: `${route.efficiency}%` }}
                          ></div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {route.locations.slice(0, 2).map((location) => (
                          <Badge key={location} variant="outline" className="text-xs">
                            {location}
                          </Badge>
                        ))}
                        {route.locations.length > 2 && (
                          <Badge variant="outline" className="text-xs">
                            +{route.locations.length - 2}
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="sm">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem>
                            <Eye className="h-4 w-4 mr-2" />
                            View Details
                          </DropdownMenuItem>
                          <DropdownMenuItem>
                            <Edit className="h-4 w-4 mr-2" />
                            Edit Route
                          </DropdownMenuItem>
                          <DropdownMenuItem>
                            <Navigation className="h-4 w-4 mr-2" />
                            Optimize
                          </DropdownMenuItem>
                          <DropdownMenuItem className="text-destructive">
                            <Trash2 className="h-4 w-4 mr-2" />
                            Delete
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

      {/* Dialogs */}
      <ExportReportDialog 
        open={showExportDialog} 
        onOpenChange={setShowExportDialog}
      />
      <NewRouteDialog 
        open={showNewRouteDialog} 
        onOpenChange={setShowNewRouteDialog}
      />
      <DateRangeDialog 
        open={showDateRangeDialog} 
        onOpenChange={setShowDateRangeDialog}
      />
    </div>
  );
}