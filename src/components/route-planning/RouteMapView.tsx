// components/route-planning/RouteMapView.tsx
import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Polyline, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { RouteIcon, Loader2, AlertTriangle, Route, Clock, MapPin } from 'lucide-react';

// Fix for default markers
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

interface RouteStop {
  stop_number: number;
  latitude: number;
  longitude: number;
  address: string;
  city: string;
  estimated_service_time: number;
  estimated_distance_km: number;
  estimated_time_min: number;
}

interface RouteDetails {
  route_id: string;
  vehicle_id: string;
  total_distance_km: number | string;
  total_duration_minutes: number | string;
  total_estimated_time_min: number | string;
  total_energy_used_kwh: number | string;
  route_date: string;
  route_name: string;
  total_stops: number;
  simulation_complete: boolean;
  optimized_stops: RouteStop[];
  geometry: [number, number][];
  message: string;
}

interface RouteMapViewProps {
  selectedRoute: string | null;
  onRouteSelect: (routeId: string | null) => void;
}

const MapBoundsFitter: React.FC<{ geometry: [number, number][][] }> = ({ geometry }) => {
  const map = useMap();
  
  useEffect(() => {
    if (geometry.length > 0 && geometry.some(g => g.length > 0)) {
      const allPoints: L.LatLng[] = [];
      
      geometry.forEach((routeGeometry) => {
        routeGeometry.forEach(point => {
          if (point && point.length >= 2) {
            // Convert [lng, lat] to [lat, lng] for Leaflet
            allPoints.push(L.latLng(point[1], point[0]));
          }
        });
      });
      
      if (allPoints.length > 0) {
        console.log('Fitting bounds with points:', allPoints.length);
        map.fitBounds(L.latLngBounds(allPoints), { padding: [20, 20] });
      }
    }
  }, [geometry, map]);
  
  return null;
};

const SingleRouteBoundsFitter: React.FC<{ geometry: [number, number][] }> = ({ geometry }) => {
  const map = useMap();
  
  useEffect(() => {
    if (geometry && geometry.length > 0) {
      const points: L.LatLng[] = geometry
        .filter(point => point && point.length >= 2)
        .map(point => L.latLng(point[1], point[0])); // [lng, lat] -> [lat, lng]
      
      if (points.length > 0) {
        console.log('Fitting single route bounds with points:', points.length);
        map.fitBounds(L.latLngBounds(points), { padding: [20, 20] });
      }
    }
  }, [geometry, map]);
  
  return null;
};

const StartMarker: React.FC<{ position: [number, number]; color: string; routeId: string; stop: RouteStop }> = ({ 
  position, color, routeId, stop 
}) => (
  <Marker
    position={position}
    icon={L.divIcon({
      html: `<div style="background-color: ${color}; color: white; border: 2px solid white; border-radius: 50%; width: 24px; height: 24px; display: flex; align-items: center; justify-content: center; font-weight: bold; font-size: 12px;">S</div>`,
      iconSize: [24, 24],
      iconAnchor: [12, 12]
    })}
  >
    <Popup>
      <div className="text-sm">
        <strong>Start: {stop.address}</strong><br />
        Stop #1 - {stop.city}<br />
        Route: {routeId}
      </div>
    </Popup>
  </Marker>
);

const EndMarker: React.FC<{ position: [number, number]; color: string; routeId: string; stop: RouteStop }> = ({ 
  position, color, routeId, stop 
}) => (
  <Marker
    position={position}
    icon={L.divIcon({
      html: `<div style="background-color: ${color}; color: white; border: 2px solid white; border-radius: 50%; width: 24px; height: 24px; display: flex; align-items: center; justify-content: center; font-weight: bold; font-size: 12px;">E</div>`,
      iconSize: [24, 24],
      iconAnchor: [12, 12]
    })}
  >
    <Popup>
      <div className="text-sm">
        <strong>End: {stop.address}</strong><br />
        Stop #{stop.stop_number} - {stop.city}<br />
        Route: {routeId}
      </div>
    </Popup>
  </Marker>
);

