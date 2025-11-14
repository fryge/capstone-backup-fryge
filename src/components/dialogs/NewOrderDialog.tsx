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
import { CalendarIcon, AlertCircle } from "lucide-react";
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
  const [addressError, setAddressError] = useState("");
  const [dateError, setDateError] = useState("");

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
    setAddressError("");
    setDateError("");
    mapInstance.current = null;
    markerInstance.current = null;
  };

  const clearAddressFields = () => {
    setAddress("");
    setBarangay("");
    setCity("");
    setProvince("");
    setLat(14.5995);
    setLng(120.9842);
    if (inputRef.current) {
      inputRef.current.value = "";
    }
    if (markerInstance.current && mapInstance.current) {
      const defaultLocation = { lat: 14.5995, lng: 120.9842 };
      markerInstance.current.setPosition(defaultLocation);
      mapInstance.current.setCenter(defaultLocation);
    }
  };

  const showAddressError = (message: string) => {
    setAddressError(message);
    clearAddressFields();
    
    toast({
      title: "❌ Invalid Address",
      description: message,
      variant: "destructive",
    });
  };

  const isMetroManilaAddress = (place: google.maps.places.PlaceResult): boolean => {
    return place.address_components?.some((c) =>
      ["Metro Manila", "NCR", "National Capital Region"].includes(c.long_name)
    ) || false;
  };

  const isPastDate = (date: Date): boolean => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return date < today;
  };

  const handleDateSelect = (date: Date | undefined) => {
    if (date && isPastDate(date)) {
      setDateError("Delivery date cannot be in the past");
      setDeliveryDate(undefined);
      
      toast({
        title: "❌ Invalid Date",
        description: "Please select a delivery date that is today or in the future",
        variant: "destructive",
      });
    } else {
      setDateError("");
      setDeliveryDate(date);
    }
  };

  useEffect(() => {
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
          setAddressError("");

          const geocoder = new google.maps.Geocoder();
          geocoder.geocode({ location: pos }, (results, status) => {
            if (status === "OK" && results[0]) {
              const result = results[0];
              
              if (!isMetroManilaAddress(result)) {
                showAddressError("Only Metro Manila addresses are allowed. Please select an address within Metro Manila.");
                return;
              }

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

        // ✅ Check if address is in Metro Manila
        if (!isMetroManilaAddress(place)) {
          showAddressError("Only Metro Manila addresses are allowed. Please select an address within Metro Manila.");
          return;
        }

        const location = place.geometry.location;
        setAddress(place.formatted_address || "");
        setLat(location.lat());
        setLng(location.lng());
        setAddressError("");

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

  // ✅ Handle manual address input change
  const handleAddressChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setAddress(e.target.value);
    setAddressError("");
  };

  // ✅ Save order
  const handleSave = async () => {
    // ✅ Validate delivery date
    if (deliveryDate && isPastDate(deliveryDate)) {
      setDateError("Delivery date cannot be in the past");
      toast({
        title: "❌ Invalid Date",
        description: "Please select a delivery date that is today or in the future",
        variant: "destructive",
      });
      return;
    }

    // ✅ Validate address is in Metro Manila before saving
    if (address && !isMetroManilaAddress({ address_components: [] })) {
      // Additional validation can be added here if needed
      if (!city.includes("Manila") && !province.includes("Metro Manila") && !province.includes("NCR")) {
        showAddressError("Please select a valid Metro Manila address before saving.");
        return;
      }
    }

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

      resetForm();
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
          <DialogTitle>Create Nessw Order</DialogTitle>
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
            <div className="relative">
              <Input 
                id="deliveryAddress" 
                ref={inputRef} 
                placeholder="Start typing delivery address..." 
                value={address} 
                onChange={handleAddressChange}
                className={addressError ? "border-destructive pr-10" : ""}
              />
              {addressError && (
                <AlertCircle className="h-4 w-4 text-destructive absolute right-3 top-3" />
              )}
            </div>
            {addressError && (
              <p className="text-sm text-destructive flex items-center gap-1">
                <AlertCircle className="h-4 w-4" />
                {addressError}
              </p>
            )}
            <p className="text-xs text-gray-500 mt-1">
              📍 Lat: {lat}, Lng: {lng}<br />
              🏙️ City: {city || "N/A"} | 🌆 Province: {province || "N/A"}
              {/* Barangay preview removed as requested */}
            </p>
            <div ref={mapRef} id="map" className="w-full h-64 rounded-md border mt-2" />
          </div>

          {/* Delivery Date + Time Slot */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Delivery Date</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button 
                    variant="outline" 
                    className={`w-full justify-start text-left font-normal ${dateError ? "border-destructive" : ""}`}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {deliveryDate ? format(deliveryDate, "PPP") : "Pick a date"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0">
                  <Calendar 
                    mode="single" 
                    selected={deliveryDate} 
                    onSelect={handleDateSelect} 
                    initialFocus 
                    disabled={(date) => isPastDate(date)}
                  />
                </PopoverContent>
              </Popover>
              {dateError && (
                <p className="text-sm text-destructive flex items-center gap-1">
                  <AlertCircle className="h-4 w-4" />
                  {dateError}
                </p>
              )}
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
          <Button onClick={handleSave}>Create Order</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}