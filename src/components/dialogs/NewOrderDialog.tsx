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
  const [customerName, setCustomerName] = useState("");
  const [contactNumber, setContactNumber] = useState("");
  const [deliveryDate, setDeliveryDate] = useState<Date>();
  const [timeSlot, setTimeSlot] = useState("");
  const [priority, setPriority] = useState("");
  const [load, setLoad] = useState<number | null>(null);

  // ✅ address states
  const [address, setAddress] = useState("");
  const [lat, setLat] = useState<number>(14.5995);
  const [lng, setLng] = useState<number>(120.9842);
  const [barangay, setBarangay] = useState("");
  const [city, setCity] = useState("");
  const [province, setProvince] = useState("");

  const inputRef = useRef<HTMLInputElement | null>(null);
  const addressContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<HTMLDivElement | null>(null);

  const mapInstance = useRef<google.maps.Map | null>(null);
  const markerInstance = useRef<google.maps.Marker | null>(null);
  const [vehicles, setVehicles] = useState<any[]>([]);

  const resetForm = () => {
    setOrderId("");
    setCustomerRef("");
    setCustomerName("");
    setContactNumber("");
    setDeliveryDate(undefined);
    setTimeSlot("");
    setPriority("");
    setLoad(null);
    setAddress("");
    setBarangay("");
    setCity("");
    setProvince("");
    setLat(14.5995);
    setLng(120.9842);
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
              const result = results[0];
              setAddress(result.formatted_address);

              let brgy = "";
              let cityName = "";
              let prov = "";

              result.address_components?.forEach((comp) => {
                if (comp.types.includes("sublocality_level_1") || comp.types.includes("neighborhood")) {
                  brgy = comp.long_name;
                }
                if (comp.types.includes("locality")) {
                  cityName = comp.long_name;
                }
                if (comp.types.includes("administrative_area_level_1")) {
                  prov = comp.long_name;
                }
              });

              setBarangay(brgy);
              setCity(cityName);
              setProvince(prov);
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

        // ✅ Extract barangay, city, province
        let brgy = "";
        let cityName = "";
        let prov = "";

        place.address_components?.forEach((comp) => {
          if (comp.types.includes("sublocality_level_1") || comp.types.includes("neighborhood")) {
            brgy = comp.long_name;
          }
          if (comp.types.includes("locality")) {
            cityName = comp.long_name;
          }
          if (comp.types.includes("administrative_area_level_1")) {
            prov = comp.long_name;
          }
        });

        setBarangay(brgy);
        setCity(cityName);
        setProvince(prov);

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
    // Step 1️⃣ — Create or get the customer
    const customerRes = await fetch("http://localhost:3001/api/customers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
          customer_ref: customerRef, // ✅ send your manually entered reference
        name: customerName,
        contact_number: contactNumber,
      }),
    });

    if (!customerRes.ok) throw new Error("Failed to create customer");

    const customerData = await customerRes.json();
    const customerId = customerData.data.customer_id; // ✅ Get the new customer_id

    // Step 2️⃣ — Create order linked to that customer
    const orderRes = await fetch("http://localhost:3001/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        order_code: orderId,
        customer_ref: customerId, // ✅ now linked to inserted customer
        customer_name: customerName,
        contact_number: contactNumber,
        address_line: address,
        barangay,
        city,
        province,
        delivery_date: deliveryDate
          ? deliveryDate.toISOString().split("T")[0]
          : null,
        time_slot: timeSlot,
        service_type: "Delivery",
        priority,
        status: "pending",
        latitude: lat,
        longitude: lng,
        load_kg: load,
      }),
    });

    if (!orderRes.ok) throw new Error("Failed to create order");

    toast({
      title: "✅ Order Created",
      description: `Order ${orderId} saved for ${customerName}`,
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
          resetForm();
          const pac = document.querySelector(".pac-container");
          if (pac) pac.remove();
        }
        onOpenChange(isOpen);
      }}
    >
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Create New Order</DialogTitle>
          <DialogDescription>Add a new delivery order to the system</DialogDescription>
        </DialogHeader>

        <div className="grid gap-6 py-4">
          {/* Order ID + Customer Ref */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="orderId">Order ID</Label>
              <Input id="orderId" placeholder="ORD001" value={orderId} onChange={(e) => setOrderId(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="customerRef">Customer Reference</Label>
              <Input id="customerRef" placeholder="S649250136980" value={customerRef} onChange={(e) => setCustomerRef(e.target.value)} />
            </div>
          </div>

          {/* Customer Name + Contact */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="customerName">Customer Name</Label>
              <Input id="customerName" placeholder="Juan Dela Cruz" value={customerName} onChange={(e) => setCustomerName(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="contactNumber">Contact Number</Label>
              <Input id="contactNumber" placeholder="09171234567" value={contactNumber} onChange={(e) => setContactNumber(e.target.value)} />
            </div>
          </div>

          {/* Address + Map */}
          <div className="space-y-2 relative" ref={addressContainerRef}>
            <Label htmlFor="deliveryAddress">Delivery Address</Label>
            <Input id="deliveryAddress" ref={inputRef} placeholder="Start typing delivery address..." value={address} onChange={(e) => setAddress(e.target.value)} />
            <p className="text-xs text-gray-500 mt-1">
              📍 Lat: {lat}, Lng: {lng}<br />
              🏘️ Barangay: {barangay || "N/A"} | 🏙️ City: {city || "N/A"} | 🌆 Province: {province || "N/A"}
            </p>
            <div ref={mapRef} id="map" className="w-full h-64 rounded-md border mt-2" />
          </div>

          {/* Delivery Date + Time Slot */}
{/* Delivery Date + Time Slot */}
<div className="grid grid-cols-2 gap-4">
  <div className="space-y-2">
    <Label>Delivery Date</Label>
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline" className="w-full justify-start text-left font-normal">
          <CalendarIcon className="mr-2 h-4 w-4" />
          {deliveryDate ? format(deliveryDate, "PPP") : "Pick a date"}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0">
        <Calendar mode="single" selected={deliveryDate} onSelect={setDeliveryDate} initialFocus />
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
        <SelectItem value="08:00-12:00">Morning (08:00 - 12:00)</SelectItem>
        <SelectItem value="12:00-17:00">Afternoon (12:00 - 17:00)</SelectItem>
        <SelectItem value="17:00-20:00">Evening (17:00 - 20:00)</SelectItem>
      </SelectContent>
    </Select>
  </div>
</div>


          {/* Load */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="load">Load</Label>
              <Select onValueChange={(val) => setLoad(parseInt(val))}>
                <SelectTrigger>
                  <SelectValue placeholder="Select load" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1">Load 1 - ≤ 0.8 — 1</SelectItem>
                  <SelectItem value="2">Load 2 - &gt; 0.8 — 2 cm</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => { resetForm(); onOpenChange(false); }}>Cancel</Button>
          <Button onClick={() => { handleSave(); resetForm(); }}>Create Order</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

