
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
  const { toast } = useToast();

  // ✅ states for form fields
  const [orderId, setOrderId] = useState("");
  const [customerRef, setCustomerRef] = useState("");
  const [deliveryDate, setDeliveryDate] = useState<Date>();
  const [timeSlot, setTimeSlot] = useState("");
  const [priority, setPriority] = useState("");
  const [load, setLoad] = useState<number | null>(null);
  const [assignedVehicle, setAssignedVehicle] = useState("");
  const [assignedDriver, setAssignedDriver] = useState("");

  // ✅ address states
  const [address, setAddress] = useState("");
  const [lat, setLat] = useState<number>(14.5995); // default Manila
  const [lng, setLng] = useState<number>(120.9842); // default Manila

  const inputRef = useRef<HTMLInputElement | null>(null);
  const addressContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<HTMLDivElement | null>(null);

  const mapInstance = useRef<google.maps.Map | null>(null);
  const markerInstance = useRef<google.maps.Marker | null>(null);
  const [vehicles, setVehicles] = useState<any[]>([]);

  const resetForm = () => {
  setOrderId("");
  setCustomerRef("");
  setDeliveryDate(undefined);
  setTimeSlot("");
  setPriority("");
  setLoad(null);
  setAssignedVehicle("");
  setAssignedDriver("");
  setAddress("");
  setLat(14.5995); // Manila default
  setLng(120.9842);

  // reset map/marker
  mapInstance.current = null;
  markerInstance.current = null;
};

  
  useEffect(() => {
      if (open) {
    fetch("http://localhost:3001/api/vehicles")
      .then((res) => res.json())
      .then((data) => setVehicles(data))
      .catch((err) => console.error("Error fetching vehicles:", err));
    }
    if (!open) return;

    loadGoogleMapsScript().then(() => {
      if (!inputRef.current || !mapRef.current) return;

      // ✅ Initialize map only once
      if (!mapInstance.current) {
        mapInstance.current = new google.maps.Map(mapRef.current, {
          center: { lat, lng },
          zoom: 12,
        });

        markerInstance.current = new google.maps.Marker({
          position: { lat, lng },
          map: mapInstance.current,
          draggable: true,
        });

        // ✅ When marker dragged → update lat/lng + address
        markerInstance.current.addListener("dragend", () => {
          const pos = markerInstance.current?.getPosition();
          if (!pos) return;

          setLat(pos.lat());
          setLng(pos.lng());
          setAddress("Fetching address...");

          const geocoder = new google.maps.Geocoder();
          geocoder.geocode({ location: pos }, (results, status) => {
            if (status === "OK" && results[0]) {
              setAddress(results[0].formatted_address);
            } else {
              setAddress(`${pos.lat()}, ${pos.lng()}`);
            }
          });
        });
      }

      // ✅ Setup autocomplete
      const autocomplete = new google.maps.places.Autocomplete(inputRef.current, {
        types: ["geocode", "establishment"],
        componentRestrictions: { country: "ph" },
      });

      autocomplete.addListener("place_changed", () => {
        const place = autocomplete.getPlace();
        if (!place.geometry || !place.geometry.location) return;

        const isMetroManila = place.address_components?.some((c) =>
          ["Metro Manila", "NCR"].includes(c.long_name)
        );

        if (!isMetroManila) {
          alert("❌ Only Metro Manila addresses are allowed");
          return;
        }

        const location = place.geometry.location;
        setAddress(place.formatted_address || "");
        setLat(location.lat());
        setLng(location.lng());

        if (mapInstance.current && markerInstance.current) {
          mapInstance.current.setCenter(location);
          markerInstance.current.setPosition(location);
        }
      });

      // ✅ Fix dropdown positioning
      const positionDropdown = () => {
        const pac = document.querySelector(".pac-container") as HTMLElement;
        const container = addressContainerRef.current;
        if (pac && container && !container.contains(pac)) {
          container.appendChild(pac);
          Object.assign(pac.style, {
            position: "absolute",
            top: "100%",
            left: "0",
            right: "0",
            width: "100%",
            zIndex: "50",
            backgroundColor: "white",
          });
        }
      };

      const observer = new MutationObserver(() => {
        const pac = document.querySelector(".pac-container");
        if (pac) positionDropdown();
      });
      observer.observe(document.body, { childList: true, subtree: true });
      setTimeout(positionDropdown, 100);

      return () => observer.disconnect();
    });
  }, [open]);

  // ✅ Save order
  const handleSave = async () => {
    try {
      const res = await fetch("http://localhost:3001/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          order_code: orderId,
          customer_ref: customerRef,
          customer_location: address,
          barangay: "Metro Manila",
          delivery_date: deliveryDate
            ? deliveryDate.toISOString().split("T")[0]
            : null,
          delivery_window: timeSlot,
          service_type: "Delivery",
          priority,
          vehicle_id: assignedVehicle !== "none" ? assignedVehicle : null,
          driver_id: assignedDriver !== "none" ? assignedDriver : null,
          status: "Scheduled",
          latitude: lat,
          longitude: lng,
          load,
        }),
      });

      if (!res.ok) throw new Error("Failed to create order");

      toast({
        title: "✅ Order Created",
        description: `Order ${orderId} saved with address: ${address}`,
      });

      onOpenChange(false);
    } catch (err) {
      console.error(err);
      toast({
        title: "❌ Error",
        description: "Failed to save order",
        variant: "destructive",
      });
    }
  };

  return (
      <Dialog
    open={open}
    onOpenChange={(isOpen) => {
      if (!isOpen) {
        resetForm(); // clear all form fields
        const pac = document.querySelector(".pac-container");
        if (pac) pac.remove(); // cleanup autocomplete dropdown
      }
      onOpenChange(isOpen); // still call the parent handler
    }}
  >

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
              <Input
                id="orderId"
                placeholder="ORD001"
                value={orderId}
                onChange={(e) => setOrderId(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="customerRef">Customer Reference</Label>
              <Input
                id="customerRef"
                placeholder="S649250136980"
                value={customerRef}
                onChange={(e) => setCustomerRef(e.target.value)}
              />
            </div>
          </div>

          {/* ✅ Delivery Address + Map */}
          <div className="space-y-2 relative" ref={addressContainerRef}>
            <Label htmlFor="deliveryAddress">Delivery Address</Label>
            <Input
              id="deliveryAddress"
              ref={inputRef}
              placeholder="Start typing delivery address..."
              value={address}
              onChange={(e) => setAddress(e.target.value)}
            />
            <p className="text-xs text-gray-500">
              📍 Lat: {lat}, Lng: {lng}
            </p>
            <div
              ref={mapRef}
              id="map"
              className="w-full h-64 rounded-md border mt-2"
            />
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
              <Select onValueChange={setTimeSlot}>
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

          {/* Priority + Load */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="priority">Priority</Label>
              <Select onValueChange={setPriority}>
                <SelectTrigger>
                  <SelectValue placeholder="Priority" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="High">High</SelectItem>
                  <SelectItem value="Medium">Medium</SelectItem>
                  <SelectItem value="Low">Low</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="load">Load</Label>
              <Select onValueChange={(val) => setLoad(parseInt(val))}>
                <SelectTrigger>
                  <SelectValue placeholder="Select load" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1">Load 1 - ≤ 0.8 — 1</SelectItem>
                  <SelectItem value="2">Load 2 - &gt; 0.8 — 2 cm</SelectItem>
                  <SelectItem value="3">Load 3 - Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Vehicle + Driver */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="assignedVehicle">Assigned Vehicle</Label>
              <Select onValueChange={setAssignedVehicle}>
                <SelectTrigger>
                  <SelectValue placeholder="Select vehicle" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Auto-assign</SelectItem>
                  {vehicles.map((v) => (
                    <SelectItem key={v.id} value={v.id}>
                      {v.id} - {v.model}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="assignedDriver">Assigned Driver</Label>
              <Select onValueChange={setAssignedDriver}>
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
        <Button
          variant="outline"
          onClick={() => {
            resetForm();           // clear all fields
            onOpenChange(false);   // close the dialog
          }}
        >
          Cancel
        </Button>

          <Button
            onClick={() => {
              handleSave();   // run the save logic
              resetForm();    // clear the form right after clicking save
            }}
          >
            Create Order
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