const StopMarker: React.FC<{ position: [number, number]; color: string; stop: RouteStop }> = ({ 
  position, color, stop 
}) => (
  <Marker
    position={position}
    icon={L.divIcon({
      html: `<div style="background-color: white; color: ${color}; border: 2px solid ${color}; border-radius: 50%; width: 20px; height: 20px; display: flex; align-items: center; justify-content: center; font-weight: bold; font-size: 10px;">${stop.stop_number}</div>`,
      iconSize: [20, 20],
      iconAnchor: [10, 10]
    })}
  >
    <Popup>
      <div className="text-sm">
        <strong>Stop #{stop.stop_number}</strong><br />
        {stop.address}<br />
        {stop.city}
      </div>
    </Popup>
  </Marker>
);

// FIXED: Better formatNumber function that handles strings and numbers
const formatNumber = (num: number | string | undefined, decimals: number = 1): string => {
  if (num === undefined || num === null) return '0.0';
  
  // Convert string to number if needed
  const numberValue = typeof num === 'string' ? parseFloat(num) : num;
  
  if (isNaN(numberValue)) return '0.0';
  
  return numberValue.toFixed(decimals);
};

// FIXED: Better number conversion for time values
const formatTime = (time: number | string | undefined): string => {
  if (time === undefined || time === null) return '...';
  
  // Convert string to number if needed
  const timeValue = typeof time === 'string' ? parseFloat(time) : time;
  
  if (isNaN(timeValue)) return '...';
  
  return `${Math.round(timeValue)}m`;
};

// FIXED: Proper geometry conversion
const convertToLatLngs = (geometry: [number, number][]): [number, number][] => {
  if (!geometry || !Array.isArray(geometry)) {
    console.log('No geometry data provided');
    return [];
  }
  
  const validGeometry = geometry
    .filter(point => {
      if (!point || point.length < 2) {
        return false;
      }
      
      const [lng, lat] = point;
      
      // Validate coordinates are within reasonable bounds for Philippines
      if (lng < 116 || lng > 127 || lat < 4 || lat > 21) {
        return false;
      }
      
      if (isNaN(lng) || isNaN(lat)) {
        return false;
      }
      
      return true;
    })
    .map(point => {
      // Convert from [lng, lat] to [lat, lng] for Leaflet
      return [point[1], point[0]] as [number, number];
    });
  
  return validGeometry;
};

