import { useEffect, useState, useCallback, useRef } from "react";
import { GoogleMap, useJsApiLoader, Polyline, Marker, InfoWindow } from "@react-google-maps/api";
import { Loader2, MapPin, Navigation, Clock, Route, AlertTriangle, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { routeService, OptimizedRoute } from "@/services/routeService";
import { Button } from "@/components/ui/button";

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
  height: "500px", // Reduced height
};

// Default center (Metro Manila)
const defaultCenter = {
  lat: 14.5995,
  lng: 120.9842,
};

const mapOptions: google.maps.MapOptions = {
  disableDefaultUI: false,
  zoomControl: true,
  mapTypeControl: false, // Simplified controls
  streetViewControl: false,
  fullscreenControl: true,
};

interface MarkerInfo {
  position: { lat: number; lng: number };
  info: {
    type: 'start' | 'end' | 'stop';
    route: OptimizedRoute;
    index: number;
    color: string;
    stopNumber?: number;
    address?: string;
  };
}

interface RouteDetails {
  route_id: string;
  vehicle_id: string;
  total_distance_km: number;
  total_duration_minutes: number;
  total_estimated_time_min: number;
  total_energy_used_kwh: number;
  route_date: string;
  route_name: string;
  total_stops: number;
  simulation_complete: boolean;
  optimized_stops: Array<{
    stop_number: number;
    latitude: number;
    longitude: number;
    address: string;
    city: string;
    estimated_service_time: number;
    estimated_distance_km: number;
    estimated_time_min: number;
  }>;
  message: string;
}

// Extended interface for Polyline options to include dashArray
interface ExtendedPolylineOptions extends google.maps.PolylineOptions {
  dashArray?: number[];
}

interface RouteMapViewProps {
  selectedRoute?: string | null;
  onRouteSelect?: (routeId: string | null) => void;
}

// Helper function for number formatting
const formatNumber = (value: any, decimals: number = 2): string => {
  if (typeof value === 'number') {
    return value.toFixed(decimals);
  }
  if (typeof value === 'string') {
    const num = parseFloat(value);
    return isNaN(num) ? `0.${'0'.repeat(decimals)}` : num.toFixed(decimals);
  }
  return `0.${'0'.repeat(decimals)}`;
};

// Helper functions for coordinate validation
const isValidCoordinate = (lat: any, lng: any): boolean => {
  if (lat === null || lng === null || lat === undefined || lng === undefined) {
    return false;
  }
  
  const numLat = typeof lat === 'string' ? parseFloat(lat) : lat;
  const numLng = typeof lng === 'string' ? parseFloat(lng) : lng;
  
  return !isNaN(numLat) && !isNaN(numLng) && 
         numLat >= -90 && numLat <= 90 && 
         numLng >= -180 && numLng <= 180;
};

const safeCoordinate = (lat: any, lng: any): { lat: number; lng: number } | null => {
  if (!isValidCoordinate(lat, lng)) {
    console.warn('Invalid coordinate:', { lat, lng });
    return null;
  }
  
  const numLat = typeof lat === 'string' ? parseFloat(lat) : lat;
  const numLng = typeof lng === 'string' ? parseFloat(lng) : lng;
  
  return { lat: numLat, lng: numLng };
};

