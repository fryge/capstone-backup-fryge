// components/route-planning/RouteMapView.tsx
import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Polyline, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { RouteIcon, Loader2 } from 'lucide-react';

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
  total_distance_km: number;
  total_duration_minutes: number;
  total_estimated_time_min: number;
  total_energy_used_kwh: number;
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

// FIXED: Proper geometry conversion
const convertToLatLngs = (geometry: [number, number][]): [number, number][] => {
  if (!geometry || !Array.isArray(geometry)) {
    console.log('No geometry data provided');
    return [];
  }
  
  console.log('Raw geometry for conversion:', {
    totalPoints: geometry.length,
    sample: geometry.slice(0, 3)
  });
  
  const validGeometry = geometry
    .filter(point => {
      if (!point || point.length < 2) {
        console.log('Invalid point (missing coordinates):', point);
        return false;
      }
      
      const [lng, lat] = point;
      
      // Validate coordinates are within reasonable bounds for Philippines
      if (lng < 116 || lng > 127 || lat < 4 || lat > 21) {
        console.warn('Invalid coordinate outside Philippines bounds:', [lng, lat]);
        return false;
      }
      
      if (isNaN(lng) || isNaN(lat)) {
        console.warn('Invalid coordinate (NaN):', [lng, lat]);
        return false;
      }
      
      return true;
    })
    .map(point => {
      // Convert from [lng, lat] to [lat, lng] for Leaflet
      return [point[1], point[0]] as [number, number];
    });
  
  console.log('Converted geometry for Leaflet:', {
    totalValidPoints: validGeometry.length,
    sample: validGeometry.slice(0, 3)
  });
  
  return validGeometry;
};

// Debug component to show route information
const RouteDebugInfo: React.FC<{ routeId: string; details: RouteDetails }> = ({ routeId, details }) => {
  if (!details) return null;
  
  return (
    <div className="text-xs bg-gray-100 p-2 rounded mt-2">
      <strong>Route {routeId} Debug:</strong><br />
      Geometry Points: {details.geometry?.length || 0}<br />
      Optimized Stops: {details.optimized_stops?.length || 0}<br />
      Simulation Complete: {details.simulation_complete ? 'Yes' : 'No'}<br />
      {details.geometry && details.geometry.length > 0 && (
        <div>
          First 3 geometry points:<br />
          {details.geometry.slice(0, 3).map((point, i) => (
            <div key={i}>[{point[0].toFixed(6)}, {point[1].toFixed(6)}]</div>
          ))}
        </div>
      )}
    </div>
  );
};

