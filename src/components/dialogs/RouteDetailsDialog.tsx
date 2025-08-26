import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { MapPin, Clock, Truck, Calendar, Users, Package, Target, TrendingUp } from "lucide-react";

interface RouteDetailsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  route: {
    id: string;
    name: string;
    date: string;
    status: string;
    vehicles: number;
    deliveries: number;
    distance: string;
    estimatedTime: string;
    driver: string;
    efficiency: number;
    locations: string[];
    optimizationLevel: string;
  };
}

export function RouteDetailsDialog({ open, onOpenChange, route }: RouteDetailsDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto bg-white">
        <DialogHeader className="border-b pb-4">
          <DialogTitle className="text-2xl font-bold text-[#032A6C]">{route.name}</DialogTitle>
          <p className="text-sm text-[#032A6C]/60">{route.id}</p>
        </DialogHeader>

        <div className="grid gap-6 py-6">
          <div className="grid grid-cols-2 gap-6">
            <div className="bg-[#032A6C]/5 rounded-lg p-4 space-y-2">
              <h3 className="font-semibold text-[#032A6C] flex items-center gap-2">
                <Target className="h-5 w-5 text-[#032A6C]" />
                Route Status
              </h3>
              <Badge className="bg-[#032A6C] text-white hover:bg-[#032A6C]/90">{route.status}</Badge>
            </div>
            <div className="bg-[#032A6C]/5 rounded-lg p-4 space-y-2">
              <h3 className="font-semibold text-[#032A6C] flex items-center gap-2">
                <TrendingUp className="h-5 w-5 text-[#032A6C]" />
                Optimization Level
              </h3>
              <Badge 
                className={`
                  ${route.optimizationLevel === 'High' ? 'bg-[#78C12C] hover:bg-[#78C12C]/90' : ''}
                  ${route.optimizationLevel === 'Medium' ? 'bg-[#FAC10C] hover:bg-[#FAC10C]/90' : ''}
                  ${route.optimizationLevel === 'Low' ? 'bg-red-500 hover:bg-red-600' : ''}
                  text-white
                `}
              >
                {route.optimizationLevel} Priority
              </Badge>
            </div>
          </div>

          <div className="border border-[#032A6C]/10 rounded-lg p-4 space-y-3">
            <h3 className="font-semibold text-[#032A6C] flex items-center gap-2">
              <Package className="h-5 w-5 text-[#78C12C]" />
              Route Information
            </h3>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div className="flex items-center gap-3 bg-[#032A6C]/5 p-3 rounded-md">
                <Calendar className="h-5 w-5 text-[#78C12C]" />
                <div>
                  <p className="text-[#032A6C]/60">Date</p>
                  <p className="font-medium text-[#032A6C]">{route.date}</p>
                </div>
              </div>
              <div className="flex items-center gap-3 bg-[#032A6C]/5 p-3 rounded-md">
                <MapPin className="h-5 w-5 text-[#78C12C]" />
                <div>
                  <p className="text-[#032A6C]/60">Distance</p>
                  <p className="font-medium text-[#032A6C]">{route.distance}</p>
                </div>
              </div>
              <div className="flex items-center gap-3 bg-[#032A6C]/5 p-3 rounded-md">
                <Clock className="h-5 w-5 text-[#78C12C]" />
                <div>
                  <p className="text-[#032A6C]/60">Estimated Time</p>
                  <p className="font-medium text-[#032A6C]">{route.estimatedTime}</p>
                </div>
              </div>
              <div className="flex items-center gap-3 bg-[#032A6C]/5 p-3 rounded-md">
                <Truck className="h-5 w-5 text-[#78C12C]" />
                <div>
                  <p className="text-[#032A6C]/60">Fleet</p>
                  <p className="font-medium text-[#032A6C]">{route.vehicles} vehicles, {route.deliveries} deliveries</p>
                </div>
              </div>
            </div>
          </div>

          <div className="border border-[#032A6C]/10 rounded-lg p-4 space-y-3">
            <h3 className="font-semibold text-[#032A6C] flex items-center gap-2">
              <Users className="h-5 w-5 text-[#78C12C]" />
              Driver Assignment
            </h3>
            <p className="text-[#032A6C] font-medium bg-[#032A6C]/5 p-3 rounded-md">{route.driver}</p>
          </div>

          <div className="border border-[#032A6C]/10 rounded-lg p-4 space-y-3">
            <h3 className="font-semibold text-[#032A6C] flex items-center gap-2">
              <MapPin className="h-5 w-5 text-[#78C12C]" />
              Delivery Locations
            </h3>
            <div className="flex flex-wrap gap-2">
              {route.locations.map((location) => (
                <Badge 
                  key={location} 
                  variant="outline" 
                  className="bg-[#032A6C]/5 text-[#032A6C] border-transparent hover:bg-[#032A6C]/10"
                >
                  {location}
                </Badge>
              ))}
            </div>
          </div>

          <div className="border border-[#032A6C]/10 rounded-lg p-4 space-y-3">
            <h3 className="font-semibold text-[#032A6C] flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-[#78C12C]" />
              Performance Metrics
            </h3>
            <div className="bg-[#032A6C]/5 p-4 rounded-md">
              <p className="text-sm text-[#032A6C]/60">Efficiency Score</p>
              <div className="flex items-end gap-2">
                <p className="text-3xl font-bold text-[#032A6C]">{route.efficiency}%</p>
                <p className="text-sm text-[#78C12C] pb-1">Optimized</p>
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}