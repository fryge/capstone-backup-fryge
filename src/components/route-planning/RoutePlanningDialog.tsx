import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Map, Loader2, Search, MapPin, Package, Calendar, Clock } from "lucide-react";
import { Input } from "@/components/ui/input";
import { routeService, DatabaseOrder, Order } from "@/services/routeService";
import { toast } from "sonner";
import { calculateOptimalDBSCANParams } from "@/utils/clusteringUtils";

export function RoutePlanningDialog({ 
  onRouteCreated, 
  onRouteGeometryStored 
}: { 
  onRouteCreated?: () => void;
  onRouteGeometryStored?: (routeId: string, geometry: Array<[number, number]>) => void;
}) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [orders, setOrders] = useState<DatabaseOrder[]>([]);
  const [selectedOrderIds, setSelectedOrderIds] = useState<Set<number>>(new Set());
  const [searchTerm, setSearchTerm] = useState("");

  useEffect(() => {
    if (open) {
      fetchOrders();
    }
  }, [open]);

  const fetchOrders = async () => {
    setLoadingOrders(true);
    try {
      const data = await routeService.getPendingOrders();
      setOrders(data);
    } catch (error: any) {
      toast.error("Failed to load orders", {
        description: error.message,
      });
    } finally {
      setLoadingOrders(false);
    }
  };

  const toggleOrder = (orderId: number) => {
    const newSelected = new Set(selectedOrderIds);
    if (newSelected.has(orderId)) {
      newSelected.delete(orderId);
    } else {
      newSelected.add(orderId);
    }
    setSelectedOrderIds(newSelected);
  };

  const toggleAll = () => {
    if (selectedOrderIds.size === filteredOrders.length) {
      setSelectedOrderIds(new Set());
    } else {
      setSelectedOrderIds(new Set(filteredOrders.map(o => o.id)));
    }
  };

  const filteredOrders = orders
   .filter(order => order.status?.toLowerCase() === "pending")
  .filter(order => 
    order.order_code.toLowerCase().includes(searchTerm.toLowerCase()) ||
    order.customer_id.toLowerCase().includes(searchTerm.toLowerCase()) ||
    order.customer_location.toLowerCase().includes(searchTerm.toLowerCase()) ||
    order.time_slot?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getPriorityColor = (priority: string) => {
    switch (priority?.toLowerCase()) {
      case 'high': return 'bg-destructive text-destructive-foreground';
      case 'medium': return 'bg-warning text-warning-foreground';
      case 'low': return 'bg-secondary text-secondary-foreground';
      default: return 'bg-muted text-muted-foreground';
    }
  };

  const handleOptimize = async () => {
    if (selectedOrderIds.size < 1) {
      toast.error("Please select at least 1 order");
      return;
    }

    setLoading(true);

    try {
      const result = await routeService.clusterOrders({
        selectedOrderIds: Array.from(selectedOrderIds),
      });

      // ✅ STORE THE GEOMETRY IN CACHE
      if (result.assignments) {
        result.assignments.forEach((assignment: any) => {
          if (assignment.geometry && assignment.geometry.length > 0 && onRouteGeometryStored) {
            onRouteGeometryStored(assignment.routeId, assignment.geometry);
            console.log(`🗺️ Stored geometry for route ${assignment.routeId}: ${assignment.geometry.length} points`);
          }
        });
      }

      toast.success(`✅ ${result.assignments?.length || 0} routes created successfully!`);

      setOpen(false);
      setSelectedOrderIds(new Set());
      onRouteCreated?.();

    } catch (error: any) {
      toast.error("Route creation failed", {
        description: error.message,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm">
          <Map className="h-4 w-4 mr-2" />
          Plan Route
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-6xl max-h-[85vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle>Plan & Optimize Routes</DialogTitle>
          <DialogDescription>
            Select orders from the table and optimize routes using smart DBSCAN clustering
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 flex-1 overflow-hidden flex flex-col">
          {/* Search Bar */}
          <div className="flex items-center gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by order code, customer, location, or time slot..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <Badge variant="outline" className="px-3 py-2">
              <Package className="h-4 w-4 mr-2" />
              {selectedOrderIds.size} selected
            </Badge>
          </div>

          {/* Orders Table */}
          {loadingOrders ? (
            <div className="flex items-center justify-center h-64">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : (
            <div className="rounded-md border flex-1 overflow-auto">
              <Table>
                <TableHeader className="sticky top-0 bg-background z-10">
                  <TableRow>
                    <TableHead className="w-12">
                      <Checkbox
                        checked={selectedOrderIds.size === filteredOrders.length && filteredOrders.length > 0}
                        onCheckedChange={toggleAll}
                      />
                    </TableHead>
                    <TableHead>Order Code</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead>City</TableHead>
                    <TableHead>Time Slot</TableHead>
                    <TableHead>Delivery Date</TableHead>
                    <TableHead>Load</TableHead>
                    <TableHead>Coordinates</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredOrders.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={9} className="text-center text-muted-foreground py-8">
                        No pending orders found
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredOrders.map((order) => (
                      <TableRow
                        key={order.id}
                        className={`cursor-pointer ${selectedOrderIds.has(order.id) ? 'bg-muted/50' : ''}`}
                        onClick={() => toggleOrder(order.id)}
                      >
                        <TableCell onClick={(e) => e.stopPropagation()}>
                          <Checkbox
                            checked={selectedOrderIds.has(order.id)}
                            onCheckedChange={() => toggleOrder(order.id)}
                          />
                        </TableCell>
                        <TableCell className="font-medium">{order.order_code}</TableCell>
                        <TableCell>{order.customer_id}</TableCell>
                        <TableCell className="max-w-xs truncate">{order.city}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1 text-sm">
                            <Clock className="h-3 w-3" />
                            {order.time_slot || 'Not specified'}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1 text-sm">
                            <Calendar className="h-3 w-3" />
                            {new Date(order.delivery_date).toLocaleDateString()}
                          </div>
                        </TableCell>
                       
                        <TableCell>{order.load_kg} kg</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1 text-xs text-muted-foreground">
                            <MapPin className="h-3 w-3" />
                            {order.latitude?.toFixed(4)}, {order.longitude?.toFixed(4)}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          )}

          {/* Actions */}
          <div className="flex justify-between items-center pt-4 border-t">
            <p className="text-sm text-muted-foreground">
              💡 Routes are automatically optimized using smart clustering based on order locations
            </p>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setOpen(false)} disabled={loading}>
                Cancel
              </Button>
              <Button onClick={handleOptimize} disabled={loading || selectedOrderIds.size < 2}>
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Optimizing...
                  </>
                ) : (
                  <>
                    <Map className="h-4 w-4 mr-2" />
                    Optimize {selectedOrderIds.size} Orders
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}