export function RouteMapView({ selectedRoute: externalSelectedRoute, onRouteSelect }: RouteMapViewProps) {
  // Internal state for when component is used standalone
  const [internalSelectedRoute, setInternalSelectedRoute] = useState<string | null>(null);
  
  // Use external selectedRoute if provided, otherwise use internal state
  const selectedRoute = externalSelectedRoute !== undefined ? externalSelectedRoute : internalSelectedRoute;
  
  const setSelectedRoute = useCallback((routeId: string | null) => {
    if (onRouteSelect) {
      onRouteSelect(routeId);
    } else {
      setInternalSelectedRoute(routeId);
    }
  }, [onRouteSelect]);

  const [routes, setRoutes] = useState<OptimizedRoute[]>([]);
  const [routeDetails, setRouteDetails] = useState<RouteDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [map, setMap] = useState<google.maps.Map | null>(null);
  const [selectedMarker, setSelectedMarker] = useState<MarkerInfo | null>(null);
  const [showRoutePanel, setShowRoutePanel] = useState(true); // Control panel visibility
  
  // Refs to track map objects for cleanup
  const routePolylineRef = useRef<google.maps.Polyline | null>(null);
  const stopMarkersRef = useRef<google.maps.Marker[]>([]);

  const { isLoaded, loadError } = useJsApiLoader({
    googleMapsApiKey: GOOGLE_MAPS_API_KEY,
  });

  useEffect(() => {
    fetchRoutes();
  }, []);

  useEffect(() => {
    if (selectedRoute) {
      fetchRouteDetails(selectedRoute);
      setShowRoutePanel(true);
    } else {
      setRouteDetails(null);
      clearSelectedRoute();
    }
  }, [selectedRoute]);

  const fetchRoutes = async () => {
    try {
      setLoading(true);
      const data = await routeService.getAllRoutes();
      
      const routesWithGeometry = data.filter((route: OptimizedRoute) => 
        route.geometry && route.geometry.length > 0
      );
      setRoutes(routesWithGeometry);
    } catch (error) {
      console.error("Failed to load routes:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchRouteDetails = async (routeId: string) => {
    try {
      setDetailLoading(true);
      const data = await routeService.getRouteDetails(routeId);
      
      // Validate the response data
      if (!data || !data.optimized_stops || !Array.isArray(data.optimized_stops)) {
        throw new Error('Invalid route data structure');
      }
      
      setRouteDetails(data);
      renderSelectedRouteOnMap(data);
    } catch (error) {
      console.error("Failed to load route details:", error);
      setRouteDetails(null);
      clearSelectedRoute();
    } finally {
      setDetailLoading(false);
    }
  };



const renderSelectedRouteOnMap = (routeData: RouteDetails) => {
  if (!map || !routeData.optimized_stops || routeData.optimized_stops.length === 0) {
    console.warn('No map or optimized stops available');
    return;
  }

  clearSelectedRoute();

  // Use actual road geometry if available from Python service, otherwise fallback to straight lines
  let path: { lat: number; lng: number }[] = [];

  // Check if geometry exists and is valid
  const hasRoadGeometry = routeData.geometry && 
                          Array.isArray(routeData.geometry) && 
                          routeData.geometry.length > 0;

  if (hasRoadGeometry) {
    // Use the actual road geometry from OSRM/Python service
    console.log('🎯 Using road geometry with', routeData.geometry!.length, 'points');
    path = routeData.geometry!
      .map((point: [number, number]) => {
        // Geometry is in [lng, lat] format from Python service
        return safeCoordinate(point[1], point[0]); // Convert to {lat, lng}
      })
      .filter((coord): coord is { lat: number; lng: number } => coord !== null);
  } else {
    // Fallback: if no road geometry, connect stops with straight lines
    console.log('⚠️ No road geometry available, using straight lines between stops');
    path = routeData.optimized_stops
      .map(stop => safeCoordinate(stop.latitude, stop.longitude))
      .filter((coord): coord is { lat: number; lng: number } => coord !== null);
  }

  if (path.length === 0) {
    console.error('❌ No valid coordinates found for route');
    return;
  }

  // Create route polyline - use geodesic: false for road following
  const polylineOptions: ExtendedPolylineOptions = {
    path: path,
    geodesic: false, // FALSE for following roads, TRUE for straight lines
    strokeColor: routeData.simulation_complete ? '#FF0000' : '#FF9900',
    strokeOpacity: routeData.simulation_complete ? 1.0 : 0.7,
    strokeWeight: routeData.simulation_complete ? 6 : 4,
    map: map
  };

  // Add dashArray only for non-optimized routes
  if (!routeData.simulation_complete) {
    polylineOptions.dashArray = [5, 5];
  }

  routePolylineRef.current = new window.google.maps.Polyline(polylineOptions);

  // Sort stops by stop_number to ensure correct sequence
  const sortedStops = [...routeData.optimized_stops].sort((a, b) => 
    (a.stop_number || 0) - (b.stop_number || 0)
  );

  // Create stop markers only for valid coordinates
  sortedStops.forEach((stop, index) => {
    const coord = safeCoordinate(stop.latitude, stop.longitude);
    if (!coord) {
      console.warn(`Skipping invalid coordinate for stop ${stop.stop_number}`);
      return;
    }

    // Use stop_number if available, otherwise use index + 1
    const stopNumber = stop.stop_number || index + 1;

    const marker = new window.google.maps.Marker({
      position: coord,
      map: map,
      title: `Stop ${stopNumber}: ${stop.address}`,
      label: {
        text: `${stopNumber}`,
        color: 'white',
        fontWeight: 'bold',
        fontSize: '12px'
      },
      icon: {
        path: window.google.maps.SymbolPath.CIRCLE,
        scale: 10,
        fillColor: getStopColor(stopNumber, sortedStops.length),
        fillOpacity: 1,
        strokeColor: '#FFFFFF',
        strokeWeight: 2
      }
    });

    // Add click listener to show stop info
    marker.addListener('click', () => {
      const optimizedRoute: OptimizedRoute = {
        route_id: routeData.route_id,
        route_name: routeData.route_name || `Route ${routeData.route_id}`,
        vehicle_id: routeData.vehicle_id,
        vehicle_model: 'Standard Vehicle',
        driver_name: 'Driver',
        helper_name: 'Assistant',
        start_location: sortedStops[0]?.address || 'Start Location',
        end_location: sortedStops[sortedStops.length - 1]?.address || 'End Location',
        distance_km: routeData.total_distance_km || 0,
        estimated_duration: routeData.total_duration_minutes || routeData.total_estimated_time_min || 0,
        waypoints: sortedStops.map(stop => stop.address),
        segments: sortedStops.slice(1).map((stop, segIndex) => ({
          segment_number: segIndex + 1,
          from: sortedStops[segIndex]?.address || 'Start',
          to: stop.address,
          distance_km: stop.estimated_distance_km || 0,
          duration_min: stop.estimated_time_min || 0
        })),
        geometry: sortedStops.map(s => [s.longitude, s.latitude]),
        savings_km: 0,
        savings_percent: 0
      };

      setSelectedMarker({
        position: coord,
        info: {
          type: stopNumber === 1 ? 'start' : 
                stopNumber === sortedStops.length ? 'end' : 'stop',
          route: optimizedRoute,
          index: index,
          color: getStopColor(stopNumber, sortedStops.length),
          stopNumber: stopNumber,
          address: stop.address
        }
      });
    });

    stopMarkersRef.current.push(marker);
  });

  // Fit map to show the entire route (both stops and road path)
  const bounds = new window.google.maps.LatLngBounds();
  
  // Add all path points to bounds
  path.forEach(coord => {
    bounds.extend(coord);
  });
  
  // Also add all stop coordinates to ensure they're visible
  sortedStops.forEach(stop => {
    const coord = safeCoordinate(stop.latitude, stop.longitude);
    if (coord) bounds.extend(coord);
  });
  
  // Add padding to the bounds
  if (bounds.getNorthEast().equals(bounds.getSouthWest())) {
    const point = bounds.getNorthEast();
    bounds.extend(new window.google.maps.LatLng(point.lat() + 0.01, point.lng() + 0.01));
    bounds.extend(new window.google.maps.LatLng(point.lat() - 0.01, point.lng() - 0.01));
  }
  
  map.fitBounds(bounds);

  console.log('✅ Route rendered:', {
    stops: sortedStops.length,
    roadPoints: path.length,
    hasRoadGeometry: hasRoadGeometry, // This will now work
    simulationComplete: routeData.simulation_complete
  });
};

// Helper function to get color based on stop position
const getStopColor = (stopNumber: number, totalStops: number): string => {
  if (stopNumber === 1) return '#10B981'; // Green for start
  if (stopNumber === totalStops) return '#EF4444'; // Red for end
  return '#4285F4'; // Blue for intermediate stops
};

  const clearSelectedRoute = () => {
    if (routePolylineRef.current) {
      routePolylineRef.current.setMap(null);
      routePolylineRef.current = null;
    }

    stopMarkersRef.current.forEach(marker => {
      marker.setMap(null);
    });
    stopMarkersRef.current = [];
  };

  const onLoad = useCallback((map: google.maps.Map) => {
    setMap(map);
  }, []);

  const onUnmount = useCallback(() => {
    setMap(null);
    clearSelectedRoute();
  }, []);

  if (loadError) {
    return (
      <div className="w-full h-[500px] bg-muted rounded-lg flex items-center justify-center">
        <Card className="w-96">
          <CardContent className="pt-6">
            <div className="text-center">
              <div className="mx-auto w-12 h-12 bg-destructive/10 rounded-full flex items-center justify-center mb-4">
                <MapPin className="h-6 w-6 text-destructive" />
              </div>
              <h3 className="font-semibold text-destructive">Error loading Google Maps</h3>
              <p className="text-sm text-muted-foreground mt-2">
                Please check your API key and internet connection
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!isLoaded || loading) {
    return (
      <div className="w-full h-[500px] bg-muted rounded-lg flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary mx-auto mb-4" />
          <p className="text-muted-foreground">Loading routes...</p>
        </div>
      </div>
    );
  }

  if (!GOOGLE_MAPS_API_KEY) {
    return (
      <div className="w-full h-[500px] bg-muted rounded-lg flex items-center justify-center">
        <Card className="w-96">
          <CardContent className="pt-6">
            <div className="text-center">
              <div className="mx-auto w-12 h-12 bg-yellow-100 rounded-full flex items-center justify-center mb-4">
                <Route className="h-6 w-6 text-yellow-600" />
              </div>
              <h3 className="font-semibold">Google Maps API Key Required</h3>
              <p className="text-sm text-muted-foreground mt-2">
                Add VITE_GOOGLE_MAPS_API_KEY to your .env file
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-3"> {/* Reduced spacing */}
      {/* Compact Route Selection */}
      <Card className="p-3"> {/* Reduced padding */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Navigation className="h-4 w-4" /> {/* Smaller icon */}
            <span className="font-semibold text-sm">Routes</span> {/* Smaller text */}
          </div>
          <div className="flex flex-wrap gap-1"> {/* Tighter gap */}
            <Button
              variant={!selectedRoute ? "default" : "outline"}
              size="sm" // Smaller button
              onClick={() => setSelectedRoute(null)}
              className="text-xs h-7" // Smaller height and text
            >
              All Routes
            </Button>
            {routes.slice(0, 5).map((route) => ( // Show only first 5 routes
              <Button
                key={route.route_id}
                variant={selectedRoute === route.route_id ? "default" : "outline"}
                size="sm"
                onClick={() => setSelectedRoute(route.route_id)}
                className="text-xs h-7 max-w-32 truncate" // Fixed width and truncate
              >
                {route.route_name || route.route_id}
              </Button>
            ))}
            {routes.length > 5 && (
              <Badge variant="secondary" className="text-xs h-7">
                +{routes.length - 5}
              </Badge>
            )}
          </div>
        </div>
      </Card>

      {/* Simulation Warning - More compact */}
      {routeDetails && !routeDetails.simulation_complete && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-2 text-sm">
          <div className="flex items-center">
            <AlertTriangle className="h-4 w-4 text-yellow-600 mr-2" />
            <p className="text-yellow-800 text-xs">
              Route simulation in progress - some features limited
            </p>
          </div>
        </div>
      )}

      {/* Route Details Panel - Collapsible and more compact */}
      {routeDetails && showRoutePanel && (
        <Card className={`border-l-4 p-3 ${ // Reduced padding
          routeDetails.simulation_complete 
            ? 'border-l-green-500' 
            : 'border-l-yellow-500'
        }`}>
          <div className="flex justify-between items-start gap-3">
            <div className="flex-1 min-w-0">
              {/* Header with basic info */}
              <div className="flex items-center gap-2 mb-2">
                <h3 className="font-bold text-sm truncate">
                  {routeDetails.route_name || routeDetails.route_id}
                </h3>
                <Badge 
                  variant={routeDetails.simulation_complete ? "default" : "secondary"}
                  className={`text-xs ${
                    routeDetails.simulation_complete 
                      ? 'bg-green-100 text-green-800' 
                      : 'bg-yellow-100 text-yellow-800'
                  }`}
                >
                  {routeDetails.simulation_complete ? '✅' : '⏳'}
                </Badge>
              </div>
              
              {/* Compact stats */}
              <div className="grid grid-cols-4 gap-2 mb-2">
                <div className="text-center">
                  <Route className="h-3 w-3 text-muted-foreground mx-auto mb-1" />
                  <p className="text-xs text-muted-foreground">Distance</p>
                  <p className="font-medium text-sm">
                    {routeDetails.total_distance_km 
                      ? `${formatNumber(routeDetails.total_distance_km, 1)}km` 
                      : '...'}
                  </p>
                </div>
                <div className="text-center">
                  <Clock className="h-3 w-3 text-muted-foreground mx-auto mb-1" />
                  <p className="text-xs text-muted-foreground">Time</p>
                  <p className="font-medium text-sm">
                    {routeDetails.total_duration_minutes 
                      ? `${Math.round(routeDetails.total_duration_minutes)}m` 
                      : routeDetails.total_estimated_time_min 
                      ? `${Math.round(routeDetails.total_estimated_time_min)}m`
                      : '...'}
                  </p>
                </div>
                <div className="text-center">
                  <MapPin className="h-3 w-3 text-muted-foreground mx-auto mb-1" />
                  <p className="text-xs text-muted-foreground">Stops</p>
                  <p className="font-medium text-sm">{routeDetails.optimized_stops.length}</p>
                </div>
                <div className="text-center">
                  <p className="text-xs text-muted-foreground">Vehicle</p>
                  <p className="font-medium text-sm truncate" title={routeDetails.vehicle_id}>
                    {routeDetails.vehicle_id}
                  </p>
                </div>
              </div>

              {/* Collapsible stops list */}
              <details className="text-sm">
                <summary className="cursor-pointer font-medium hover:text-primary">
                  Delivery Sequence ({routeDetails.optimized_stops.length} stops)
                </summary>
                <div className="mt-2 space-y-1 max-h-32 overflow-y-auto pr-1">
                  {routeDetails.optimized_stops
                    .sort((a, b) => a.stop_number - b.stop_number)
                    .map((stop) => (
                      <div key={stop.stop_number} className="flex items-center gap-2 p-1 rounded text-xs hover:bg-muted/50">
                        <div className="w-5 h-5 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-xs font-medium flex-shrink-0">
                          {stop.stop_number}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium truncate">{stop.address}</p>
                          <p className="text-muted-foreground truncate">{stop.city}</p>
                        </div>
                        {stop.estimated_time_min > 0 && (
                          <div className="text-muted-foreground flex-shrink-0 text-xs">
                            {stop.estimated_time_min}m
                          </div>
                        )}
                      </div>
                    ))}
                </div>
              </details>
            </div>
            
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowRoutePanel(false)}
              className="h-6 w-6 p-0"
            >
              <X className="h-3 w-3" />
            </Button>
          </div>
        </Card>
      )}

      {/* Show route panel button when hidden */}
      {routeDetails && !showRoutePanel && (
        <Button
          variant="outline"
          size="sm"
          onClick={() => setShowRoutePanel(true)}
          className="w-full text-xs"
        >
          Show Route Details
        </Button>
      )}

      {/* Map Container - Reduced height */}
      <Card>
        <CardContent className="p-0">
          <div className="w-full h-[500px] rounded-lg overflow-hidden">
            <GoogleMap
              mapContainerStyle={mapContainerStyle}
              center={defaultCenter}
              zoom={12}
              onLoad={onLoad}
              onUnmount={onUnmount}
              options={mapOptions}
            >
              {/* Show all routes when no specific route is selected */}
              {!selectedRoute && routes.map((route, index) => {
                const color = ROUTE_COLORS[index % ROUTE_COLORS.length];
                
                const path = route.geometry
                  ?.map(point => safeCoordinate(point[1], point[0]))
                  .filter((coord): coord is { lat: number; lng: number } => coord !== null) || [];

                if (path.length === 0) return null;

                return (
                  <Polyline
                    key={`route-${route.route_id}`}
                    path={path}
                    options={{
                      strokeColor: color,
                      strokeWeight: 3, // Thinner lines
                      strokeOpacity: 0.8,
                    }}
                  />
                );
              })}

              {/* Start and End Markers for all routes */}
              {!selectedRoute && routes.map((route, index) => {
                if (!route.geometry || route.geometry.length === 0) return null;

                const startCoord = safeCoordinate(route.geometry[0][1], route.geometry[0][0]);
                const endCoord = safeCoordinate(
                  route.geometry[route.geometry.length - 1][1], 
                  route.geometry[route.geometry.length - 1][0]
                );
                
                if (!startCoord || !endCoord) return null;

                const color = ROUTE_COLORS[index % ROUTE_COLORS.length];

                return (
                  <div key={`markers-${route.route_id}`}>
                    <Marker
                      key={`start-${route.route_id}`}
                      position={startCoord}
                      title={`Start: ${route.start_location}`}
                      onClick={() => setSelectedMarker({
                        position: startCoord,
                        info: {
                          type: 'start',
                          route,
                          index,
                          color
                        }
                      })}
                      icon={{
                        path: window.google.maps.SymbolPath.CIRCLE,
                        scale: 6, // Smaller markers
                        fillColor: color,
                        fillOpacity: 1,
                        strokeColor: '#ffffff',
                        strokeWeight: 2,
                      }}
                    />
                    <Marker
                      key={`end-${route.route_id}`}
                      position={endCoord}
                      title={`End: ${route.end_location}`}
                      onClick={() => setSelectedMarker({
                        position: endCoord,
                        info: {
                          type: 'end',
                          route,
                          index,
                          color
                        }
                      })}
                      icon={{
                        path: window.google.maps.SymbolPath.FORWARD_CLOSED_ARROW,
                        scale: 4, // Smaller markers
                        fillColor: color,
                        fillOpacity: 1,
                        strokeColor: '#ffffff',
                        strokeWeight: 2,
                      }}
                    />
                  </div>
                );
              })}

              {/* Info Window */}
              {selectedMarker && (
                <InfoWindow
                  position={selectedMarker.position}
                  onCloseClick={() => setSelectedMarker(null)}
                >
                  <div className="p-2 max-w-xs text-sm">
                    <p className="font-semibold">
                      {selectedMarker.info.type === 'start' ? '🟢 Start' : 
                       selectedMarker.info.type === 'end' ? '🏁 End' : 
                       `📍 Stop ${selectedMarker.info.stopNumber}`}
                    </p>
                    {selectedMarker.info.type === 'stop' && (
                      <p className="mt-1">{selectedMarker.info.address}</p>
                    )}
                    <p className="mt-1"><strong>Route:</strong> {selectedMarker.info.route.route_name}</p>
                    <p><strong>Vehicle:</strong> {selectedMarker.info.route.vehicle_id}</p>
                    <p><strong>Distance:</strong> {formatNumber(selectedMarker.info.route.distance_km, 1)} km</p>
                  </div>
                </InfoWindow>
              )}
            </GoogleMap>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}