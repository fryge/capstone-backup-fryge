import { useState, useEffect } from "react";
import { useLocation } from "react-router-dom";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Switch } from "@/components/ui/switch";
import {
  Plus,
  Search,
  Filter,
  Truck,
  Zap,
  MapPin,
  MoreHorizontal,
  Eye,
  Edit,
  Trash2,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { AddVehicleDialog } from "@/components/dialogs/AddVehicleDialog";
import { FleetSettingsDialog } from "@/components/dialogs/FleetSettingsDialog";
import { AddDriverDialog } from "@/components/dialogs/AddDriverDialog";

interface Vehicle {
  id: string;
  registration: string;
  type: string;
  model: string;
  make: string;
  status: string;
  routeName?: string;
  is_available?: boolean;
  battery_capacity?: number;
  batteryCapacity?: number;
  soc_level?: number;
  max_range?: number;
  consumption_per_km?: number;
  odo_reading?: number;
  load_capacity?: number;
  current_location?: string;
  vehicle_type?: string;
}

interface Route {
  id: string;
  route_name: string;
  vehicle_id: string;
}

interface EditFormData {
  registration: string;
  model: string;
  make: string;
}

export default function VehicleManagement() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [routes, setRoutes] = useState<Route[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [addVehicleOpen, setAddVehicleOpen] = useState(false);
  const [fleetSettingsOpen, setFleetSettingsOpen] = useState(false);
  const [addDriverOpen, setAddDriverOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [viewDetailsOpen, setViewDetailsOpen] = useState(false);
  const [editVehicleOpen, setEditVehicleOpen] = useState(false);
  const [vehicleToDelete, setVehicleToDelete] = useState<Vehicle | null>(null);
  const [selectedVehicle, setSelectedVehicle] = useState<Vehicle | null>(null);
  const [vehicleToEdit, setVehicleToEdit] = useState<Vehicle | null>(null);
  const [editFormData, setEditFormData] = useState<EditFormData>({
    registration: "",
    model: "",
    make: ""
  });
  const location = useLocation();

  // ✅ Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;

  // ✅ Reset to page 1 when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, statusFilter, typeFilter]);

  // ✅ Fetch vehicles + routes
  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const vehicleRes = await fetch("http://localhost:3001/api/vehicles");
        const vehicleData = await vehicleRes.json();

        const routeRes = await fetch("http://localhost:3001/api/routes");
        const routeData = await routeRes.json();

        // Match vehicles with routes
        const updatedVehicles = vehicleData.map((v: Vehicle) => {
          const assignedRoute = routeData.find(
            (r: Route) => r.vehicle_id === v.id
          );
          return assignedRoute
            ? { ...v, status: "Assigned to Route", routeName: assignedRoute.route_name }
            : { ...v, routeName: "Unassigned" };
        });

        setVehicles(updatedVehicles);
        setRoutes(routeData);
      } catch (err) {
        console.error("Error fetching data:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  useEffect(() => {
    if (location.state?.openAddVehicleDialog) {
      setAddVehicleOpen(true);
    }
  }, [location.state]);

  const handleVehicleAdded = (newVehicle: Vehicle) => {
    setVehicles((prev) => [...prev, newVehicle]);
    setCurrentPage(1);
  };

  const handleAvailabilityChange = async (vehicleId: string, isChecked: boolean) => {
    try {
      const newStatus = isChecked ? "Active" : "Inactive";
      setVehicles((prev) =>
        prev.map((v) => (v.id === vehicleId ? { ...v, status: newStatus } : v))
      );

      const res = await fetch(`http://localhost:3001/api/vehicles/${vehicleId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });

      if (!res.ok) throw new Error("Failed to update status");
      const updated = await res.json();
      setVehicles((prev) =>
        prev.map((v) => (v.id === vehicleId ? updated : v))
      );
    } catch (err) {
      console.error("Error updating status:", err);
    }
  };

  // ✅ Handle delete vehicle
  const handleDeleteVehicle = async () => {
    if (!vehicleToDelete) return;

    try {
      const res = await fetch(`http://localhost:3001/api/vehicles/${vehicleToDelete.id}`, {
        method: "DELETE",
      });

      if (!res.ok) throw new Error("Failed to delete vehicle");

      setVehicles((prev) => prev.filter((v) => v.id !== vehicleToDelete.id));
      setDeleteDialogOpen(false);
      setVehicleToDelete(null);
    } catch (err) {
      console.error("Error deleting vehicle:", err);
    }
  };

  // ✅ Handle update vehicle
  const handleUpdateVehicle = async () => {
    if (!vehicleToEdit) return;

    try {
      // Map the form data to match your backend expectations
      const updateData = {
        registration: editFormData.registration,
        model: editFormData.model,
        make: editFormData.make
      };

      console.log("Sending update data:", updateData);

      const res = await fetch(`http://localhost:3001/api/vehicles/${vehicleToEdit.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updateData),
      });

      if (!res.ok) {
        const errorText = await res.text();
        throw new Error(`Failed to update vehicle: ${errorText}`);
      }

      const updated = await res.json();
      
      // Update the vehicle in state
      setVehicles((prev) =>
        prev.map((v) => v.id === vehicleToEdit.id ? updated : v)
      );
      
      // Close dialog and reset
      setEditVehicleOpen(false);
      setVehicleToEdit(null);
      setEditFormData({ registration: "", model: "", make: "" });
      
      console.log("Vehicle updated successfully:", updated);
    } catch (err) {
      console.error("Error updating vehicle:", err);
      alert("Failed to update vehicle. Check console for details.");
    }
  };

  // ✅ Open delete confirmation dialog
  const openDeleteDialog = (vehicle: Vehicle) => {
    setVehicleToDelete(vehicle);
    setDeleteDialogOpen(true);
  };

  // ✅ Open view details dialog
  const openViewDetails = (vehicle: Vehicle) => {
    console.log("Vehicle details:", vehicle);
    setSelectedVehicle(vehicle);
    setViewDetailsOpen(true);
  };

  // ✅ Open edit vehicle dialog
  const openEditDialog = (vehicle: Vehicle) => {
    setVehicleToEdit(vehicle);
    setEditFormData({
      registration: vehicle.registration || "",
      model: vehicle.model || "",
      make: vehicle.make || ""
    });
    setEditVehicleOpen(true);
  };

  // ✅ Handle edit form changes
  const handleEditFormChange = (field: keyof EditFormData, value: string) => {
    setEditFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const getStatusColor = (status: string) => {
    const baseClasses = "text-xs";
    
    switch (status) {
      case "Active":
        return `${baseClasses} bg-green-500 text-white`;
      case "In Transit":
        return `${baseClasses} bg-primary text-primary-foreground`;
      case "Charging":
        return `${baseClasses} bg-yellow-500 text-black`;
      case "Maintenance":
        return `${baseClasses} bg-red-500 text-white`;
      case "Idle":
        return `${baseClasses} bg-gray-300 text-gray-800`;
      case "Assigned to Route":
        return `${baseClasses} bg-blue-500 text-white whitespace-nowrap`;
      default:
        return `${baseClasses} bg-gray-200 text-gray-600`;
    }
  };

  // ✅ Helper function to get display value with fallback
  const getDisplayValue = (value: any, fallback: string = "Not specified") => {
    if (value === null || value === undefined || value === "") return fallback;
    return value;
  };

  const filteredVehicles = vehicles.filter((v) => {
    const matchesSearch =
      v.id.toString().includes(searchTerm) ||
      v.registration?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      v.model?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus =
      statusFilter === "all" ||
      v.status?.toLowerCase() === statusFilter.toLowerCase();
    const matchesType =
      typeFilter === "all" ||
      v.type?.toLowerCase() === typeFilter.toLowerCase();
    return matchesSearch && matchesStatus && matchesType;
  });

  // ✅ Pagination logic
  const startIdx = (currentPage - 1) * itemsPerPage;
  const paginatedVehicles = filteredVehicles.slice(startIdx, startIdx + itemsPerPage);
  const totalPages = Math.ceil(filteredVehicles.length / itemsPerPage);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Vehicle Management</h1>
          <p className="text-muted-foreground">
            Monitor and manage your electric vehicle fleet status and assignments
          </p>
        </div>
        <Button size="sm" onClick={() => setAddVehicleOpen(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Add Vehicle
        </Button>
      </div>

      {/* ✅ Summary Cards */}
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
              <Zap className="h-5 w-5 text-green-500" />
              <div>
                <p className="text-sm text-muted-foreground">Active Vehicles</p>
                <p className="text-2xl font-bold">
                  {vehicles.filter((v) => v.status === "Active").length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <MapPin className="h-5 w-5 text-blue-500" />
              <div>
                <p className="text-sm text-muted-foreground">Assigned to Routes</p>
                <p className="text-2xl font-bold">
                  {vehicles.filter((v) => v.status === "Assigned to Route").length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Truck className="h-5 w-5 text-muted-foreground" />
              <div>
                <p className="text-sm text-muted-foreground">Inactive Vehicles</p>
                <p className="text-2xl font-bold">
                  {vehicles.filter((v) => v.status === "Inactive").length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* ✅ Fleet Overview Table */}
      <Card>
        <CardHeader>
          <CardTitle>Fleet Overview</CardTitle>
          <CardDescription>
            Monitor vehicle status, assignments, and performance
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col md:flex-row gap-4 mb-6">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search vehicles, drivers, or registration..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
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
                  <SelectItem value="Assigned to Route">Assigned to Route</SelectItem>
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

          <div className="rounded-md border overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="text-sm">
                  <TableHead className="w-[20%]">Vehicle Info</TableHead>
                  <TableHead className="w-[20%]">Status</TableHead>
                  <TableHead className="w-[20%]">Type</TableHead>
                  <TableHead className="w-[25%]">Designated Route</TableHead>
                  <TableHead className="w-[10%]">Available</TableHead>
                  <TableHead className="w-[10%] text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paginatedVehicles.map((vehicle) => (
                  <TableRow key={vehicle.id} className="h-12">
                    <TableCell>
                      <p className="font-medium">{vehicle.id}</p>
                      <p className="text-sm text-muted-foreground">
                        {vehicle.registration}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {vehicle.model}
                      </p>
                    </TableCell>
                    <TableCell>
                      <Badge className={`text-xs ${getStatusColor(vehicle.status)}`}>
                        {vehicle.status}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <span className="text-sm capitalize">
                        {vehicle.type || "Unknown"}
                      </span>
                    </TableCell>
                    <TableCell>
                      <p className="text-sm font-medium">
                        {vehicle.routeName || "Unassigned"}
                      </p>
                    </TableCell>
                    <TableCell>
                      <Switch
                        checked={vehicle.status === "Active"}
                        onCheckedChange={(val) =>
                          handleAvailabilityChange(vehicle.id, val)
                        }
                      />
                    </TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="sm">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => openViewDetails(vehicle)}>
                            <Eye className="h-4 w-4 mr-2" />
                            View Details
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => openEditDialog(vehicle)}>
                            <Edit className="h-4 w-4 mr-2" />
                            Edit Vehicle
                          </DropdownMenuItem>
                          <DropdownMenuItem 
                            className="text-destructive"
                            onClick={() => openDeleteDialog(vehicle)}
                          >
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

          {/* ✅ Pagination Controls */}
          <div className="flex justify-between items-center mt-4">
            <Button
              variant="outline"
              size="sm"
              disabled={currentPage === 1}
              onClick={() => setCurrentPage((p) => p - 1)}
            >
              Previous
            </Button>
            <span className="text-sm text-muted-foreground">
              Page {currentPage} of {totalPages || 1}
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={currentPage === totalPages}
              onClick={() => setCurrentPage((p) => p + 1)}
            >
              Next
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* ✅ Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the vehicle{" "}
              <span className="font-semibold">
                {vehicleToDelete?.registration} ({vehicleToDelete?.model})
              </span>{" "}
              from the fleet.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setVehicleToDelete(null)}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleDeleteVehicle}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete Vehicle
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* ✅ View Details Dialog */}
      <Dialog open={viewDetailsOpen} onOpenChange={setViewDetailsOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Vehicle Details</DialogTitle>
            <DialogDescription>
              Complete information for {selectedVehicle?.registration}
            </DialogDescription>
          </DialogHeader>
          
          {selectedVehicle && (
            <div className="grid grid-cols-2 gap-4 py-4">
              {/* Column 1 */}
              <div className="space-y-3">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Vehicle ID</p>
                  <p className="text-sm">{getDisplayValue(selectedVehicle.id)}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Registration</p>
                  <p className="text-sm">{getDisplayValue(selectedVehicle.registration)}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Make & Model</p>
                  <p className="text-sm">{getDisplayValue(selectedVehicle.make)} {getDisplayValue(selectedVehicle.model)}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Type</p>
                  <p className="text-sm capitalize">{getDisplayValue(selectedVehicle.vehicle_type || selectedVehicle.type)}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Status</p>
                  <Badge className={getStatusColor(selectedVehicle.status)}>
                    {getDisplayValue(selectedVehicle.status)}
                  </Badge>
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Available</p>
                  <p className="text-sm">{selectedVehicle.is_available ? "Yes" : "No"}</p>
                </div>
              </div>

              {/* Column 2 */}
              <div className="space-y-3">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Battery Capacity</p>
                  <p className="text-sm">{getDisplayValue(selectedVehicle.battery_capacity || selectedVehicle.batteryCapacity, "N/A")} kWh</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Current Charge</p>
                  <p className="text-sm">{getDisplayValue(selectedVehicle.soc_level, "N/A")}%</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Max Range</p>
                  <p className="text-sm">{getDisplayValue(selectedVehicle.max_range, "N/A")} km</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Consumption</p>
                  <p className="text-sm">{getDisplayValue(selectedVehicle.consumption_per_km, "N/A")} kWh/km</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Odometer</p>
                  <p className="text-sm">{getDisplayValue(selectedVehicle.odo_reading, "N/A")} km</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Load Capacity</p>
                  <p className="text-sm">{getDisplayValue(selectedVehicle.load_capacity, "N/A")} tons</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Current Location</p>
                  <p className="text-sm">{getDisplayValue(selectedVehicle.current_location)}</p>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* ✅ Edit Vehicle Dialog */}
      <Dialog open={editVehicleOpen} onOpenChange={setEditVehicleOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Vehicle</DialogTitle>
            <DialogDescription>
              Update vehicle information for {vehicleToEdit?.registration}
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Vehicle ID</label>
              <Input
                value={vehicleToEdit?.id || ""}
                disabled
                className="bg-gray-100"
                placeholder="Vehicle ID (cannot be changed)"
              />
              <p className="text-xs text-muted-foreground">Vehicle ID cannot be changed</p>
            </div>
            
            <div className="space-y-2">
              <label className="text-sm font-medium">Registration *</label>
              <Input
                value={editFormData.registration}
                onChange={(e) => handleEditFormChange("registration", e.target.value)}
                placeholder="Enter registration number"
              />
            </div>
            
            <div className="space-y-2">
              <label className="text-sm font-medium">Make *</label>
              <Input
                value={editFormData.make}
                onChange={(e) => handleEditFormChange("make", e.target.value)}
                placeholder="Enter vehicle make"
              />
            </div>
            
            <div className="space-y-2">
              <label className="text-sm font-medium">Model *</label>
              <Input
                value={editFormData.model}
                onChange={(e) => handleEditFormChange("model", e.target.value)}
                placeholder="Enter vehicle model"
              />
            </div>
          </div>
          
          <div className="flex justify-end space-x-2">
            <Button
              variant="outline"
              onClick={() => {
                setEditVehicleOpen(false);
                setVehicleToEdit(null);
                setEditFormData({ registration: "", model: "", make: "" });
              }}
            >
              Cancel
            </Button>
            <Button onClick={handleUpdateVehicle}>
              Save Changes
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <AddVehicleDialog
        open={addVehicleOpen}
        onOpenChange={setAddVehicleOpen}
        onVehicleAdded={handleVehicleAdded}
      />
      <FleetSettingsDialog open={fleetSettingsOpen} onOpenChange={setFleetSettingsOpen} />
      <AddDriverDialog
        isOpen={addDriverOpen}
        onClose={() => setAddDriverOpen(false)}
      />
    </div>
  );
}