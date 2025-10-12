import { useEffect, useState, useCallback } from "react";
import { GoogleMap, useJsApiLoader, Polyline, Marker, InfoWindow } from "@react-google-maps/api";
import { Loader2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { routeService, OptimizedRoute } from "@/services/routeService";

const GOOGLE_MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || "";

// Route colors for different vehicles
const ROUTE_COLORS = [
  "#3B82F6", // Blue
  "#10B981", // Green
  "#F59E0B", // Amber
  "#EF4444", // Red
  "#8B5CF6", // Purple
  "#EC4899", // Pink
  "#14B8A6", // Teal
  "#F97316", // Orange
];

const mapContainerStyle = {
  width: "100%",
  height: "600px",
};

// Default center (Metro Manila)
const defaultCenter = {
  lat: 14.5995,
  lng: 120.9842,
};

const mapOptions: google.maps.MapOptions = {
  disableDefaultUI: false,
  zoomControl: true,
  mapTypeControl: true,
  streetViewControl: true,
  fullscreenControl: true,
};

interface MarkerInfo {
  position: { lat: number; lng: number };
  info: {
    type: 'start' | 'end';
    route: OptimizedRoute;
    index: number;
    color: string;
  };
}

export function RouteMapView() {
  const [routes, setRoutes] = useState<OptimizedRoute[]>([]);
  const [loading, setLoading] = useState(true);
  const [map, setMap] = useState<google.maps.Map | null>(null);
  const [selectedMarker, setSelectedMarker] = useState<MarkerInfo | null>(null);

  const { isLoaded, loadError } = useJsApiLoader({
    googleMapsApiKey: GOOGLE_MAPS_API_KEY,
  });

  useEffect(() => {
    fetchRoutes();
  }, []);

  useEffect(() => {
    if (map && routes.length > 0) {
      // Fit map to show all routes
      const bounds = new window.google.maps.LatLngBounds();
      routes.forEach(route => {
        if (route.geometry) {
          route.geometry.forEach(point => {
            bounds.extend({ lat: point[1], lng: point[0] });
          });
        }
      });
      map.fitBounds(bounds);
    }
  }, [map, routes]);

  const fetchRoutes = async () => {
    try {
      setLoading(true);
      const data = await routeService.getAllRoutes();
      
      // Filter routes that have geometry data
      const routesWithGeometry = data.filter((r: any) => r.geometry && r.geometry.length > 0);
      setRoutes(routesWithGeometry);
    } catch (error) {
      console.error("Failed to load routes:", error);
    } finally {
      setLoading(false);
    }
  };

  const onLoad = useCallback((map: google.maps.Map) => {
    setMap(map);
  }, []);

  if (loadError) {
    return (
      <div className="w-full h-[600px] bg-muted rounded-lg flex items-center justify-center">
        <p className="text-destructive">Error loading Google Maps</p>
      </div>
    );
  }

  if (!isLoaded || loading) {
    return (
      <div className="w-full h-[600px] bg-muted rounded-lg flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!GOOGLE_MAPS_API_KEY) {
    return (
      <div className="w-full h-[600px] bg-muted rounded-lg flex items-center justify-center">
        <div className="text-center">
          <p className="text-destructive text-lg">Google Maps API key not configured</p>
          <p className="text-sm text-muted-foreground mt-2">Add VITE_GOOGLE_MAPS_API_KEY to your .env file</p>
        </div>
      </div>
    );
  }

  if (routes.length === 0) {
    return (
      <div className="w-full h-[600px] bg-muted rounded-lg flex items-center justify-center">
        <div className="text-center">
          <p className="text-muted-foreground text-lg">No routes to display</p>
          <p className="text-sm text-muted-foreground mt-2">Create optimized routes to see them on the map</p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full h-[600px] rounded-lg overflow-hidden border">
      <GoogleMap
        mapContainerStyle={mapContainerStyle}
        center={defaultCenter}
        zoom={12}
        onLoad={onLoad}
        options={mapOptions}
      >
        {/* Draw route polylines */}
        {routes.map((route, index) => {
          const color = ROUTE_COLORS[index % ROUTE_COLORS.length];
          
          // Convert geometry to Google Maps format
          const path = route.geometry?.map(point => ({
            lat: point[1],
            lng: point[0]
          })) || [];

          return (
            <Polyline
              key={`route-${route.route_id}`}
              path={path}
              options={{
                strokeColor: color,
                strokeWeight: 4,
                strokeOpacity: 0.8,
              }}
            />
          );
        })}

        {/* Add start markers */}
        {routes.map((route, index) => {
          if (!route.geometry || route.geometry.length === 0) return null;

          const startPoint = route.geometry[0];
          const color = ROUTE_COLORS[index % ROUTE_COLORS.length];

          return (
            <Marker
              key={`start-${route.route_id}`}
              position={{ lat: startPoint[1], lng: startPoint[0] }}
              title={`Start: ${route.start_location}`}
              onClick={() => setSelectedMarker({
                position: { lat: startPoint[1], lng: startPoint[0] },
                info: {
                  type: 'start',
                  route,
                  index,
                  color
                }
              })}
              icon={{
                path: window.google.maps.SymbolPath.CIRCLE,
                scale: 8,
                fillColor: color,
                fillOpacity: 1,
                strokeColor: '#ffffff',
                strokeWeight: 2,
              }}
            />
          );
        })}

        {/* Add end markers */}
        {routes.map((route, index) => {
          if (!route.geometry || route.geometry.length === 0) return null;

          const endPoint = route.geometry[route.geometry.length - 1];
          const color = ROUTE_COLORS[index % ROUTE_COLORS.length];

          return (
            <Marker
              key={`end-${route.route_id}`}
              position={{ lat: endPoint[1], lng: endPoint[0] }}
              title={`End: ${route.end_location}`}
              onClick={() => setSelectedMarker({
                position: { lat: endPoint[1], lng: endPoint[0] },
                info: {
                  type: 'end',
                  route,
                  index,
                  color
                }
              })}
              icon={{
                path: window.google.maps.SymbolPath.FORWARD_CLOSED_ARROW,
                scale: 6,
                fillColor: color,
                fillOpacity: 1,
                strokeColor: '#ffffff',
                strokeWeight: 2,
              }}
            />
          );
        })}

        {/* Info Window */}
        {selectedMarker && (
          <InfoWindow
            position={selectedMarker.position}
            onCloseClick={() => setSelectedMarker(null)}
          >
            <div className="p-2">
              <p className="font-semibold">
                {selectedMarker.info.type === 'start' ? '🟢 Start' : '🏁 End'}: {' '}
                {selectedMarker.info.type === 'start' 
                  ? selectedMarker.info.route.start_location 
                  : selectedMarker.info.route.end_location}
              </p>
              <p className="text-sm mt-2"><strong>Route:</strong> {selectedMarker.info.route.route_name}</p>
              <p className="text-sm"><strong>Vehicle:</strong> {selectedMarker.info.route.vehicle_id}</p>
              <p className="text-sm"><strong>Driver:</strong> {selectedMarker.info.route.driver_name}</p>
              <p className="text-sm"><strong>Distance:</strong> {selectedMarker.info.route.distance_km?.toFixed(2)} km</p>
              <p className="text-sm"><strong>Duration:</strong> {Math.round(selectedMarker.info.route.estimated_duration)} min</p>
              <Badge 
                className="mt-2" 
                style={{ backgroundColor: selectedMarker.info.color, color: 'white' }}
              >
                Route {selectedMarker.info.index + 1}
              </Badge>
            </div>
          </InfoWindow>
        )}
      </GoogleMap>
    </div>
  );
}