import { useState, useEffect, useRef } from "react";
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
import { Textarea } from "@/components/ui/textarea";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { CalendarIcon } from "lucide-react";
import { format } from "date-fns";
import { useToast } from "@/hooks/use-toast";


// ✅ Google Maps API key
const GOOGLE_MAPS_API_KEY = "AIzaSyB6gMEqRkOrYewxfe83g1wqJ1sYkrg0r6Y";


function loadGoogleMapsScript() {
  return new Promise<void>((resolve, reject) => {
    if (window.google && window.google.maps) {
      resolve();
      return;
    }
    const existing = document.getElementById("google-maps");
    if (existing) {
      existing.addEventListener("load", () => resolve());
      return;
    }
    const script = document.createElement("script");
    script.id = "google-maps";
    script.src = `https://maps.googleapis.com/maps/api/js?key=${GOOGLE_MAPS_API_KEY}&libraries=places`;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => reject("❌ Google Maps failed to load");
    document.body.appendChild(script);
  });
}


interface NewOrderDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}


export function NewOrderDialog({ open, onOpenChange }: NewOrderDialogProps) {
  const [deliveryDate, setDeliveryDate] = useState<Date>();
  const { toast } = useToast();

  // ✅ address states
  const [address, setAddress] = useState("");
  const [lat, setLat] = useState<number | null>(null);
  const [lng, setLng] = useState<number | null>(null);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const addressContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;

    loadGoogleMapsScript().then(() => {
      if (!inputRef.current) return;

      const autocomplete = new google.maps.places.Autocomplete(inputRef.current, {
        types: ["geocode", "establishment"],
        componentRestrictions: { country: "ph" },
      });

      autocomplete.addListener("place_changed", () => {
        const place = autocomplete.getPlace();
        if (!place.geometry || !place.geometry.location) return;
        setAddress(place.formatted_address || "");
        setLat(place.geometry.location.lat());
        setLng(place.geometry.location.lng());
      });

      // Position the dropdown properly below the input field
      const positionDropdown = () => {
        const pac = document.querySelector(".pac-container") as HTMLElement;
        const input = inputRef.current;
        const container = addressContainerRef.current;
        
        if (pac && input && container) {
          // Move the dropdown inside the address container
          if (!container.contains(pac)) {
            container.appendChild(pac);
          }
          
          // Position it right below the input field
          Object.assign(pac.style, {
            position: 'absolute',
            top: '100%',
            left: '0',
            right: '0',
            width: '100%',
            zIndex: '50',
            maxHeight: '200px',
            overflowY: 'auto',
            backgroundColor: 'white',
            border: '1px solid #e2e8f0',
            borderRadius: '6px',
            boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)',
            marginTop: '4px'
          });
        }
      };

      // Watch for when the dropdown appears
      const observer = new MutationObserver(() => {
        const pac = document.querySelector(".pac-container");
        if (pac) {
          positionDropdown();
        }
      });

      observer.observe(document.body, { childList: true, subtree: true });

      // Initial positioning
      setTimeout(positionDropdown, 100);

      // Cleanup
      return () => {
        observer.disconnect();
      };
    });
  }, [open]);

  const handleSave = () => {
    toast({
      title: "Order Created",
      description: `Order saved with address: ${address} (Lat: ${lat}, Lng: ${lng})`,
    });
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Create New Order</DialogTitle>
          <DialogDescription>
            Add a new delivery order to the system
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-6 py-4">
          {/* Order ID + Customer Ref */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="orderId">Order ID</Label>
              <Input id="orderId" placeholder="ORD001" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="customerRef">Customer Reference</Label>
              <Input id="customerRef" placeholder="S649250136980" />
            </div>
          </div>

          {/* Customer */}
          <div className="space-y-2">
            <Label htmlFor="customer">Customer</Label>
            <Input id="customer" placeholder="IKEA Pasay City" />
          </div>

          {/* ✅ Delivery Address (with Google Autocomplete) */}
          <div className="space-y-2 relative" ref={addressContainerRef}>
            <Label htmlFor="deliveryAddress">Delivery Address</Label>
            <Input
              id="deliveryAddress"
              ref={inputRef}
              placeholder="Start typing delivery address..."
              value={address}
              onChange={(e) => setAddress(e.target.value)}
            />
            {lat && lng && (
              <p className="text-xs text-gray-500">
                📍 Lat: {lat}, Lng: {lng}
              </p>
            )}
          </div>

          {/* Delivery Date + Time Slot */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Delivery Date</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className="w-full justify-start text-left font-normal"
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {deliveryDate ? format(deliveryDate, "PPP") : "Pick a date"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0">
                  <Calendar
                    mode="single"
                    selected={deliveryDate}
                    onSelect={setDeliveryDate}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
            </div>
            <div className="space-y-2">
              <Label htmlFor="timeSlot">Time Slot</Label>
              <Select>
                <SelectTrigger>
                  <SelectValue placeholder="Select time slot" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="morning">Morning (08:00 - 12:00)</SelectItem>
                  <SelectItem value="afternoon">Afternoon (12:00 - 17:00)</SelectItem>
                  <SelectItem value="evening">Evening (17:00 - 20:00)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Priority, Weight, Packages */}
          <div className="grid grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="priority">Priority</Label>
              <Select>
                <SelectTrigger>
                  <SelectValue placeholder="Priority" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="low">Low</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="weight">Weight (kg)</Label>
              <Input id="weight" type="number" placeholder="25.5" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="packages">Number of Packages</Label>
              <Input id="packages" type="number" placeholder="3" />
            </div>
          </div>

          {/* Vehicle + Driver */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="assignedVehicle">Assigned Vehicle</Label>
              <Select>
                <SelectTrigger>
                  <SelectValue placeholder="Select vehicle" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Auto-assign</SelectItem>
                  <SelectItem value="ev001">EV001 - Tesla Semi</SelectItem>
                  <SelectItem value="ev002">EV002 - Ford E-Transit</SelectItem>
                  <SelectItem value="ev003">EV003 - Mercedes eSprinter</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="assignedDriver">Assigned Driver</Label>
              <Select>
                <SelectTrigger>
                  <SelectValue placeholder="Select driver" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Auto-assign</SelectItem>
                  <SelectItem value="michael">Michael Jugo</SelectItem>
                  <SelectItem value="rogelio">Rogelio Angeles</SelectItem>
                  <SelectItem value="carlo">Carlo Concepcion</SelectItem>
                  <SelectItem value="gary">Gary Salazar</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSave}>Create Order</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}