import { useState, useEffect } from "react";
import { useLocation } from "react-router-dom";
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
  Package, 
  MapPin,
  Clock,
  User,
  Truck,
  Eye,
  Edit,
  Trash2,
  MoreHorizontal,
  Calendar,
  Download
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { NewOrderDialog } from "@/components/dialogs/NewOrderDialog";
import { ScheduleBulkDialog } from "@/components/dialogs/ScheduleBulkDialog";
import { ExportReportDialog } from "@/components/dialogs/ExportReportDialog";

export default function OrderManagement() {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [exportOpen, setExportOpen] = useState(false);
  const [scheduleBulkOpen, setScheduleBulkOpen] = useState(false);
  const [newOrderOpen, setNewOrderOpen] = useState(false);
  const [orders, setOrders] = useState<any[]>([]);
  const location = useLocation();

  // Helper: map status -> badge classes
  const getStatusColor = (status: string) => {
    switch ((status || "").toLowerCase()) {
      case "completed":
        return "bg-success text-success-foreground";
      case "in transit":
      case "inprogress":
      case "in progress":
        return "bg-primary text-primary-foreground";
      case "vehicle assigned":
      case "assigned":
        return "bg-warning text-warning-foreground";
      case "scheduled":
        return "bg-secondary text-secondary-foreground";
      case "failed":
        return "bg-destructive text-destructive-foreground";
      default:
        return "bg-muted text-muted-foreground";
    }
  };

  const getPriorityColor = (priority: string) => {
    switch ((priority || "").toLowerCase()) {
      case "high":
        return "bg-destructive text-destructive-foreground";
      case "medium":
        return "bg-warning text-warning-foreground";
      case "low":
        return "bg-success text-success-foreground";
      default:
        return "bg-muted text-muted-foreground";
    }
  };

  // Fetcher (used on mount and after dialog closes)
  const fetchOrders = async () => {
    try {
      const res = await fetch("http://localhost:3001/api/orders");
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      console.log("Raw API response:", data);

      // Map API rows to UI-friendly objects
      const mapped = data.map((o: any) => ({
        id: o.order_code || (o.id ? `ORD${o.id}` : ""),
        customerRef: o.customer_ref || "",
        location: o.customer_location || "",
        deliveryDate: o.delivery_date ? new Date(o.delivery_date).toLocaleDateString("en-US") : (o.delivery_date || ""),
        deliveryWindow: o.delivery_window || "",
        serviceType: o.service_type || "",
        status: o.status || "",
        barangay: o.barangay || "",
        vehicleId: o.vehicle_id || "",
        driverName: o.driver_name || "",
        priority: o.priority || ""
      }));
      console.log("Mapped orders:", mapped);
      setOrders(mapped);
    } catch (err) {
      console.error("Failed to fetch orders:", err.message);
    }
  };

  // On mount (and if location triggers opening dialog) fetch orders
  useEffect(() => {
    console.log("Running useEffect for fetchOrders, location.state:", location.state);
    if (location.state?.openNewOrderDialog) {
      setNewOrderOpen(true);
    }
    fetchOrders();
  }, [location.state]);

  // When NewOrderDialog closes, refresh list to pick up new order(s)
  useEffect(() => {
    console.log("NewOrderOpen changed:", newOrderOpen);
    if (!newOrderOpen) {
      setTimeout(fetchOrders, 300);
    }
  }, [newOrderOpen]);

  // Filtering logic
  const st = (searchTerm || "").toLowerCase().trim();
  const filteredOrders = orders.filter((order) => {
    const matchesSearch =
      !st ||
      (order.id || "").toLowerCase().includes(st) ||
      (order.customerRef || "").toLowerCase().includes(st) ||
      (order.driverName || "").toLowerCase().includes(st) ||
      (order.barangay || "").toLowerCase().includes(st);
    console.log("Order:", order, "Search Term:", st, "Matches Search:", matchesSearch);
    const matchesStatus =
      statusFilter === "all" ||
      ((order.status || "").toLowerCase() === statusFilter.toLowerCase());
    const matchesPriority =
      priorityFilter === "all" ||
      ((order.priority || "").toLowerCase() === priorityFilter.toLowerCase());
    return matchesSearch && matchesStatus && matchesPriority;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Order Management</h1>
          <p className="text-muted-foreground">
            Track and manage delivery orders across your fleet operations
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => setExportOpen(true)}>
            <Download className="h-4 w-4 mr-2" />
            Export Orders
          </Button>
          <Button variant="outline" size="sm" onClick={() => setScheduleBulkOpen(true)}>
            <Calendar className="h-4 w-4 mr-2" />
            Schedule Bulk
          </Button>
          <Button size="sm" onClick={() => setNewOrderOpen(true)}>
            <Plus className="h-4 w-4 mr-2" />
            New Order
          </Button>
        </div>
      </div>

      {/* Order Stats */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Package className="h-5 w-5 text-primary" />
              <div>
                <p className="text-sm text-muted-foreground">Total Orders</p>
                <p className="text-2xl font-bold">{orders.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Truck className="h-5 w-5 text-warning" />
              <div>
                <p className="text-sm text-muted-foreground">In Transit</p>
                <p className="text-2xl font-bold">{orders.filter(o => (o.status||"").toLowerCase() === "in transit").length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-secondary" />
              <div>
                <p className="text-sm text-muted-foreground">Scheduled</p>
                <p className="text-2xl font-bold">{orders.filter(o => (o.status||"").toLowerCase() === "scheduled").length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Package className="h-5 w-5 text-success" />
              <div>
                <p className="text-sm text-muted-foreground">Completed Today</p>
                <p className="text-2xl font-bold">{orders.filter(o => (o.status||"").toLowerCase() === "completed").length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Order Management Table */}
      <Card>
        <CardHeader>
          <CardTitle>Order Operations</CardTitle>
          <CardDescription>
            Monitor and manage delivery orders, assignments, and status updates
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col md:flex-row gap-4 mb-6">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search orders, customer ref, driver, or location..."
                  value={searchTerm}
                  onChange={(e) => {
                    console.log("Search term changed to:", e.target.value);
                    setSearchTerm(e.target.value);
                  }}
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
                  <SelectItem value="scheduled">Scheduled</SelectItem>
                  <SelectItem value="vehicle assigned">Assigned</SelectItem>
                  <SelectItem value="in transit">In Transit</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                  <SelectItem value="failed">Failed</SelectItem>
                </SelectContent>
              </Select>
              <Select value={priorityFilter} onValueChange={setPriorityFilter}>
                <SelectTrigger className="w-[120px]">
                  <SelectValue placeholder="Priority" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Priority</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="low">Low</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Orders Table */}
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Order Details</TableHead>
                  <TableHead>Customer & Location</TableHead>
                  <TableHead>Delivery Schedule</TableHead>
                  <TableHead>Assignment</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Priority</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredOrders.map((order) => {
                  console.log("Rendering order:", order);
                  return (
                    <TableRow key={order.id}>
                      <TableCell>
                        <div>
                          <p className="font-medium">{order.id}</p>
                          <p className="text-sm text-muted-foreground">{order.customerRef}</p>
                          <p className="text-xs text-muted-foreground mt-1">{order.serviceType}</p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div>
                          <p className="font-medium text-sm">{order.location}</p>
                          <div className="flex items-center gap-1 mt-1">
                            <MapPin className="h-3 w-3 text-muted-foreground" />
                            <p className="text-xs text-muted-foreground">{order.barangay}</p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div>
                          <div className="flex items-center gap-1">
                            <Calendar className="h-3 w-3 text-muted-foreground" />
                            <p className="text-sm">{order.deliveryDate}</p>
                          </div>
                          <div className="flex items-center gap-1 mt-1">
                            <Clock className="h-3 w-3 text-muted-foreground" />
                            <p className="text-xs text-muted-foreground">{order.deliveryWindow}</p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div>
                          <div className="flex items-center gap-1">
                            <Truck className="h-3 w-3 text-muted-foreground" />
                            <p className="text-sm font-medium">{order.vehicleId}</p>
                          </div>
                          <div className="flex items-center gap-1 mt-1">
                            <User className="h-3 w-3 text-muted-foreground" />
                            <p className="text-xs text-muted-foreground">{order.driverName}</p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge className={getStatusColor(order.status)}>
                          {order.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className={getPriorityColor(order.priority)}>
                          {order.priority}
                        </Badge>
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
                              Edit Order
                            </DropdownMenuItem>
                            <DropdownMenuItem>
                              <Truck className="h-4 w-4 mr-2" />
                              Reassign Vehicle
                            </DropdownMenuItem>
                            <DropdownMenuItem>
                              <Clock className="h-4 w-4 mr-2" />
                              Reschedule
                            </DropdownMenuItem>
                            <DropdownMenuItem className="text-destructive">
                              <Trash2 className="h-4 w-4 mr-2" />
                              Cancel Order
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <ExportReportDialog open={exportOpen} onOpenChange={setExportOpen} />
      <ScheduleBulkDialog open={scheduleBulkOpen} onOpenChange={setScheduleBulkOpen} />
      <NewOrderDialog open={newOrderOpen} onOpenChange={setNewOrderOpen} />
    </div>
  );
}