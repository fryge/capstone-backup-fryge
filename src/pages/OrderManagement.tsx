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

      <ExportReportDialog open={exportOpen} onOpenChange={setExportOpen} />
      <ScheduleBulkDialog open={scheduleBulkOpen} onOpenChange={setScheduleBulkOpen} />
      <NewOrderDialog open={newOrderOpen} onOpenChange={setNewOrderOpen} />
    </div>
  );
}