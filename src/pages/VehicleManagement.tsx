import { useState, useEffect } from "react";
import { useLocation } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Switch } from "@/components/ui/switch";
import { 
  Plus, 
  Search, 
  Filter, 
  Truck, 
  Battery,
  User,
  MapPin,
  Settings,
  Eye,
  Edit,
  Trash2,
  MoreHorizontal,
  AlertTriangle,
  Zap,
  UserPlus // Add this import
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { AddVehicleDialog } from "@/components/dialogs/AddVehicleDialog";
import { FleetSettingsDialog } from "@/components/dialogs/FleetSettingsDialog";
import { AddDriverDialog } from "@/components/dialogs/AddDriverDialog";

export default function VehicleManagement() {
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [addVehicleOpen, setAddVehicleOpen] = useState(false);
  const [fleetSettingsOpen, setFleetSettingsOpen] = useState(false);
  const [addDriverOpen, setAddDriverOpen] = useState(false); // Add this state
  const [fleetVehicles, setFleetVehicles] = useState(vehicles); // Convert vehicles to state
  const location = useLocation();
  const handleToggleAvailable = async (vehicleId: string, newValue: boolean) => {
  try {
    // Optimistic update (update UI immediately)
    setVehicles(prev =>
      prev.map(v =>
        v.id === vehicleId ? { ...v, isAvailable: newValue } : v
      )
    );

    // Send update to backend
    const res = await fetch(`http://localhost:3001/api/vehicles/${vehicleId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isAvailable: newValue }),
    });

    if (!res.ok) {
      throw new Error("Failed to update availability");
    }

    const updatedVehicle = await res.json();

    // Sync state with backend response
    setVehicles(prev =>
      prev.map(v => (v.id === vehicleId ? updatedVehicle : v))
    );
  } catch (err) {
    console.error("Error updating availability:", err);
  }
};

//for auto reload of newly added vehicle
const handleVehicleAdded = (newVehicle: any) => {
    // Option 1: safer → re-fetch backend
    //fetchVehicles();

    // Option 2: instant → append new one
    setVehicles((prev) => [...prev, newVehicle]);
  };


  // Fetch vehicles from backend
  useEffect(() => {
    const fetchVehicles = async () => {
      try {
        setLoading(true);
        const query = new URLSearchParams();
        if (searchTerm) query.append("search", searchTerm);
        if (statusFilter !== "all") query.append("status", statusFilter);
        if (typeFilter !== "all") query.append("type", typeFilter);

        const res = await fetch(`http://localhost:3001/api/vehicles?${query.toString()}`);
        const data = await res.json();
        setVehicles(data);
      } catch (err) {
        console.error("Error fetching vehicles:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchVehicles();
  }, [searchTerm, statusFilter, typeFilter]);

  useEffect(() => {
    if (location.state?.openAddVehicleDialog) {
      setAddVehicleOpen(true);
    }
  }, [location.state]);

  const handleAvailabilityChange = (vehicleId: string, isChecked: boolean) => {
    setFleetVehicles(prevVehicles =>
      prevVehicles.map(vehicle =>
        vehicle.id === vehicleId ? { ...vehicle, isAvailable: isChecked } : vehicle
      )
    );
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "Active":
        return "bg-success text-success-foreground";
      case "In Transit":
        return "bg-primary text-primary-foreground";
      case "Charging":
        return "bg-warning text-warning-foreground";
      case "Maintenance":
        return "bg-destructive text-destructive-foreground";
      case "Idle":
        return "bg-secondary text-secondary-foreground";
      default:
        return "bg-muted text-muted-foreground";
    }
  };

  const getBatteryColor = (level: number) => {
    if (level >= 60) return "text-success";
    if (level >= 30) return "text-warning";
    return "text-destructive";
  };

  const filteredVehicles = vehicles; // Filtering is already done on backend

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Vehicle Management</h1>
          <p className="text-muted-foreground">
            Monitor and manage your electric vehicle fleet status and assignments
          </p>
        </div>
        <div className="flex gap-2">

          <Button size="sm" onClick={() => setAddVehicleOpen(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Add Vehicle
          </Button>
          <Button size="sm" onClick={() => setAddDriverOpen(true)}>
            <UserPlus className="h-4 w-4 mr-2" />
            Add Driver
          </Button>
        </div>
      </div>

      {/* Fleet Overview */}
            {/* Fleet Overview */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Truck className="h-5 w-5 text-primary" />
              <div>
                <p className="text-sm text-muted-foreground">Total Fleet</p>
                <p className="text-2xl font-bold">{vehicles.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Zap className="h-5 w-5 text-success" />
              <div>
                <p className="text-sm text-muted-foreground">Active Vehicles</p>
                <p className="text-2xl font-bold">
                  {vehicles.filter(v => v.status === "Active").length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

                {/* 🔁 Replaced Alerts → Assigned to Routes */}
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <MapPin className="h-5 w-5 text-blue-500" />
              <div>
                <p className="text-sm text-muted-foreground">Assigned to Routes</p>
                <p className="text-2xl font-bold">
                  {vehicles.filter(v => v.status === "Assigned").length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        {/* 🔁 Replaced Avg. Battery → Inactive Vehicles */}
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Truck className="h-5 w-5 text-muted-foreground" />
              <div>
                <p className="text-sm text-muted-foreground">Inactive Vehicles</p>
                <p className="text-2xl font-bold">
                  {vehicles.filter(v => v.status === "Inactive").length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

      </div>


      {/* Vehicle Management Table */}
      <Card>
        <CardHeader>
          <CardTitle>Fleet Overview</CardTitle>
          <CardDescription>
            Monitor vehicle status, assignments, and performance metrics
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col md:flex-row gap-4 mb-6">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search vehicles, drivers, or registration..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <div className="flex gap-2">
             <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[180px]">
              <Filter className="h-4 w-4 mr-2" />
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="inactive">Inactive</SelectItem>
              <SelectItem value="assigned">Assigned to Route</SelectItem>
            </SelectContent>
          </Select>

              <Select value={typeFilter} onValueChange={setTypeFilter}>
                <SelectTrigger className="w-[150px]">
                  <SelectValue placeholder="Vehicle Type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Types</SelectItem>
                  <SelectItem value="truck">Electric Truck</SelectItem>
                  <SelectItem value="van">Electric Van</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Vehicles Table */}
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Vehicle Info</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Assignment</TableHead>
                  <TableHead>Vehicle Type</TableHead>
                  <TableHead>Designated Route</TableHead>
                  <TableHead>Available</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredVehicles.map((vehicle) => (
                  <TableRow key={vehicle.id}>
                    {/* Vehicle Info */}
                    <TableCell>
                      <div>
                        <p className="font-medium">{vehicle.id}</p>
                        <p className="text-sm text-muted-foreground">{vehicle.registration}</p>
                        <div className="flex items-center gap-2 text-xs text-muted-foreground mt-1">
                          <span>{vehicle.model}</span>
                          <span>•</span>
                          <span>{vehicle.capacity}t capacity</span>
                        </div>
                      </div>
                    </TableCell>

                    {/* Status */}
                    <TableCell>
                      <Badge className={getStatusColor(vehicle.status)}>
                        {vehicle.status === "assigned" ? "Assigned to Route" : vehicle.status}
                      </Badge>
                    </TableCell>

                    {/* Assignment (Driver/Helper) */}
                    <TableCell>
                      <div>
                        <p className="font-medium text-sm">{vehicle.driver || "Unassigned"}</p>
                        <p className="text-xs text-muted-foreground">Driver</p>
                        <p className="text-sm text-muted-foreground mt-1">{vehicle.helper || "N/A"}</p>
                        <p className="text-xs text-muted-foreground">Helper</p>
                      </div>
                    </TableCell>

                    {/* Vehicle Type */}
{/* Vehicle Type */}
                    <TableCell>
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <span className="text-lg">
                          {vehicle.type?.toLowerCase() === "van" ? "🚐" : "🚚"}
                        </span>
                        <span className="text-sm capitalize">{vehicle.type || "Unknown"}</span>
                      </div>
                    </TableCell>


                    {/* Designated Route */}
                    <TableCell>
                      <div>
                        <p className="text-sm font-medium">{vehicle.routeName || "No Route Assigned"}</p>
                        <p className="text-xs text-muted-foreground">{vehicle.routeDescription || ""}</p>
                      </div>
                    </TableCell>

                    {/* Availability Switch */}
                    <TableCell>
                      <Switch
                        checked={vehicle.isAvailable}
                        onCheckedChange={(isChecked) => handleAvailabilityChange(vehicle.id, isChecked)}
                      />
                    </TableCell>

                    {/* Actions */}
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
                            Edit Vehicle
                          </DropdownMenuItem>
                          <DropdownMenuItem>
                            <User className="h-4 w-4 mr-2" />
                            Assign Driver
                          </DropdownMenuItem>
                          <DropdownMenuItem>
                            <Settings className="h-4 w-4 mr-2" />
                            Maintenance
                          </DropdownMenuItem>
                          <DropdownMenuItem className="text-destructive">
                            <Trash2 className="h-4 w-4 mr-2" />
                            Remove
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

      <AddVehicleDialog 
        open={addVehicleOpen} 
        onOpenChange={setAddVehicleOpen} 
        onVehicleAdded={handleVehicleAdded}
      />
      <FleetSettingsDialog open={fleetSettingsOpen} onOpenChange={setFleetSettingsOpen} />
      <AddDriverDialog isOpen={addDriverOpen} onClose={() => setAddDriverOpen(false)} />
    </div>
  );
}
