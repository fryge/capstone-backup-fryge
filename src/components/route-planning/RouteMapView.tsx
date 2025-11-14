// components/route-planning/RouteMapView.tsx
import React, { useEffect, useState, useRef } from 'react';
import { MapContainer, TileLayer, Polyline, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { RouteIcon, Loader2, AlertTriangle, Route, Clock, MapPin, Truck } from 'lucide-react';

// Fix for default markers
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

// Custom truck icon for animation
const createTruckIcon = (color: string = '#FF6B6B') => {
  return L.divIcon({
    html: `
      <div style="
        background-color: ${color};
        color: white;
        border: 2px solid white;
        border-radius: 4px;
        width: 28px;
        height: 16px;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 10px;
        box-shadow: 0 2px 4px rgba(0,0,0,0.3);
        transform: rotate(0deg);
        transition: transform 0.3s ease;
      ">
        <svg width="14" height="10" viewBox="0 0 24 24" fill="white">
          <path d="M18 18.5C18.83 18.5 19.5 17.83 19.5 17S18.83 15.5 18 15.5 16.5 16.17 16.5 17 17.17 18.5 18 18.5M19.5 9.5L21 16H3L4.5 9.5H19.5M20 8H4L2 16V8H1V6H2C2 4.9 2.9 4 4 4H15C16.1 4 17 4.9 17 6H20C20.55 6 21 6.45 21 7S20.55 8 20 8M6 18.5C6.83 18.5 7.5 17.83 7.5 17S6.83 15.5 6 15.5 4.5 16.17 4.5 17 5.17 18.5 6 18.5Z"/>
        </svg>
      </div>
    `,
    iconSize: [28, 16],
    iconAnchor: [14, 8],
    className: 'truck-marker'
  });
};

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

// Truck Animation Component - FIXED VERSION
const TruckAnimation: React.FC<{ 
  geometry: [number, number][]; 
  color: string;
  routeId: string;
  isPlaying: boolean;
  onComplete: () => void;
}> = ({ geometry, color, routeId, isPlaying, onComplete }) => {
  const map = useMap();
  const [progress, setProgress] = useState<number>(0);
  const animationRef = useRef<number>();
  const truckMarkerRef = useRef<L.Marker>();
  const startTimeRef = useRef<number>();

  // Convert geometry to LatLng array - FIXED: Better validation
  const latLngs = React.useMemo(() => {
    if (!geometry || !Array.isArray(geometry)) {
      console.log('No valid geometry for animation');
      return [];
    }
    
    const validPoints = geometry
      .filter(point => {
        if (!point || point.length < 2) return false;
        const [lng, lat] = point;
        // Check if coordinates are valid numbers
        if (typeof lng !== 'number' || typeof lat !== 'number') return false;
        if (isNaN(lng) || isNaN(lat)) return false;
        return true;
      })
      .map(point => {
        // Convert [lng, lat] to [lat, lng] for Leaflet
        return L.latLng(point[1], point[0]);
      });

    console.log(`Animation geometry: ${validPoints.length} valid points out of ${geometry.length}`);
    
    // Ensure we have at least 2 points for animation
    if (validPoints.length < 2) {
      console.warn('Not enough valid points for animation');
      return [];
    }
    
    return validPoints;
  }, [geometry]);

  useEffect(() => {
    console.log(`TruckAnimation: isPlaying=${isPlaying}, validPoints=${latLngs.length}`);
    
    if (!isPlaying || latLngs.length < 2) {
      // Clean up if not playing
      if (truckMarkerRef.current) {
        truckMarkerRef.current.remove();
        truckMarkerRef.current = undefined;
      }
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
        animationRef.current = undefined;
      }
      return;
    }

    // Create truck marker if it doesn't exist
    if (!truckMarkerRef.current) {
      console.log('Creating truck marker at position:', latLngs[0]);
      truckMarkerRef.current = L.marker(latLngs[0], {
        icon: createTruckIcon(color),
        zIndexOffset: 1000
      }).addTo(map);

      truckMarkerRef.current.bindPopup(`
        <div class="text-sm">
          <strong>🚚 Vehicle on Route</strong><br/>
          Route: ${routeId}<br/>
          Progress: 0%<br/>
          <small>Following optimized path</small>
        </div>
      `).openPopup();
    }

    startTimeRef.current = performance.now();
    const totalDuration = 15000; // 15 seconds for full animation

    const animate = (currentTime: number) => {
      if (!startTimeRef.current || !isPlaying) return;

      const elapsed = currentTime - startTimeRef.current;
      const progress = Math.min(elapsed / totalDuration, 1);

      // Calculate current segment
      const totalSegments = latLngs.length - 1;
      const segmentProgress = progress * totalSegments;
      const currentIndex = Math.min(Math.floor(segmentProgress), latLngs.length - 2); // FIXED: Ensure we don't go out of bounds
      const segmentFraction = segmentProgress - currentIndex;

      // FIXED: Add bounds checking for all array accesses
      if (currentIndex < latLngs.length - 1 && 
          latLngs[currentIndex] && 
          latLngs[currentIndex + 1]) {
        
        const start = latLngs[currentIndex];
        const end = latLngs[currentIndex + 1];
        
        // FIXED: Validate points before using them
        if (!start || !end) {
          console.error('Invalid points in animation:', { currentIndex, start, end });
          onComplete();
          return;
        }

        // Interpolate between current and next point
        const lat = start.lat + (end.lat - start.lat) * segmentFraction;
        const lng = start.lng + (end.lng - start.lng) * segmentFraction;

        // Update truck position
        if (truckMarkerRef.current) {
          truckMarkerRef.current.setLatLng([lat, lng]);
          
          // Calculate rotation angle based on direction
          const angle = Math.atan2(end.lng - start.lng, end.lat - start.lat) * 180 / Math.PI;
          const iconElement = truckMarkerRef.current.getElement();
          if (iconElement) {
            iconElement.style.transform = `rotate(${angle}deg)`;
          }

          // Update popup with progress
          truckMarkerRef.current.setPopupContent(`
            <div class="text-sm">
              <strong>🚚 Vehicle on Route</strong><br/>
              Route: ${routeId}<br/>
              Progress: ${Math.round(progress * 100)}%<br/>
              <small>Following optimized path</small>
            </div>
          `);
        }

        setProgress(progress * 100);
        
        // Continue animation if not complete
        if (progress < 1) {
          animationRef.current = requestAnimationFrame(animate);
        } else {
          // Animation complete
          console.log('Animation completed successfully');
          if (truckMarkerRef.current) {
            truckMarkerRef.current.setLatLng(latLngs[latLngs.length - 1]);
            truckMarkerRef.current.setPopupContent(`
              <div class="text-sm">
                <strong>🚚 Route Completed</strong><br/>
                Route: ${routeId}<br/>
                Progress: 100%<br/>
                <small>Delivery route finished</small>
              </div>
            `);
          }
          onComplete();
        }
      } else {
        // Animation complete or invalid state
        console.log('Animation ended - invalid state or completed');
        onComplete();
      }
    };

    // Start animation
    animationRef.current = requestAnimationFrame(animate);

    // Cleanup function
    return () => {
      console.log('Cleaning up animation');
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [isPlaying, latLngs, color, routeId, map, onComplete]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (truckMarkerRef.current) {
        truckMarkerRef.current.remove();
      }
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, []);

  return null;
};

// Map component that includes the truck animation
const AnimatedRouteMap: React.FC<{
  routesToDisplay: any[];
  routeDetails: RouteDetails | null;
  selectedRoute: string | null;
  getRouteColor: (routeId: string) => string;
  animationPlaying: boolean;
  onAnimationComplete: () => void;
}> = ({ routesToDisplay, routeDetails, selectedRoute, getRouteColor, animationPlaying, onAnimationComplete }) => {
  return (
    <>
      <TileLayer
        attribution='&copy; OpenStreetMap contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      
      {selectedRoute ? (
        <SingleRouteBoundsFitter geometry={routeDetails?.geometry || []} />
      ) : (
        <MapBoundsFitter geometry={routesToDisplay.map(route => route.geometry || [])} />
      )}
      
      {/* Truck Animation */}
      {selectedRoute && routeDetails && routeDetails.geometry && routeDetails.geometry.length > 1 && (
        <TruckAnimation
          geometry={routeDetails.geometry}
          color={getRouteColor(selectedRoute)}
          routeId={selectedRoute}
          isPlaying={animationPlaying}
          onComplete={onAnimationComplete}
        />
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
    </>
  );
};

const MapBoundsFitter: React.FC<{ geometry: [number, number][][] }> = ({ geometry }) => {
  const map = useMap();
  
  useEffect(() => {
    if (geometry.length > 0 && geometry.some(g => g.length > 0)) {
      const allPoints: L.LatLng[] = [];
      
      geometry.forEach((routeGeometry) => {
        routeGeometry.forEach(point => {
          if (point && point.length >= 2) {
            allPoints.push(L.latLng(point[1], point[0]));
          }
        });
      });
      
      if (allPoints.length > 0) {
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
        .map(point => L.latLng(point[1], point[0]));
      
      if (points.length > 0) {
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

const formatNumber = (num: number | string | undefined, decimals: number = 1): string => {
  if (num === undefined || num === null) return '0.0';
  const numberValue = typeof num === 'string' ? parseFloat(num) : num;
  if (isNaN(numberValue)) return '0.0';
  return numberValue.toFixed(decimals);
};

const formatTime = (time: number | string | undefined): string => {
  if (time === undefined || time === null) return '...';
  const timeValue = typeof time === 'string' ? parseFloat(time) : time;
  if (isNaN(timeValue)) return '...';
  return `${Math.round(timeValue)}m`;
};

const convertToLatLngs = (geometry: [number, number][]): [number, number][] => {
  if (!geometry || !Array.isArray(geometry)) {
    return [];
  }
  
  const validGeometry = geometry
    .filter(point => {
      if (!point || point.length < 2) return false;
      const [lng, lat] = point;
      if (isNaN(lng) || isNaN(lat)) return false;
      return true;
    })
    .map(point => [point[1], point[0]] as [number, number]);
  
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
  const [animationPlaying, setAnimationPlaying] = useState<boolean>(false);
  const [hasAnimationCompleted, setHasAnimationCompleted] = useState<boolean>(false);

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
        setAnimationPlaying(false);
        setHasAnimationCompleted(false);
        
        console.log('Route details loaded:', {
          routeId,
          hasGeometry: !!data.geometry,
          geometryPoints: data.geometry?.length || 0,
          simulationComplete: data.simulation_complete,
          sampleGeometry: data.geometry?.slice(0, 3)
        });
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
      setAnimationPlaying(false);
      setHasAnimationCompleted(false);
    }
  }, [selectedRoute]);

  const getRouteColor = (routeId: string) => {
    const index = routesData.findIndex(route => route.route_id === routeId);
    return routeColors[index % routeColors.length];
  };

  const handleAnimationComplete = () => {
    console.log('Animation completed callback');
    setAnimationPlaying(false);
    setHasAnimationCompleted(true);
  };

  const toggleAnimation = () => {
    if (animationPlaying) {
      console.log('Stopping animation');
      setAnimationPlaying(false);
    } else {
      console.log('Starting animation', {
        selectedRoute,
        hasGeometry: routeDetails?.geometry?.length,
        geometryPoints: routeDetails?.geometry?.length,
        simulationComplete: routeDetails?.simulation_complete
      });
      
      // Only start if we have valid geometry
      if (routeDetails?.geometry && routeDetails.geometry.length > 1) {
        setAnimationPlaying(true);
        setHasAnimationCompleted(false);
      } else {
        console.warn('Cannot start animation: insufficient geometry data');
      }
    }
  };

  const routesToDisplay = selectedRoute 
    ? routesData.filter(route => route.route_id === selectedRoute)
    : routesData;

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
          {selectedRoute && routeDetails?.geometry && routeDetails.geometry.length > 1 && (
            <Button 
              variant={animationPlaying ? "destructive" : "default"}
              size="sm" 
              onClick={toggleAnimation}
              disabled={!routeDetails.simulation_complete}
            >
              <Truck className="h-4 w-4 mr-2" />
              {animationPlaying ? 'Stop Animation' : 'Play Route'}
            </Button>
          )}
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

      {/* Debug Info */}
      {selectedRoute && routeDetails && (
        <div className="bg-gray-100 p-2 rounded text-xs">
          <p>Route: {selectedRoute} | Geometry Points: {routeDetails.geometry?.length || 0} | Simulation: {routeDetails.simulation_complete ? 'Complete' : 'Pending'} | Animation: {animationPlaying ? 'Playing' : 'Stopped'}</p>
          {routeDetails.geometry && (
            <p>First point: {JSON.stringify(routeDetails.geometry[0])} | Last point: {JSON.stringify(routeDetails.geometry[routeDetails.geometry.length - 1])}</p>
          )}
        </div>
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
              <AnimatedRouteMap
                routesToDisplay={routesToDisplay}
                routeDetails={routeDetails}
                selectedRoute={selectedRoute}
                getRouteColor={getRouteColor}
                animationPlaying={animationPlaying}
                onAnimationComplete={handleAnimationComplete}
              />
            </MapContainer>
          </div>
        </CardContent>
      </Card>

      {/* Animation Status */}
      {selectedRoute && routeDetails?.geometry && routeDetails.geometry.length > 1 && (
        <div className="flex items-center justify-between bg-blue-50 border border-blue-200 rounded-lg p-3">
          <div className="flex items-center">
            <Truck className="h-4 w-4 text-blue-600 mr-2" />
            <span className="text-sm text-blue-800">
              {animationPlaying 
                ? '🚚 Vehicle following route...' 
                : hasAnimationCompleted 
                  ? '✅ Route animation completed' 
                  : 'Click "Play Route" to see vehicle animation'}
            </span>
          </div>
          {!routeDetails.simulation_complete && (
            <Badge variant="secondary" className="bg-yellow-100 text-yellow-800 text-xs">
              Simulation Required
            </Badge>
          )}
        </div>
      )}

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