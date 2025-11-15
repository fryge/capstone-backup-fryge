import { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Popup, Polyline, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import 'leaflet.heat';
import { loadSegments } from '@/lib/utils';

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

interface Segment {
  segment_id: string;
  trip_id: string;
  start: [number, number];
  end: [number, number];
  energy: number;
  emissions: number;
}

interface SegmentData {
  segment_id: string;
  trip_id: string;
  start: [number, number];
  end: [number, number];
  energy: number;
  emissions: number;
}

interface RouteHeatmapProps {
  highlightedSegment?: string | null;
  highlightedLocation?: [number, number] | null;
  algorithmFilter?: 'all' | 'ev' | 'ice';
}

const RouteHeatmap = ({ highlightedSegment, highlightedLocation, algorithmFilter = 'ev' }: RouteHeatmapProps) => {
  const [heatmapData, setHeatmapData] = useState<HeatmapPoint[]>([]);
  const [topRoutes, setTopRoutes] = useState<Route[]>([]);
  const [segments, setSegments] = useState<Segment[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingProgress, setLoadingProgress] = useState(0);
  const [error, setError] = useState<string>('');
  const position: [number, number] = [14.5995, 120.9842]; // Metro Manila coordinates

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoadingProgress(10);
        
        // Load segments data depending on filter
        const type = algorithmFilter || 'ev';
        const segmentsData = await loadSegments(type as 'ev' | 'ice' | 'all');
        setLoadingProgress(30);
        
        // Process segment data for heatmap and routes
        let heatmapPoints: { lat: number; lon: number; intensity: number }[] = [];
        let routeList: Route[] = [];
        // Stricter Metro Manila bounds for filtering
        const minLat = 14.4, maxLat = 14.9, minLon = 120.9, maxLon = 121.2;
        let maxIntensity = 0;
        let filteredCount = 0;
        
        // Group segments by trip_id to create routes
        const trips: Record<string, SegmentData[]> = {};


        segmentsData.forEach(segment => {
          const tripId = segment.trip_id;
          if (!trips[tripId]) trips[tripId] = [];
          trips[tripId].push(segment);
        });
        
        setLoadingProgress(50);

        Object.entries(trips).forEach(([tripId, segments]) => {
          const path: [number, number][] = [];
          let totalEnergy = 0;
          let totalEmissions = 0;
          
          segments.forEach(segment => {
            const startLat = segment.start[0];
            const startLon = segment.start[1];
            const endLat = segment.end[0];
            const endLon = segment.end[1];
            const energy = segment.energy;
            const emissions = segment.emissions;
            
            // Use start point for heatmap (filter out invalid coordinates)
            if (startLat !== 0 && startLon !== 0 && 
                startLat >= minLat && startLat <= maxLat && 
                startLon >= minLon && startLon <= maxLon) {
              heatmapPoints.push({ lat: startLat, lon: startLon, intensity: energy });
              path.push([startLat, startLon]);
              if (energy > maxIntensity) maxIntensity = energy;
            } else {
              filteredCount++;
            }
            
            // Add end point to complete the path (if valid)
            if (endLat !== 0 && endLon !== 0) {
              path.push([endLat, endLon]);
            }
            
            totalEnergy += energy;
            totalEmissions += emissions;
          });
          
          if (path.length > 1) {
            routeList.push({
              route_id: tripId,
              origin: segments[0]?.trip_id || tripId,
              destination: segments[segments.length-1]?.trip_id || tripId,
              distance: 0, // We don't have total distance in this format
              energy: totalEnergy,
              emissions: totalEmissions,
              path,
            });
          }
        });
        
        setLoadingProgress(70);
        
        // Sort by intensity and prepare for rendering
        heatmapPoints.sort((a, b) => b.intensity - a.intensity);
        heatmapPoints = heatmapPoints.slice(0, 200); // Limit to top 200 points for performance
        routeList.sort((a, b) => b.energy - a.energy);
        routeList = routeList.slice(0, 5); // Top 5 routes for performance

        console.log(`[RouteHeatmap] Loaded ${heatmapPoints.length} heatmap points (filtered ${filteredCount}), ${routeList.length} routes, max intensity: ${maxIntensity}`);

        setLoadingProgress(90);
        setHeatmapData(heatmapPoints);
        setTopRoutes(routeList);
        setSegments(segmentsData.slice(0, 20)); // Sample 20 segments for table
        
        setLoadingProgress(100);
        if (heatmapPoints.length === 0 && routeList.length === 0 && segmentsData.length === 0) {
          setError('No route data available to display');
        }
      } catch (error) {
        setError(`Failed to load data: ${error instanceof Error ? error.message : 'Unknown error'}`);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [algorithmFilter]);

  // highlighting handled in HeatmapContent where map instance is available

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-full w-full bg-muted/20 rounded-lg" style={{ minHeight: '400px' }}>
        <div className="text-sm text-muted-foreground mb-2">Loading map data...</div>
        <div className="w-32 h-2 bg-gray-200 rounded-full overflow-hidden">
          <div 
            className="h-full bg-blue-500 transition-all duration-300 ease-out"
            style={{ width: `${loadingProgress}%` }}
          />
        </div>
        <div className="text-xs text-muted-foreground mt-1">{loadingProgress}%</div>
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

  return (
    <MapContainer 
      center={position} 
      zoom={12} 
      style={{ height: '100%', width: '100%', minHeight: '400px' }}
      className="rounded-lg z-0"
    >
      <HeatmapContent heatmapData={heatmapData} topRoutes={topRoutes} segments={segments} highlightedSegment={highlightedSegment} highlightedLocation={highlightedLocation} />
    </MapContainer>
  );
};

