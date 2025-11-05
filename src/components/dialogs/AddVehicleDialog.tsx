import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";

interface AddVehicleDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onVehicleAdded?: (vehicle: any) => void; // callback to refresh table
}

export function AddVehicleDialog({
  open,
  onOpenChange,
  onVehicleAdded,
}: AddVehicleDialogProps) {
  const [formData, setFormData] = useState({
    vehicleId: "",
    registration: "",
    type: "",        // Truck / Van
    model: "",
    make: "",        // Manufacturer
    capacity: "",    // loadCapacity
    batteryCapacity: "",
    range: "",       // maxRange
    driverName: "",
    isAvailable: true,
  });

  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const handleChange = (field: string, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleSave = async () => {
    try {
      setLoading(true);

const payload = {
  vehicleId: formData.vehicleId.trim(),
  registration: formData.registration.trim(),
  vehicleType: formData.type.trim(),
  model: formData.model.trim(),
  make: formData.make.trim(),
  loadCapacity: Math.round(Number(formData.capacity)) || 0,
  batteryCapacity: Math.round(Number(formData.batteryCapacity)) || 0,
  maxRange: Math.round(Number(formData.range)) || 0,
  driverName: formData.driverName?.trim() || null,
  helperName: null,
  isAvailable: formData.isAvailable,
  status: "Active"
};


      const res = await fetch("http://localhost:3001/api/vehicles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) throw new Error("Failed to add vehicle");

      const newVehicle = await res.json();

      toast({
        title: "Vehicle Added",
        description: `${newVehicle.registration} successfully added.`,
      });

      if (onVehicleAdded) onVehicleAdded(newVehicle);

      // Reset form + close dialog
      setFormData({
        vehicleId: "",
        registration: "",
        type: "",
        model: "",
        make: "",
        capacity: "",
        batteryCapacity: "",
        range: "",
        driverName: "",
        isAvailable: true,
      });

      onOpenChange(false);
    } catch (err) {
      console.error("Error adding vehicle:", err);
      toast({
        title: "Error",
        description: "Could not add vehicle. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Add New Vehicle</DialogTitle>
          <DialogDescription>
            Register a new electric vehicle to your fleet
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 py-4">
          {/* Vehicle ID + Registration */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="vehicleId">Vehicle ID</Label>
              <Input
                id="vehicleId"
                placeholder="EV001"
                value={formData.vehicleId}
                onChange={(e) => handleChange("vehicleId", e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="registration">Registration Number</Label>
              <Input
                id="registration"
                placeholder="NIW1253"
                value={formData.registration}
                onChange={(e) => handleChange("registration", e.target.value)}
              />
            </div>
          </div>

          {/* Vehicle Type + Make */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="type">Vehicle Type</Label>
              <Select
                value={formData.type}
                onValueChange={(val) => handleChange("type", val)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Truck">Truck</SelectItem>
                  <SelectItem value="Van">Van</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="make">Make</Label>
              <Select
                value={formData.make}
                onValueChange={(val) => handleChange("make", val)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select make" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Tesla">Tesla</SelectItem>
                  <SelectItem value="Ford">Ford</SelectItem>
                  <SelectItem value="Mercedes">Mercedes</SelectItem>
                  <SelectItem value="Rivian">Rivian</SelectItem>
                  <SelectItem value="BYD">BYD</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Model + Capacity */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="model">Model</Label>
              <Input
                id="model"
                placeholder="Semi"
                value={formData.model}
                onChange={(e) => handleChange("model", e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="capacity">Load Capacity (cm)</Label>
              <Input
                id="capacity"
                type="number"
                placeholder="2.1"
                value={formData.capacity}
                onChange={(e) => handleChange("capacity", e.target.value)}
              />
            </div>
          </div>

          {/* Battery + Range */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="batteryCapacity">Battery Capacity (kWh)</Label>
              <Input
                id="batteryCapacity"
                type="number"
                placeholder="500"
                value={formData.batteryCapacity}
                onChange={(e) => handleChange("batteryCapacity", e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="range">Max Range (km)</Label>
              <Input
                id="range"
                type="number"
                placeholder="500"
                value={formData.range}
                onChange={(e) => handleChange("range", e.target.value)}
              />
            </div>
          </div>

          {/* Driver + Availability */}
          <div className="flex items-center space-x-2">
            <Switch
              id="active"
              checked={formData.isAvailable}
              onCheckedChange={(val) => handleChange("isAvailable", val)}
            />
            <Label htmlFor="active">Vehicle is active and available</Label>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={loading}>
            {loading ? "Adding..." : "Add Vehicle"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