export const RouteMapView: React.FC<RouteMapViewProps> = ({
  selectedRoute,
  onRouteSelect
}) => {
  const [routesData, setRoutesData] = useState<any[]>([]);
  const [routeDetails, setRouteDetails] = useState<RouteDetails | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [showRoutePanel, setShowRoutePanel] = useState<boolean>(true);

  const routeColors = ['#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7'];

  useEffect(() => {
    const fetchRoutes = async () => {
      try {
        setLoading(true);
        const response = await fetch('http://localhost:3001/api/routes');
        if (!response.ok) throw new Error('Failed to fetch routes');
        const data = await response.json();
        setRoutesData(Array.isArray(data) ? data : []);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load routes');
      } finally {
        setLoading(false);
      }
    };

    fetchRoutes();
  }, []);

  useEffect(() => {
    const fetchRouteDetails = async (routeId: string) => {
      try {
        const response = await fetch(`http://localhost:3001/api/routes/${routeId}/details`);
        if (!response.ok) throw new Error('Failed to fetch route details');
        const data = await response.json();
        setRouteDetails(data);
      } catch (err) {
        console.error(`Error fetching route ${routeId} details:`, err);
        setRouteDetails({
          route_id: routeId,
          vehicle_id: '',
          total_distance_km: 0,
          total_duration_minutes: 0,
          total_estimated_time_min: 0,
          total_energy_used_kwh: 0,
          route_date: '',
          route_name: '',
          total_stops: 0,
          simulation_complete: false,
          optimized_stops: [],
          geometry: [],
          message: 'Failed to load route details'
        } as RouteDetails);
      }
    };

    if (selectedRoute) {
      fetchRouteDetails(selectedRoute);
      setShowRoutePanel(true);
    } else {
      setRouteDetails(null);
    }
  }, [selectedRoute]);

  const getRouteColor = (routeId: string) => {
    const index = routesData.findIndex(route => route.route_id === routeId);
    return routeColors[index % routeColors.length];
  };

  const routesToDisplay = selectedRoute 
    ? routesData.filter(route => route.route_id === selectedRoute)
    : routesData;

  const allRouteGeometry = routesToDisplay.map(route => {
    return route.geometry || [];
  });

  if (loading && routesData.length === 0) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-8 w-8 animate-spin text-primary mr-2" />
            <p className="text-lg">Loading routes...</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="text-center text-destructive py-8">
            <p className="text-lg mb-2">Error loading routes</p>
            <p className="text-sm">{error}</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (routesData.length === 0) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="text-center text-muted-foreground py-8">
            <RouteIcon className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p className="text-lg">No routes available</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold">
            {selectedRoute ? `Route ${selectedRoute}` : 'All Routes'}
          </h3>
          <p className="text-sm text-muted-foreground">
            {selectedRoute ? 'Single route' : `${routesToDisplay.length} routes`}
          </p>
        </div>
        
        <div className="flex gap-2">
          {selectedRoute && (
            <>
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => setShowRoutePanel(!showRoutePanel)}
              >
                {showRoutePanel ? 'Hide Details' : 'Show Details'}
              </Button>
              <Button variant="outline" size="sm" onClick={() => onRouteSelect(null)}>
                Show All Routes
              </Button>
            </>
          )}
        </div>
      </div>

      <Card>
        <CardContent className="p-0">
          <div style={{ height: '500px', width: '100%' }} className="relative z-0">
            <MapContainer
              center={[14.5995, 120.9842]}
              zoom={10}
              style={{ height: '100%', width: '100%' }}
              scrollWheelZoom={true}
              className="z-0"
            >
              <TileLayer
                attribution='&copy; OpenStreetMap contributors'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              
              {selectedRoute ? (
                <SingleRouteBoundsFitter geometry={routeDetails?.geometry || []} />
              ) : (
                <MapBoundsFitter geometry={allRouteGeometry} />
              )}
              
              {routesToDisplay.map((route) => {
                const routeColor = getRouteColor(route.route_id);
                const details = selectedRoute ? routeDetails : null;
                const geometry = details?.geometry || [];
                const optimizedStops = details?.optimized_stops || [];
                const latLngs = convertToLatLngs(geometry);

                return (
                  <React.Fragment key={route.route_id}>
                    {/* Render Polyline if we have valid geometry */}
                    {latLngs.length > 1 && (
                      <Polyline
                        positions={latLngs}
                        color={routeColor}
                        weight={6}
                        opacity={0.7}
                      />
                    )}
                    
                    {/* Render markers for stops */}
                    {optimizedStops.length > 0 && (
                      <>
                        {optimizedStops[0] && (
                          <StartMarker
                            position={[optimizedStops[0].latitude, optimizedStops[0].longitude]}
                            color={routeColor}
                            routeId={route.route_id}
                            stop={optimizedStops[0]}
                          />
                        )}
                        
                        {optimizedStops.length > 1 && (
                          <EndMarker
                            position={[
                              optimizedStops[optimizedStops.length - 1].latitude,
                              optimizedStops[optimizedStops.length - 1].longitude
                            ]}
                            color={routeColor}
                            routeId={route.route_id}
                            stop={optimizedStops[optimizedStops.length - 1]}
                          />
                        )}
                        
                        {optimizedStops.slice(1, -1).map((stop) => (
                          <StopMarker
                            key={stop.stop_number}
                            position={[stop.latitude, stop.longitude]}
                            color={routeColor}
                            stop={stop}
                          />
                        ))}
                      </>
                    )}
                  </React.Fragment>
                );
              })}
            </MapContainer>
          </div>
        </CardContent>
      </Card>

      {/* Simulation Warning */}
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

      {/* Route Details Panel */}
      {routeDetails && showRoutePanel && selectedRoute && (
        <Card className={`border-l-4 p-3 ${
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
                    {formatTime(routeDetails.total_duration_minutes || routeDetails.total_estimated_time_min)}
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
                            {formatTime(stop.estimated_time_min)}
                          </div>
                        )}
                      </div>
                    ))}
                </div>
              </details>
            </div>
          </div>
        </Card>
      )}

      {!selectedRoute && (
        <Card>
          <CardContent className="p-4">
            <h4 className="font-medium text-sm mb-3">Quick Route Selection</h4>
            <div className="flex flex-wrap gap-2">
              {routesData.map((route) => (
                <Badge
                  key={route.route_id}
                  variant="outline"
                  className="cursor-pointer hover:bg-primary/10"
                  style={{ borderLeft: `4px solid ${getRouteColor(route.route_id)}` }}
                  onClick={() => onRouteSelect(route.route_id)}
                >
                  {route.route_id} ({route.total_stops || 0} stops)
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};