interface HeatmapContentProps {
  heatmapData: HeatmapPoint[];
  topRoutes: Route[];
  segments: Segment[];
  highlightedSegment?: string | null;
  highlightedLocation?: [number, number] | null;
}

const HeatmapContent = ({ heatmapData, topRoutes, segments, highlightedSegment, highlightedLocation }: HeatmapContentProps) => {
  const map = useMap();

  useEffect(() => {
    if (!map || !heatmapData || heatmapData.length === 0) return;

    const points = heatmapData.map((dataPoint) => [
      dataPoint.lat,
      dataPoint.lon,
      dataPoint.intensity,
    ]);

    const heatLayer = L.heatLayer(points as L.LatLng.HeatLatLngTuple[], {
      radius: 25,
      blur: 15,
      maxZoom: 17,
      gradient: {
        0.0: 'blue',
        0.4: 'lime',
        0.7: 'yellow',
        1.0: 'red'
      }
    }).addTo(map);

    return () => {
      map.removeLayer(heatLayer);
    };
  }, [map, heatmapData]);

  // useEffect for segment highlighting with pulsing marker
  useEffect(() => {
    if (!map) return;

    // Remove any existing highlight marker
    const existingMarker = document.querySelector('.pulse-marker');
    if (existingMarker && existingMarker.parentElement) {
      existingMarker.parentElement.remove();
    }

    // Direct coordinate highlight
    if (highlightedLocation) {
      const [lat, lon] = highlightedLocation;
      const marker = L.marker([lat, lon], {
        icon: L.divIcon({
          html: `<div class="pulse-marker"><div class="pulse-ring"></div><div class="pulse-dot"></div></div>`,
          className: 'pulse-marker-container',
          iconSize: [40, 40],
          iconAnchor: [20, 20]
        })
      }).addTo(map);
      map.flyTo([lat, lon], 13, { duration: 2 });
      const timeout = setTimeout(() => { map.removeLayer(marker); }, 5000);
      return () => { clearTimeout(timeout); if (map.hasLayer(marker)) map.removeLayer(marker); };
    }

    if (!highlightedSegment) return;

    // Find the segment in route data and add pulsing marker
    const match = segments.find(segment => segment.segment_id === highlightedSegment);
    if (!match) return;
    const marker = L.marker([match.start[0], match.start[1]], {
      icon: L.divIcon({
        html: `<div class="pulse-marker"><div class="pulse-ring"></div><div class="pulse-dot"></div></div>`,
        className: 'pulse-marker-container',
        iconSize: [40, 40],
        iconAnchor: [20, 20]
      })
    }).addTo(map);
    map.flyTo([match.start[0], match.start[1]], 13, { duration: 2 });
    const timeout = setTimeout(() => { map.removeLayer(marker); }, 5000);
    return () => { clearTimeout(timeout); if (map.hasLayer(marker)) map.removeLayer(marker); };
  }, [map, highlightedSegment, highlightedLocation, segments]);

  const getColorForEnergy = (energy: number, maxEnergy: number): string => {
    const normalized = energy / maxEnergy;
    
    if (normalized > 0.6) return '#ef4444'; // High energy - red
    if (normalized > 0.3) return '#f59e0b'; // Medium energy - orange
    return '#22c55e'; // Low energy - green
  };

  const maxEnergy = Math.max(...topRoutes.map(r => r.energy), 1);

  return (
    <>
      <TileLayer
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
      />
      
      {/* Render segments as colored lines - limited to top segments for performance */}
      {segments
        .filter(segment => 
          segment.start[0] !== 0 && segment.start[1] !== 0 && 
          segment.end[0] !== 0 && segment.end[1] !== 0 &&
          segment.energy > 0 // Only show segments with actual energy data
        )
        .slice(0, 10) // Limit to top 10 segments for performance
        .map((segment) => {
        const maxEnergy = Math.max(...segments.map(s => s.energy), 1);
        const color = segment.energy > maxEnergy * 0.6 ? '#ef4444' : 
                     segment.energy > maxEnergy * 0.3 ? '#f59e0b' : '#22c55e';
        
        return (
          <Polyline
            key={segment.segment_id}
            positions={[segment.start, segment.end]}
            color={color}
            weight={2}
            opacity={0.6}
          >
            <Popup>
              <div>
                <strong>Segment ID:</strong> {segment.segment_id}<br/>
                <strong>Trip ID:</strong> {segment.trip_id}<br/>
                <strong>Energy:</strong> {segment.energy.toFixed(2)} kWh<br/>
                <strong>Emissions:</strong> {segment.emissions.toFixed(2)} kg
              </div>
            </Popup>
          </Polyline>
        );
      })}
      

      
      {/* Show message if no data */}
      {topRoutes.length === 0 && heatmapData.length === 0 && segments.length === 0 && (
        <div className="leaflet-top leaflet-right" style={{ marginTop: '60px', marginRight: '10px' }}>
          <div className="bg-white p-3 rounded shadow text-sm">
            No route data available
          </div>
        </div>
      )}
      
      {/* Segment Energy Legend */}
      {segments.length > 0 && (
        <div className="leaflet-bottom leaflet-left" style={{ marginBottom: '20px', marginLeft: '10px' }}>
          <div className="bg-white p-3 rounded shadow text-sm">
            <div className="font-semibold mb-2">Energy Intensity</div>
            <div className="flex items-center mb-1">
              <div className="w-4 h-1 bg-green-500 mr-2"></div>
              <span>Low</span>
            </div>
            <div className="flex items-center mb-1">
              <div className="w-4 h-1 bg-yellow-500 mr-2"></div>
              <span>Medium</span>
            </div>
            <div className="flex items-center">
              <div className="w-4 h-1 bg-red-500 mr-2"></div>
              <span>High</span>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default RouteHeatmap;