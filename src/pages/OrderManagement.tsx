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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import { NewOrderDialog } from "@/components/dialogs/NewOrderDialog";
import { ScheduleBulkDialog } from "@/components/dialogs/ScheduleBulkDialog";
import { ExportReportDialog } from "@/components/dialogs/ExportReportDialog";

interface Order {
  id: string;
  order_code: string;
  customer_id: string;
  address_line: string;
  barangay: string;
  city: string;
  province: string;
  postal_code: string;
  latitude: number;
  longitude: number;
  load_kg: number;
  route_id: string;
  vehicle_id: string;
  driver_id: string;
  delivery_date: string;
  time_slot: string;
  status: string;
  created_at: string;
  updated_at: string;
}

export default function OrderManagement() {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [exportOpen, setExportOpen] = useState(false);
  const [scheduleBulkOpen, setScheduleBulkOpen] = useState(false);
  const [newOrderOpen, setNewOrderOpen] = useState(false);
  const [viewDetailsOpen, setViewDetailsOpen] = useState(false);
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [orderToCancel, setOrderToCancel] = useState<Order | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const location = useLocation();

  // ✅ Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;

  // ✅ Reset to page 1 when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, statusFilter, priorityFilter]);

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
      case "pending":
        return "bg-blue-500 text-white";
      case "cancelled":
        return "bg-gray-500 text-white";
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

  // ✅ Open view details dialog
  const openViewDetails = (order: Order) => {
    console.log("Order details:", order);
    setSelectedOrder(order);
    setViewDetailsOpen(true);
  };

  // ✅ Open cancel confirmation dialog
  const openCancelDialog = (order: Order) => {
    setOrderToCancel(order);
    setCancelDialogOpen(true);
  };

  // ✅ Handle cancel order
  const handleCancelOrder = async () => {
    if (!orderToCancel) return;

    try {
      const res = await fetch(`http://localhost:3001/api/orders/${orderToCancel.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "cancelled" }),
      });

      if (!res.ok) {
        const errorText = await res.text();
        throw new Error(`Failed to cancel order: ${errorText}`);
      }

      const updated = await res.json();
      
      // Update the order in state
      setOrders((prev) =>
        prev.map((order) => order.id === orderToCancel.id ? updated : order)
      );
      
      // Close dialog and reset
      setCancelDialogOpen(false);
      setOrderToCancel(null);
      
      console.log("Order cancelled successfully:", updated);
    } catch (err) {
      console.error("Error cancelling order:", err);
      alert("Failed to cancel order. Check console for details.");
    }
  };

  // ✅ Helper function to get display value with fallback
  const getDisplayValue = (value: any, fallback: string = "Not specified") => {
    if (value === null || value === undefined || value === "") return fallback;
    return value;
  };

  // Fetcher (used on mount and after dialog closes)
  const fetchOrders = async () => {
    try {
      const res = await fetch("http://localhost:3001/api/orders");
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      console.log("Raw API response:", data);

      setOrders(data);
    } catch (err: any) {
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
      (order.order_code || "").toLowerCase().includes(st) ||
      (order.customer_id || "").toLowerCase().includes(st) ||
      (order.barangay || "").toLowerCase().includes(st) ||
      (order.city || "").toLowerCase().includes(st) ||
      (order.province || "").toLowerCase().includes(st);
    
    const matchesStatus =
      statusFilter === "all" ||
      ((order.status || "").toLowerCase() === statusFilter.toLowerCase());
    
    return matchesSearch && matchesStatus;
  });

  // ✅ Pagination logic
  const startIdx = (currentPage - 1) * itemsPerPage;
  const paginatedOrders = filteredOrders.slice(startIdx, startIdx + itemsPerPage);
  const totalPages = Math.ceil(filteredOrders.length / itemsPerPage);

  // ✅ Format date for display
  const formatDate = (dateString: string) => {
    if (!dateString) return "Not scheduled";
    try {
      return new Date(dateString).toLocaleDateString("en-US", {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
    } catch {
      return dateString;
    }
  };

  // ✅ Format datetime for display
  const formatDateTime = (dateString: string) => {
    if (!dateString) return "Not specified";
    try {
      return new Date(dateString).toLocaleString("en-US", {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return dateString;
    }
  };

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
                <p className="text-sm text-muted-foreground">Pending</p>
                <p className="text-2xl font-bold">
                  {orders.filter(o => (o.status || "").toLowerCase() === "pending").length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-secondary" />
              <div>
                <p className="text-sm text-muted-foreground">Assigned</p>
                <p className="text-2xl font-bold">
                  {orders.filter(o => (o.status || "").toLowerCase() === "assigned").length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Package className="h-5 w-5 text-destructive" />
              <div>
                <p className="text-sm text-muted-foreground">Cancelled</p>
                <p className="text-2xl font-bold">
                  {orders.filter(o => (o.status || "").toLowerCase() === "cancelled").length}
                </p>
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
                  placeholder="Search orders, customer ID, barangay, city, or province..."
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
                  <SelectItem value="assigned">Assigned</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="cancelled">Cancelled</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Orders Table */}
          <div className="rounded-md border overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="text-sm">
                  <TableHead className="w-[20%]">Order Details</TableHead>
                  <TableHead className="w-[25%]">Customer & Location</TableHead>
                  <TableHead className="w-[20%]">Delivery Schedule</TableHead>
                  <TableHead className="w-[15%]">Status</TableHead>
                  <TableHead className="w-[10%] text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paginatedOrders.map((order) => {
                  console.log("Rendering order:", order);
                  return (
                    <TableRow key={order.id} className="h-12">
                      <TableCell>
                        <div>
                          <p className="font-medium">{order.order_code}</p>
                          <p className="text-sm text-muted-foreground">Order ID: {order.id}</p>
                          <p className="text-xs text-muted-foreground mt-1">
                            Load: {order.load_kg || 0} kg
                          </p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div>
                          <p className="font-medium text-sm">Customer: {order.customer_id}</p>
                          <div className="flex items-center gap-1 mt-1">
                            <MapPin className="h-3 w-3 text-muted-foreground" />
                            <p className="text-xs text-muted-foreground">
                              {order.city}
                            </p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div>
                          <div className="flex items-center gap-1">
                            <Calendar className="h-3 w-3 text-muted-foreground" />
                            <p className="text-sm">{formatDate(order.delivery_date)}</p>
                          </div>
                          <div className="flex items-center gap-1 mt-1">
                            <Clock className="h-3 w-3 text-muted-foreground" />
                            <p className="text-xs text-muted-foreground">{order.time_slot || "No time slot"}</p>
                          </div>
                          {order.vehicle_id && (
                            <p className="text-xs text-muted-foreground mt-1">
                              Vehicle: {order.vehicle_id}
                            </p>
                          )}
                        </div>
                      </TableCell>
                     
                      <TableCell>
                        <Badge className={getStatusColor(order.status)}>
                          {order.status || "Unknown"}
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
                            <DropdownMenuItem onClick={() => openViewDetails(order)}>
                              <Eye className="h-4 w-4 mr-2" />
                              View Details
                            </DropdownMenuItem>
                            <DropdownMenuItem className="text-muted-foreground opacity-50 cursor-not-allowed">
                              <Edit className="h-4 w-4 mr-2" />
                              Edit Order
                            </DropdownMenuItem>
                            <DropdownMenuItem className="text-muted-foreground opacity-50 cursor-not-allowed">
                              <Truck className="h-4 w-4 mr-2" />
                              Reassign Vehicle
                            </DropdownMenuItem>
                            <DropdownMenuItem className="text-muted-foreground opacity-50 cursor-not-allowed">
                              <Clock className="h-4 w-4 mr-2" />
                              Reschedule
                            </DropdownMenuItem>
                            <DropdownMenuItem 
                              className="text-destructive"
                              onClick={() => openCancelDialog(order)}
                            >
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
              disabled={currentPage === totalPages || totalPages === 0}
              onClick={() => setCurrentPage((p) => p + 1)}
            >
              Next
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* ✅ View Details Dialog */}
      <Dialog open={viewDetailsOpen} onOpenChange={setViewDetailsOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Order Details</DialogTitle>
            <DialogDescription>
              Complete information for {selectedOrder?.order_code}
            </DialogDescription>
          </DialogHeader>
          
          {selectedOrder && (
            <div className="grid grid-cols-2 gap-4 py-4">
              {/* Column 1 */}
              <div className="space-y-3">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Order ID</p>
                  <p className="text-sm">{getDisplayValue(selectedOrder.id)}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Order Code</p>
                  <p className="text-sm">{getDisplayValue(selectedOrder.order_code)}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Customer ID</p>
                  <p className="text-sm">{getDisplayValue(selectedOrder.customer_id)}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Status</p>
                  <Badge className={getStatusColor(selectedOrder.status)}>
                    {getDisplayValue(selectedOrder.status)}
                  </Badge>
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Load Weight</p>
                  <p className="text-sm">{getDisplayValue(selectedOrder.load_kg, "0")} kg</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Vehicle ID</p>
                  <p className="text-sm">{getDisplayValue(selectedOrder.vehicle_id)}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Driver ID</p>
                  <p className="text-sm">{getDisplayValue(selectedOrder.driver_id)}</p>
                </div>
              </div>

              {/* Column 2 */}
              <div className="space-y-3">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Delivery Date</p>
                  <p className="text-sm">{formatDate(selectedOrder.delivery_date)}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Time Slot</p>
                  <p className="text-sm">{getDisplayValue(selectedOrder.time_slot)}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Route ID</p>
                  <p className="text-sm">{getDisplayValue(selectedOrder.route_id)}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Coordinates</p>
                  <p className="text-sm">
                    {getDisplayValue(selectedOrder.latitude)}, {getDisplayValue(selectedOrder.longitude)}
                  </p>
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Address</p>
                  <p className="text-sm">{getDisplayValue(selectedOrder.address_line)}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Location</p>
                  <p className="text-sm">
                    {getDisplayValue(selectedOrder.barangay)}, {getDisplayValue(selectedOrder.city)}, {getDisplayValue(selectedOrder.province)}
                  </p>
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Postal Code</p>
                  <p className="text-sm">{getDisplayValue(selectedOrder.postal_code)}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Created</p>
                  <p className="text-sm">{formatDateTime(selectedOrder.created_at)}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Updated</p>
                  <p className="text-sm">{formatDateTime(selectedOrder.updated_at)}</p>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* ✅ Cancel Order Confirmation Dialog */}
      <AlertDialog open={cancelDialogOpen} onOpenChange={setCancelDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This will cancel the order{" "}
              <span className="font-semibold">
                {orderToCancel?.order_code} for customer {orderToCancel?.customer_id}
              </span>
              . This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setOrderToCancel(null)}>
              Keep Order
            </AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleCancelOrder}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Cancel Order
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <ExportReportDialog open={exportOpen} onOpenChange={setExportOpen} />
      <ScheduleBulkDialog open={scheduleBulkOpen} onOpenChange={setScheduleBulkOpen} />
      <NewOrderDialog open={newOrderOpen} onOpenChange={setNewOrderOpen} />
    </div>
  );
}