export const RouteMapView: React.FC<RouteMapViewProps> = ({
  selectedRoute,
  onRouteSelect
}) => {
  const [routesData, setRoutesData] = useState<any[]>([]);
  const [routeDetails, setRouteDetails] = useState<Record<string, RouteDetails>>({});
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [debugMode, setDebugMode] = useState<boolean>(true); // Set to true to see debug info

  const routeColors = ['#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7'];

  useEffect(() => {
    const fetchRoutes = async () => {
      try {
        setLoading(true);
        const response = await fetch('http://localhost:3001/api/routes');
        if (!response.ok) throw new Error('Failed to fetch routes');
        const data = await response.json();
        setRoutesData(Array.isArray(data) ? data : []);
        
        console.log('Fetched routes:', data);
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
      if (routeDetails[routeId]) return;

      try {
        console.log(`Fetching details for route: ${routeId}`);
        const response = await fetch(`http://localhost:3001/api/routes/${routeId}/details`);
        if (!response.ok) throw new Error('Failed to fetch route details');
        const data = await response.json();
        
        console.log(`Route ${routeId} details loaded:`, {
          geometryPoints: data.geometry?.length,
          optimizedStops: data.optimized_stops?.length,
          simulationComplete: data.simulation_complete,
          sampleGeometry: data.geometry?.slice(0, 3)
        });
        
        setRouteDetails(prev => ({
          ...prev,
          [routeId]: data
        }));
      } catch (err) {
        console.error(`Error fetching route ${routeId} details:`, err);
        setRouteDetails(prev => ({
          ...prev,
          [routeId]: {
            route_id: routeId,
            optimized_stops: [],
            geometry: [],
            simulation_complete: false,
            message: 'Failed to load route details'
          } as RouteDetails
        }));
      }
    };

    if (selectedRoute) {
      fetchRouteDetails(selectedRoute);
    }
  }, [selectedRoute, routeDetails]);

  const getRouteColor = (routeId: string) => {
    const index = routesData.findIndex(route => route.route_id === routeId);
    return routeColors[index % routeColors.length];
  };

  const routesToDisplay = selectedRoute 
    ? routesData.filter(route => route.route_id === selectedRoute)
    : routesData;

  const allRouteGeometry = routesToDisplay.map(route => {
    const details = routeDetails[route.route_id];
    return details?.geometry || [];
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
          <Button 
            variant="outline" 
            size="sm" 
            onClick={() => setDebugMode(!debugMode)}
          >
            {debugMode ? 'Hide Debug' : 'Show Debug'}
          </Button>
          {selectedRoute && (
            <Button variant="outline" size="sm" onClick={() => onRouteSelect(null)}>
              Show All Routes
            </Button>
          )}
        </div>
      </div>

      {debugMode && (
        <Card className="bg-yellow-50">
          <CardContent className="p-4">
            <h4 className="font-bold text-sm mb-2">Debug Information:</h4>
            <div className="text-xs space-y-1">
              <div>Total Routes: {routesData.length}</div>
              <div>Selected Route: {selectedRoute || 'None'}</div>
              <div>Routes with Details: {Object.keys(routeDetails).length}</div>
              {selectedRoute && routeDetails[selectedRoute] && (
                <RouteDebugInfo routeId={selectedRoute} details={routeDetails[selectedRoute]} />
              )}
            </div>
          </CardContent>
        </Card>
      )}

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
                <SingleRouteBoundsFitter geometry={routeDetails[selectedRoute]?.geometry || []} />
              ) : (
                <MapBoundsFitter geometry={allRouteGeometry} />
              )}
              
              {routesToDisplay.map((route) => {
                const routeColor = getRouteColor(route.route_id);
                const details = routeDetails[route.route_id];
                const geometry = details?.geometry || [];
                const optimizedStops = details?.optimized_stops || [];
                const latLngs = convertToLatLngs(geometry);

                console.log(`Rendering route ${route.route_id}:`, {
                  rawGeometryPoints: geometry.length,
                  convertedPoints: latLngs.length,
                  stops: optimizedStops.length,
                  hasValidGeometry: latLngs.length > 1
                });

                return (
                  <React.Fragment key={route.route_id}>
                    {/* Render Polyline if we have valid geometry */}
                    {latLngs.length > 1 && (
                      <>
                        <Polyline
                          positions={latLngs}
                          color={routeColor}
                          weight={6}
                          opacity={0.7}
                        />
                        {debugMode && (
                          <Popup position={[latLngs[0][0], latLngs[0][1]]}>
                            <div className="text-sm">
                              <strong>Route {route.route_id}</strong><br />
                              Points: {latLngs.length}<br />
                              Distance: {details?.total_distance_km} km<br />
                              Duration: {details?.total_duration_minutes} min
                            </div>
                          </Popup>
                        )}
                      </>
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

                    {/* Show warning if no geometry */}
                    {geometry.length === 0 && debugMode && (
                      <Marker position={[14.5995, 120.9842]}>
                        <Popup>
                          <div className="text-sm text-red-600">
                            <strong>Route {route.route_id}</strong><br />
                            No geometry data available<br />
                            Showing straight lines between stops
                          </div>
                        </Popup>
                      </Marker>
                    )}
                  </React.Fragment>
                );
              })}
            </MapContainer>
          </div>
        </CardContent>
      </Card>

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