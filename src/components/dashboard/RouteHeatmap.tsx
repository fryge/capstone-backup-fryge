import { useEffect, useState } from 'react';
import { MapContainer, TileLayer, CircleMarker, Popup, Polyline, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';

interface HeatmapPoint {
  lat: number;
  lon: number;
  intensity: number;
  segment_type?: string;
  avg_distance?: number;
  avg_elevation?: number;
  sample_routes?: string[];
  origin?: string;
  destination?: string;
}

interface Route {
  route_id: string;
  origin: string;
  destination: string;
  distance: number;
  energy: number;
  emissions: number;
  path: [number, number][];  // NEW: Added path field
}

const RouteHeatmap = () => {
  const [heatmapData, setHeatmapData] = useState<HeatmapPoint[]>([]);
  const [topRoutes, setTopRoutes] = useState<Route[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>('');
  const position: [number, number] = [14.5995, 120.9842]; // Metro Manila coordinates

  useEffect(() => {
    const fetchHeatmapData = async () => {
      try {
        console.log('Fetching heatmap data...');
        const response = await fetch('/analytics/route_analysis_analytics.json');
        
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        console.log('Analytics data loaded:', data);
        
        // Get heatmap data
        const heatmap = data.heatmap_data || [];
        console.log('Heatmap points:', heatmap.length);
        setHeatmapData(heatmap);
        
        // Get top routes from route_rankings
        const allRoutes = [
          ...(data.route_rankings?.eco_friendly || []),
          ...(data.route_rankings?.balanced || []),
          ...(data.route_rankings?.time_critical || [])
        ];
        
        // Sort by energy descending (high energy first) and get top 20
        const sortedRoutes = allRoutes
          .sort((a: Route, b: Route) => b.energy - a.energy)
          .slice(0, 20);
        
        console.log('Top routes:', sortedRoutes.length);
        setTopRoutes(sortedRoutes);
        
        if (heatmap.length === 0 && sortedRoutes.length === 0) {
          setError('No route data available to display');
        }
      } catch (error) {
        console.error('Error loading heatmap data:', error);
        setError(`Failed to load data: ${error instanceof Error ? error.message : 'Unknown error'}`);
      } finally {
        setLoading(false);
      }
    };
    
    fetchHeatmapData();
  }, []);

  const getColorForEnergy = (energy: number, maxEnergy: number): string => {
    const normalized = energy / maxEnergy;
    
    if (normalized > 0.6) return '#ef4444'; // High energy - red
    if (normalized > 0.3) return '#f59e0b'; // Medium energy - orange
    return '#22c55e'; // Low energy - green
  };

  const getColorForIntensity = (intensity: number): string => {
    const normalized = Math.min(intensity / 10, 1);
    
    if (normalized > 0.7) return '#ef4444';
    if (normalized > 0.4) return '#f59e0b';
    return '#22c55e';
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full w-full bg-muted/20 rounded-lg" style={{ minHeight: '400px' }}>
        <div className="text-sm text-muted-foreground">Loading map data...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-full w-full bg-muted/20 rounded-lg" style={{ minHeight: '400px' }}>
        <div className="text-sm text-destructive">{error}</div>
      </div>
    );
  }

  const maxEnergy = Math.max(...topRoutes.map(r => r.energy), 1);

  return (
    <MapContainer 
      center={position} 
      zoom={12} 
      style={{ height: '100%', width: '100%', minHeight: '400px' }}
      className="rounded-lg z-0"
    >
      <TileLayer
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
      />
      
      {/* Auto-fit bounds to routes */}
      <AutoFitBounds topRoutes={topRoutes} />
      
      {/* Render routes as polylines using the actual path coordinates */}
      {topRoutes.map((route, index) => {
        if (!route.path || route.path.length < 2) {
          console.warn(`Route ${route.route_id} has no valid path`);
          return null;
        }
        const color = getColorForEnergy(route.energy, maxEnergy);
        const normalized = route.energy / maxEnergy;
        const weight = normalized > 0.6 ? 6 : normalized > 0.3 ? 5 : 4;
        
        return (
          <Polyline
            key={`route-${route.route_id}-${index}`}
            positions={route.path}  // Use the path: [[lat, lon], ...]
            color={color}
            weight={weight}
            opacity={0.8}
            className="route-line"
          >
            <Popup>
              <div className="text-sm space-y-1">
                <strong className="text-base">{route.route_id}</strong>
                <div><strong>Origin:</strong> {route.origin}</div>
                <div><strong>Destination:</strong> {route.destination}</div>
                <div><strong>Distance:</strong> {route.distance.toFixed(1)} km</div>
                <div className="flex items-center gap-2">
                  <strong>Energy:</strong> 
                  <span className={normalized > 0.6 ? 'text-red-600 font-bold' : normalized > 0.3 ? 'text-orange-600 font-bold' : 'text-green-600'}>
                    {route.energy.toFixed(1)} kWh
                  </span>
                </div>
                <div><strong>Emissions:</strong> {route.emissions.toFixed(1)} kg CO₂</div>
                <div className="text-xs mt-2 pt-2 border-t">
                  <span className={`inline-block px-2 py-1 rounded ${
                    normalized > 0.6 ? 'bg-red-100 text-red-800' : 
                    normalized > 0.3 ? 'bg-orange-100 text-orange-800' : 
                    'bg-green-100 text-green-800'
                  }`}>
                    {normalized > 0.6 ? 'High Energy' : normalized > 0.3 ? 'Medium Energy' : 'Low Energy'}
                  </span>
                </div>
              </div>
            </Popup>
          </Polyline>
        );
      })}
      
      {/* Render heatmap points as road segments with high energy consumption */}
      {heatmapData.length > 0 && heatmapData
        .filter(point => point.intensity > 0)
        .map((point, index) => (
          <CircleMarker
            key={`marker-${index}`}
            center={[point.lat, point.lon]}
            radius={point.intensity > 8 ? 6 : 4}
            fillColor={getColorForIntensity(point.intensity)}
            color="white"
            weight={1}
            fillOpacity={0.8}
          >
            <Popup>
              <div className="text-sm space-y-1">
                <strong>High Energy Road Segment</strong>
                <div>Energy Consumption: {point.intensity.toFixed(1)} kWh</div>
                {point.avg_distance && <div>Average Distance: {point.avg_distance.toFixed(1)} km</div>}
                {point.avg_elevation && <div>Average Elevation Gain: {point.avg_elevation.toFixed(1)} m</div>}
                {point.origin && <div>Origin: {point.origin}</div>}
                {point.destination && <div>Destination: {point.destination}</div>}
                {point.sample_routes && point.sample_routes.length > 0 && (
                  <div>Sample Routes: {point.sample_routes.join(', ')}</div>
                )}
                <div className="text-xs text-muted-foreground mt-1">
                  {point.lat.toFixed(4)}, {point.lon.toFixed(4)}
                </div>
              </div>
            </Popup>
          </CircleMarker>
        ))}
      
      {/* Show message if no data */}
      {topRoutes.length === 0 && heatmapData.length === 0 && (
        <div className="leaflet-top leaflet-right" style={{ marginTop: '60px', marginRight: '10px' }}>
          <div className="bg-white p-3 rounded shadow text-sm">
            No route data available
          </div>
        </div>
      )}
    </MapContainer>
  );
};

// Component for auto-fitting bounds
const AutoFitBounds = ({ topRoutes }: { topRoutes: Route[] }) => {
  const map = useMap();
  useEffect(() => {
    if (topRoutes.some(r => r.path?.length > 0)) {
      const bounds = topRoutes.flatMap(r => r.path || []);
      if (bounds.length > 0) {
        map.fitBounds(bounds);
      }
    }
  }, [topRoutes, map]);
  return null;
};

export default RouteHeatmap;