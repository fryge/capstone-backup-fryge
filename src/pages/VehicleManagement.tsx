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

const vehicles = [
  {
    id: "EV001",
    registration: "NIW1253",
    type: "Electric Truck",
    model: "Tesla Semi",
    capacity: "2.1",
    batteryLevel: 85,
    status: "Active",
    driver: "Michael Jugo",
    helper: "Mark Anthony",
    location: "Quezon City",
    lastMaintenance: "2024-07-15",
    totalDistance: "15,420 km",
    efficiency: 94,
    isAvailable: true,
  },
  {
    id: "EV002", 
    registration: "UTG125",
    type: "Electric Van",
    model: "Ford E-Transit",
    capacity: "1.5",
    batteryLevel: 92,
    status: "Active",
    driver: "Rogelio Angeles",
    helper: "John R. Jay",
    location: "Makati City",
    lastMaintenance: "2024-07-10",
    totalDistance: "12,350 km",
    efficiency: 89,
    isAvailable: true,
  },
  {
    id: "EV003",
    registration: "ROUTIVO9",
    type: "Electric Van", 
    model: "Mercedes eSprinter",
    capacity: "1.5",
    batteryLevel: 15,
    status: "Charging",
    driver: "Romel Trigerro",
    helper: "Mark Anthony",
    location: "Charging Station A",
    lastMaintenance: "2024-07-20",
    totalDistance: "8,970 km",
    efficiency: 91,
    isAvailable: false,
  },
  {
    id: "EV004",
    registration: "ROUTIVO1",
    type: "Electric Truck",
    model: "Rivian EDV",
    capacity: "2.1",
    batteryLevel: 67,
    status: "In Transit",
    driver: "Virgilio Bolotano",
    helper: "Carlo Concepcion",
    location: "En route to Pasig",
    lastMaintenance: "2024-07-05",
    totalDistance: "18,450 km",
    efficiency: 87,
    isAvailable: true,
  },
  {
    id: "EV005",
    registration: "ROUTIVO2",
    type: "Electric Truck",
    model: "BYD T7",
    capacity: "2.0",
    batteryLevel: 44,
    status: "Maintenance",
    driver: "Arvin Pagarao",
    helper: "Carl Joeyre",
    location: "Service Center",
    lastMaintenance: "2024-08-01",
    totalDistance: "22,100 km",
    efficiency: 85,
    isAvailable: false,
  },
];

export default function VehicleManagement() {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [addVehicleOpen, setAddVehicleOpen] = useState(false);
  const [fleetSettingsOpen, setFleetSettingsOpen] = useState(false);
  const [addDriverOpen, setAddDriverOpen] = useState(false); // Add this state
  const [fleetVehicles, setFleetVehicles] = useState(vehicles); // Convert vehicles to state
  const location = useLocation();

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

  const filteredVehicles = fleetVehicles.filter(vehicle => { // Use fleetVehicles here
    const matchesSearch = vehicle.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         vehicle.registration.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         vehicle.driver.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         vehicle.model.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === "all" || vehicle.status.toLowerCase() === statusFilter;
    const matchesType = typeFilter === "all" || vehicle.type.toLowerCase().includes(typeFilter);
    return matchesSearch && matchesStatus && matchesType;
  });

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
          <Button variant="outline" size="sm" onClick={() => setFleetSettingsOpen(true)}>
            <Settings className="h-4 w-4 mr-2" />
            Fleet Settings
          </Button>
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
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Truck className="h-5 w-5 text-primary" />
              <div>
                <p className="text-sm text-muted-foreground">Total Fleet</p>
                <p className="text-2xl font-bold">30</p>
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
                <p className="text-2xl font-bold">24</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Battery className="h-5 w-5 text-warning" />
              <div>
                <p className="text-sm text-muted-foreground">Avg. Battery</p>
                <p className="text-2xl font-bold">73%</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-destructive" />
              <div>
                <p className="text-sm text-muted-foreground">Alerts</p>
                <p className="text-2xl font-bold">3</p>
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
                <SelectTrigger className="w-[150px]">
                  <Filter className="h-4 w-4 mr-2" />
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="in transit">In Transit</SelectItem>
                  <SelectItem value="charging">Charging</SelectItem>
                  <SelectItem value="maintenance">Maintenance</SelectItem>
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
                  <TableHead>Status & Battery</TableHead>
                  <TableHead>Assignment</TableHead>
                  <TableHead>Location</TableHead>
                  <TableHead>Performance</TableHead>
                  <TableHead>Available</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredVehicles.map((vehicle) => (
                  <TableRow key={vehicle.id}>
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
                    <TableCell>
                      <div className="space-y-2">
                        <Badge className={getStatusColor(vehicle.status)}>
                          {vehicle.status}
                        </Badge>
                        <div className="flex items-center gap-2">
                          <Battery className={`h-4 w-4 ${getBatteryColor(vehicle.batteryLevel)}`} />
                          <span className={`text-sm font-medium ${getBatteryColor(vehicle.batteryLevel)}`}>
                            {vehicle.batteryLevel}%
                          </span>
                        </div>
                        <div className="w-full bg-muted rounded-full h-1.5">
                          <div 
                            className={`h-1.5 rounded-full ${
                              vehicle.batteryLevel >= 60 ? 'bg-success' : 
                              vehicle.batteryLevel >= 30 ? 'bg-warning' : 'bg-destructive'
                            }`}
                            style={{ width: `${vehicle.batteryLevel}%` }}
                          ></div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div>
                        <p className="font-medium text-sm">{vehicle.driver}</p>
                        <p className="text-xs text-muted-foreground">Driver</p>
                        <p className="text-sm text-muted-foreground mt-1">{vehicle.helper}</p>
                        <p className="text-xs text-muted-foreground">Helper</p>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        <MapPin className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm">{vehicle.location}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div>
                        <p className="text-sm font-medium">{vehicle.efficiency}% Efficiency</p>
                        <p className="text-xs text-muted-foreground">{vehicle.totalDistance}</p>
                        <p className="text-xs text-muted-foreground">Last service: {vehicle.lastMaintenance}</p>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Switch
                        checked={vehicle.isAvailable}
                        onCheckedChange={(isChecked) => handleAvailabilityChange(vehicle.id, isChecked)}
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

      <AddVehicleDialog open={addVehicleOpen} onOpenChange={setAddVehicleOpen} />
      <FleetSettingsDialog open={fleetSettingsOpen} onOpenChange={setFleetSettingsOpen} />
      <AddDriverDialog isOpen={addDriverOpen} onClose={() => setAddDriverOpen(false)} />
    </div>
  );
}