import { useState, useMemo, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from "@/components/ui/pagination";
import { MetricCard } from "./MetricCard";
import RouteHeatmap from "./RouteHeatmap";
import { Route, Mountain, Clock, TrendingUp, MapPin, Zap, Info, Search, ArrowUpDown, ArrowUp, ArrowDown, ChevronLeft, ChevronRight } from "lucide-react";
import { Tooltip as UITooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import {
  ResponsiveContainer,
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as ChartTooltip,
  BarChart,
  Bar,
  ComposedChart,
  RectangleProps,
  ZAxis,
  Treemap,
  Label,
  Cell,
} from "recharts";

const TREEMAP_COLORS = ['#8884d8', '#83a6ed', '#8dd1e1', '#82ca9d', '#a4de6c', '#d0ed57', '#ffc658'];

// Custom content for Treemap nodes to display labels
// Enhanced CustomTreemapContent component
// FIX THIS FUNCTION - Change 'efficiency' to 'avgEnergy'
const CustomTreemapContent = (props: any) => {
  const { root, depth, x, y, width, height, index, payload, name, value, count, avgEnergy } = props; // ← CHANGE efficiency to avgEnergy
  
  // Calculate font size based on rectangle size
  const fontSize = Math.min(14, Math.max(8, Math.min(width, height) / 8));
  
  return (
    <g>
      <rect
        x={x}
        y={y}
        width={width}
        height={height}
        style={{
          stroke: '#fff',
          strokeWidth: 2 / (depth + 1),
          fill: getTreemapColor(avgEnergy), // ← CHANGE efficiency to avgEnergy
          opacity: 0.8,
        }}
      />
      {width > 40 && height > 30 && (
        <text
          x={x + width / 2}
          y={y + height / 2}
          textAnchor="middle"
          fill="#fff"
          fontSize={fontSize}
          fontWeight="bold"
          className="select-none"
        >
          {name}
        </text>
      )}
      {width > 60 && height > 40 && (
        <text
          x={x + width / 2}
          y={y + height / 2 + fontSize + 2}
          textAnchor="middle"
          fill="#fff"
          fontSize={fontSize - 2}
          className="select-none"
        >
          {count} routes
        </text>
      )}
    </g>
  );
};

// Enhanced color function with better scaling
const getTreemapColor = (avgEnergy: number) => {
  if (avgEnergy <= 2.5) return '#22c55e'; // Bright green for 0-5 kWh
  if (avgEnergy <= 7.5) return '#eab308'; // Yellow for 5-10 kWh  
  return '#ef4444'; // Red for 10-15 kWh
};

// New: Enhanced tooltip component for treemap
// UPDATE THE TOOLTIP TOO
const CustomTreemapTooltip = ({ active, payload }: any) => {
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    return (
      <div className="bg-background border border-border rounded-lg shadow-lg p-3 min-w-[200px]">
        <p className="font-semibold text-sm border-b border-border pb-2 mb-2">
          {data.tooltipLabel || data.name}
        </p>
        <div className="space-y-1 text-xs">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Routes:</span>
            <span className="font-medium">{data.count.toLocaleString()}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Percentage:</span>
            <span className="font-medium">{data.percentage.toFixed(1)}%</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Avg Energy:</span>
            <span className="font-medium">{data.avgEnergy?.toFixed(1)} kWh</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Efficiency Score:</span>
            <span className="font-medium" style={{ color: getTreemapColor(data.avgEnergy) }}> {/* ← CHANGE efficiency to avgEnergy */}
              {(data.efficiency).toFixed(3)}
            </span>
          </div>
        </div>
      </div>
    );
  }
  return null;
};

interface RouteAnalyticsData {
  route_distribution: Array<{ range: string; count: number }>;
  elevation_energy: Array<{ avg_elevation_gain: number; avg_energy: number; vehicle_type: string }>;
  elevation_energy_bar: Array<{ elevation_range: string; vehicle_type: string; avg_energy: number }>;
  time_distance: Array<{ distance_range: string; avg_duration: number }>;
  speed_energy_efficiency_matrix: Array<{
    speed_range: string;
    energy_efficiency_range: string;
    count: number;
  }>;
  route_energy_distribution: Array<{
    energy_range: string;
    count: number;
  }>;
  segment_characteristics: Array<{
    route_id: string;
    segment_id: string;
    distance_km: number; // Changed from "Distance(km)"
    energy_kwh: number; // Changed from "Energy (kWh)"
    steepness: number;
    road_type: string;
    energy_per_km: number;
  }>;
  road_type_energy_summary: Array<{
    road_type: string;
    avg_energy_consumption: number;
    total_distance_km: number;
    segment_count: number;
  }>;
  // NEW: Segment Correlations
  segment_correlations: {
    steepness_energy_per_km: number;
    distance_energy_per_km: number;
  };
  energy_percentiles: {
    "25th_percentile": number;
    "50th_percentile": number;
    "75th_percentile": number;
    min: number;
    max: number;
    mean: number;
    median: number;
  };
  energy_consumption_summary: {
    min_energy: number;
    max_energy: number;
    mean_energy: number;
    median_energy: number;
    percentile_25: number;
    percentile_75: number;
  };
  energy_consumption_distribution: Array<{
    range: string;
    count: number;
  }>;
  summary: {
    total_routes: number;
    total_routes_ev: number;
    total_routes_ice: number;
    avg_distance: number;
    avg_distance_ev: number;
    avg_distance_ice: number;
    avg_elevation: number;
    avg_elevation_ev: number;
    avg_elevation_ice: number;
    avg_duration: number;
    avg_duration_ev: number;
    avg_duration_ice: number;
  };
  key_insights: {
    primary_finding: string;
    optimization_opportunity: string;
    traffic_impact: string;
  };
  route_rankings: {
    eco_friendly: Array<{
      route_id: string;
      origin: string;
      destination: string;
      vehicle_type: string;
      distance: number;
      energy: number;
      emissions: number;
      duration: number;
      energy_per_km: number;
      mcda_score: number;
    }>;
    balanced: Array<{
      route_id: string;
      origin: string;
      destination: string;
      vehicle_type: string;
      distance: number;
      energy: number;
      emissions: number;
      duration: number;
      energy_per_km: number;
      mcda_score: number;
    }>;
    time_critical: Array<{
      route_id: string;
      origin: string;
      destination: string;
      vehicle_type: string;
      distance: number;
      energy: number;
      emissions: number;
      duration: number;
      energy_per_km: number;
      mcda_score: number;
      elevation_gain: number; // Added elevation_gain
    }>;
  };
  most_traveled_routes: Array<{
    origin: string;
    destination: string;
    frequency: number;
    avg_energy: number;
    avg_distance: number;
  }>;
  heatmap_data: Array<{
    lat: number;
    lon: number;
    intensity: number;
    segment_type: string;
    avg_distance: number;
    avg_elevation: number;
    sample_routes: string[];
    origin: string;
    destination: string;
  }>;
  routing_factor_importance: {
    distance: number;
    elevation_gain: number;
    slope: number;
    duration: number;
  };
  top_routes: Array<{
    origin: string;
    destination: string;
    frequency: number;
    avg_energy: number;
    avg_distance: number;
  }>;
}

export function RouteAnalysisPanel({ algorithmFilter = "ev" }: { algorithmFilter?: string }) {
  const [analyticsData, setAnalyticsData] = useState<RouteAnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Filter state for routes - use internal state that syncs with prop
  const [routeAlgorithmFilter, setRouteAlgorithmFilter] = useState(algorithmFilter || "ev");
  
  // Sync internal filter with prop
  useEffect(() => {
    setRouteAlgorithmFilter(algorithmFilter || "ev");
  }, [algorithmFilter]);

  // Fetch route analysis analytics data
  useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await fetch('/analytics/route_analysis_analytics.json');
        if (!response.ok) throw new Error('Failed to load analytics');
        const data = await response.json();
        console.log('Fetched analytics data:', data); // Log fetched data
        setAnalyticsData(data);
      } catch (error) {
        console.error('Error fetching analytics data:', error); // Log any errors
        setError('Failed to load analytics data. Please try refreshing the page.');
      } finally {
        setLoading(false);
      }
    };
    
    fetchData();
  }, []);

  useEffect(() => {
    console.log('Analytics data state updated:', analyticsData); // Log state updates
  }, [analyticsData]);

  // Compute filtered summary metrics based on routeAlgorithmFilter (internal state)
  const filteredSummary = useMemo(() => {
    if (!analyticsData?.summary) return null;
    
    if (routeAlgorithmFilter === "ev") {
      return {
        total_routes: analyticsData.summary.total_routes_ev,
        avg_distance: analyticsData.summary.avg_distance_ev,
        avg_elevation: analyticsData.summary.avg_elevation_ev,
        avg_duration: analyticsData.summary.avg_duration_ev
      };
    } else if (routeAlgorithmFilter === "ice") {
      return {
        total_routes: analyticsData.summary.total_routes_ice,
        avg_distance: analyticsData.summary.avg_distance_ice,
        avg_elevation: analyticsData.summary.avg_elevation_ice,
        avg_duration: analyticsData.summary.avg_duration_ice
      };
    } else {
      return {
        total_routes: analyticsData.summary.total_routes,
        avg_distance: analyticsData.summary.avg_distance,
        avg_elevation: analyticsData.summary.avg_elevation,
        avg_duration: analyticsData.summary.avg_duration
      };
    }
  }, [analyticsData, routeAlgorithmFilter]);

  // Data for visualizations - filtered by vehicle type
  const routeDistributionData = useMemo(() => {
    if (!analyticsData?.route_distribution) return [];
    // If you have vehicle-specific distribution data in your JSON, filter it here
    return analyticsData.route_distribution;
  }, [analyticsData]);

  const elevationEnergyData = useMemo(() => {
    if (!analyticsData?.route_rankings) return [];
    
    let routes = [];
    if (algorithmFilter === "ev") {
      routes = [...(analyticsData.route_rankings.eco_friendly || []),
                ...(analyticsData.route_rankings.balanced || []),
                ...(analyticsData.route_rankings.time_critical || [])]
                .filter(r => r.vehicle_type.toLowerCase() === "ev");
    } else if (algorithmFilter === "ice") {
      routes = [...(analyticsData.route_rankings.eco_friendly || []),
                ...(analyticsData.route_rankings.balanced || []),
                ...(analyticsData.route_rankings.time_critical || [])]
                .filter(r => r.vehicle_type.toLowerCase() === "ice");
    } else {
      routes = [...(analyticsData.route_rankings.eco_friendly || []),
                ...(analyticsData.route_rankings.balanced || []),
                ...(analyticsData.route_rankings.time_critical || [])];
    }
    
    // Use actual elevation gain from backend instead of approximating
    return routes.map(r => ({
        avg_elevation_gain: Number(r.elevation_gain || 0),  // FIX: use real elevation
        avg_energy: Number(r.energy || 0),
        route_id: r.route_id
    }));
  }, [analyticsData, algorithmFilter]);

  const speedEfficiencyData = useMemo(() => {
    if (!analyticsData?.speed_energy_efficiency_matrix) return [];
    return analyticsData.speed_energy_efficiency_matrix;
  }, [analyticsData]);

  const routeEnergyDistData = useMemo(() => {
    if (!analyticsData?.route_energy_distribution) return [];
    return analyticsData.route_energy_distribution;
  }, [analyticsData]);

  // Data for treemap visualization
  // Enhanced analytics data processing
  // FIX THIS - Remove the duplicate efficiency calculation
const treemapData = useMemo(() => {
  if (!analyticsData?.route_energy_distribution) return [];
  
  const totalRoutes = analyticsData.route_energy_distribution.reduce((sum, item) => sum + item.count, 0);
  
  return analyticsData.route_energy_distribution.map(item => {
    const rangeMatch = item.energy_range.match(/(\d+\.?\d*)\s*-\s*(\d+\.?\d*)/);
    const minEnergy = rangeMatch ? parseFloat(rangeMatch[1]) : 0;
    const maxEnergy = rangeMatch ? parseFloat(rangeMatch[2]) : 0;
    const avgEnergy = (minEnergy + maxEnergy) / 2;
    
    // REMOVE THIS DUPLICATE LINE:
    // const efficiency = 1 - (avgEnergy / 15); // DELETE THIS
    
    const percentage = totalRoutes > 0 
      ? ((item.count / totalRoutes) * 100)
      : 0;

    return {
      name: item.energy_range,
      count: item.count,
      efficiency: 1 - (avgEnergy / 35), // Keep only this one
      percentage: percentage,
      avgEnergy: avgEnergy,
      minEnergy,
      maxEnergy,
      tooltipLabel: `${item.energy_range} kWh`
    };
  }).sort((a, b) => a.avgEnergy - b.avgEnergy);
}, [analyticsData]);


  const [selectedRoutesForComparison, setSelectedRoutesForComparison] = useState<string[]>([]);

  const routesForComparison = useMemo(() => {
    if (!analyticsData || selectedRoutesForComparison.length === 0) return [];
    const allRankedRoutes = [...analyticsData.route_rankings.eco_friendly, ...analyticsData.route_rankings.balanced];
    return allRankedRoutes.filter(route => selectedRoutesForComparison.includes(route.route_id));
  }, [analyticsData, selectedRoutesForComparison]);

  const segmentCharData = useMemo(() => {
    if (!analyticsData?.segment_characteristics) return {
      totalSegments: 0,
      avgSegmentDistance: 0,
      avgSegmentEnergy: 0,
      avgSegmentSteepness: 0,
      segmentCountByRoadType: {},
      segmentCountBySteepness: {},
    };

    const segments = analyticsData.segment_characteristics;
    const totalSegments = segments.length;
    if (totalSegments === 0) return {
      totalSegments: 0,
      avgSegmentDistance: 0,
      avgSegmentEnergy: 0,
      avgSegmentSteepness: 0,
      segmentCountByRoadType: {},
      segmentCountBySteepness: {},
    };

    const avgSegmentDistance = segments.reduce((acc, s) => acc + s.distance_km, 0) / totalSegments;
    const avgSegmentEnergy = segments.reduce((acc, s) => acc + s.energy_kwh, 0) / totalSegments;
    const avgSegmentSteepness = segments.reduce((acc, s) => acc + s.steepness, 0) / totalSegments;

    const segmentCountByRoadType = segments.reduce((acc, s) => {
      acc[s.road_type] = (acc[s.road_type] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const getSteepnessCategory = (steepness: number) => {
      if (steepness < 2) return "Gentle";
      if (steepness < 5) return "Moderate";
      return "Steep";
    };

    const segmentCountBySteepness = segments.reduce((acc, s) => {
      const category = getSteepnessCategory(s.steepness);
      acc[category] = (acc[category] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    return {
      totalSegments,
      avgSegmentDistance,
      avgSegmentEnergy,
      avgSegmentSteepness,
      segmentCountByRoadType,
      segmentCountBySteepness,
    };
  }, [analyticsData]);

  const roadTypeEnergyData = useMemo(() => {
    if (!analyticsData?.road_type_energy_summary) return [];
    return analyticsData.road_type_energy_summary;
  }, [analyticsData]);

  const segmentCorrelations = useMemo(() => {
    if (!analyticsData?.segment_correlations) return null;
    return analyticsData.segment_correlations;
  }, [analyticsData]);

  const energyPercentileData = useMemo(() => {
    if (!analyticsData?.energy_percentiles) return null;
    return analyticsData.energy_percentiles;
  }, [analyticsData]);

  const elevationEnergyBarData = useMemo(() => {
    if (!analyticsData?.elevation_energy_bar) return [];
    return analyticsData.elevation_energy_bar;
  }, [analyticsData]);

  const timeDistanceData = useMemo(() => {
    if (!analyticsData?.time_distance) return [];
    // If you have vehicle-specific time/distance data, filter it here
    return analyticsData.time_distance;
  }, [analyticsData]);

  const [topElevationEnergyRoutes, setTopElevationEnergyRoutes] = useState<Array<{ avg_elevation_gain: number; avg_energy: number; route_id: string }>>([]);

  useEffect(() => {
    if (elevationEnergyData && elevationEnergyData.length > 0) {
      const sortedRoutes = [...elevationEnergyData]
        .sort((a, b) => (b.avg_elevation_gain + b.avg_energy) - (a.avg_elevation_gain + a.avg_energy))
        .slice(0, 10); // Get top 10 routes
      setTopElevationEnergyRoutes(sortedRoutes);
    }
  }, [elevationEnergyData]);

  // Pagination state for Route Performance
  const [routeCurrentPage, setRouteCurrentPage] = useState(1);
  const routesPerPage = 8;
  
  // Pagination state for Segment Details
  const [segmentCurrentPage, setSegmentCurrentPage] = useState(1);
  const segmentsPerPage = 25;
  
  // Search state
  const [routeSearch, setRouteSearch] = useState("");
  const [segmentSearch, setSegmentSearch] = useState("");
  
  // Route sort state
  const [routeSortBy, setRouteSortBy] = useState("routeId");
  
  // Filter state for segments
  const [segmentRouteFilter, setSegmentRouteFilter] = useState("all");
  const [segmentRoadTypeFilter, setSegmentRoadTypeFilter] = useState("all");
  const [segmentSteepnessFilter, setSegmentSteepnessFilter] = useState("all");
  
  // Sort state for segments
  const [segmentSortColumn, setSegmentSortColumn] = useState<string>("routeId");
  const [segmentSortDirection, setSegmentSortDirection] = useState<"asc" | "desc">("asc");
  
  // Use data from the JSON file for route performance
  const allRoutesData = useMemo(() => {
    if (!analyticsData?.route_rankings) {
      return [];
    }
    
    // Combine routes from all scenarios (eco_friendly, balanced, time_critical)
    let allRoutes = [
      ...(analyticsData.route_rankings.eco_friendly || []),
      ...(analyticsData.route_rankings.balanced || []),
      ...(analyticsData.route_rankings.time_critical || [])
    ];

    // Filter by vehicle type if a specific algorithm is selected
    if (algorithmFilter === "ev" || algorithmFilter === "ice") {
      allRoutes = allRoutes.filter(route => route.vehicle_type.toLowerCase() === algorithmFilter);
    }

    // Deduplicate by route_id to avoid duplicate keys and repeated cards
    const seen = new Set<string>();
    const deduped = [] as typeof allRoutes;
    for (const r of allRoutes) {
      if (!seen.has(r.route_id)) {
        seen.add(r.route_id);
        deduped.push(r);
      }
    }

    return deduped.map(route => ({
      routeId: route.route_id,
      vehicleId: route.vehicle_type,
      totalDistance: route.distance,
      totalEnergy: route.energy,
      totalSegments: analyticsData.segment_characteristics.filter(s => s.route_id === route.route_id).length, // Correctly calculate total segments
      avgSlopeCategory: "Moderate", // Placeholder, will be calculated if slope data is available
    }));
  }, [analyticsData, algorithmFilter]);

  // Use actual segment characteristics data
  const allSegmentsData = useMemo(() => {
    if (!analyticsData?.segment_characteristics) {
      return [];
    }
    return analyticsData.segment_characteristics.map(segment => ({
      segmentId: segment.segment_id,
      routeId: segment.route_id,
      distance: segment.distance_km,
      energy: segment.energy_kwh,
      steepness: segment.steepness,
      roadType: segment.road_type,
      energyPerKm: segment.energy_per_km,
    }));
  }, [analyticsData]);

  // Filtered and sorted routes
  const filteredRoutes = useMemo(() => {
    const sorted = [...allRoutesData].sort((a, b) => {
      switch (routeSortBy) {
        case 'routeId':
          return a.routeId.localeCompare(b.routeId);
        case 'energy-high':
          return b.totalEnergy - a.totalEnergy;
        case 'energy-low':
          return a.totalEnergy - b.totalEnergy;
        case 'distance-high':
          return b.totalDistance - a.totalDistance;
        case 'distance-low':
          return a.totalDistance - b.totalDistance;
        default:
          return 0;
      }
    });

    if (!routeSearch) {
      return sorted;
    }

    return sorted.filter(route =>
      route.routeId.toLowerCase().includes(routeSearch.toLowerCase())
    );
  }, [allRoutesData, routeSearch, routeSortBy]);

  // Filtered and sorted segments
  const filteredSegments = useMemo(() => {
    return allSegmentsData.filter(segment => {
      const matchesSearch = segment.routeId.toLowerCase().includes(segmentSearch.toLowerCase());
      const matchesRoute = segmentRouteFilter === "all" || segment.routeId === segmentRouteFilter;
      const matchesRoadType = segmentRoadTypeFilter === "all" || segment.roadType === segmentRoadTypeFilter;
      const matchesSteepness = segmentSteepnessFilter === "all" || (segment.steepness < 2 ? "Gentle" : segment.steepness < 5 ? "Moderate" : "Steep") === segmentSteepnessFilter;
      return matchesSearch && matchesRoute && matchesRoadType && matchesSteepness;
    }).sort((a, b) => {
      const aVal: string | number = a[segmentSortColumn as keyof typeof a];
      const bVal: string | number = b[segmentSortColumn as keyof typeof b];
      
      if (typeof aVal === 'number' && typeof bVal === 'number') {
        return segmentSortDirection === "asc" ? aVal - bVal : bVal - aVal;
      }
      
      const aStr = String(aVal || '');
      const bStr = String(bVal || '');
      return segmentSortDirection === "asc" 
        ? aStr.localeCompare(bStr)
        : bStr.localeCompare(aStr);
    });
  }, [allSegmentsData, segmentSearch, segmentRouteFilter, segmentRoadTypeFilter, segmentSteepnessFilter, segmentSortColumn, segmentSortDirection]);
  
  // Pagination logic for routes
  const totalRoutePages = Math.ceil(filteredRoutes.length / routesPerPage);
  const paginatedRoutes = filteredRoutes.slice(
    (routeCurrentPage - 1) * routesPerPage,
    routeCurrentPage * routesPerPage
  );
  
  // Pagination logic for segments
  const totalSegmentPages = Math.ceil(filteredSegments.length / segmentsPerPage);
  const paginatedSegments = filteredSegments.slice(
    (segmentCurrentPage - 1) * segmentsPerPage,
    segmentCurrentPage * segmentsPerPage
  );
  
  // Handle column sort
  const handleSegmentSort = (column: string) => {
    if (segmentSortColumn === column) {
      setSegmentSortDirection(segmentSortDirection === "asc" ? "desc" : "asc");
    } else {
      setSegmentSortColumn(column);
      setSegmentSortDirection("asc");
    }
  };
  
  // Get unique route IDs for filter
  const uniqueRouteIds = Array.from(new Set(allSegmentsData.map(s => s.routeId))).sort();
  
  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {loading ? (
          <div className="col-span-4 text-center py-8 text-muted-foreground">Loading metrics...</div>
        ) : (
          <>
            <MetricCard
              title="Total Routes"
              value={filteredSummary?.total_routes?.toString() || "0"}
              icon={Route}
            />
            <MetricCard
              title="Average Distance"
              value={`${filteredSummary?.avg_distance?.toFixed(1) || '0'} km`}
              icon={MapPin}
            />
            <MetricCard
              title="Avg Elevation Gain"
              value={`${filteredSummary?.avg_elevation?.toFixed(0) || '0'} m`}
              icon={Mountain}
            />
            <MetricCard
              title="Avg Travel Time"
              value={`${filteredSummary?.avg_duration?.toFixed(1) || '0'} min`}
              icon={Clock}
            />
          </>
        )}
      </div>

      {/* Key Insights */}
      <Card>
        <CardHeader>
          <CardTitle>Key Insights</CardTitle>
          <CardDescription>
            Analysis summary from route profiling data
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="p-4 bg-destructive/10 border border-destructive/20 rounded-lg">
            <h4 className="font-semibold text-sm text-destructive mb-2">
              🎯 Primary Finding
            </h4>
            <p className="text-sm text-muted-foreground">
              {analyticsData?.key_insights?.primary_finding}
            </p>
          </div>
          <div className="p-4 bg-success/10 border border-success/20 rounded-lg">
            <h4 className="font-semibold text-sm text-success mb-2">
              ✅ Optimization Opportunity
            </h4>
            <p className="text-sm text-muted-foreground">
              {analyticsData?.key_insights?.optimization_opportunity}
            </p>
          </div>
          <div className="p-4 bg-warning/10 border border-warning/20 rounded-lg">
            <h4 className="font-semibold text-sm text-warning mb-2">
              ⚠️ Traffic Impact
            </h4>
            <p className="text-sm text-muted-foreground">
              {analyticsData?.key_insights?.traffic_impact}
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Route Distance Distribution */}
        <Card>
          <CardHeader>
            <CardTitle>Route Distance Distribution</CardTitle>
            <CardDescription>
              Distribution of route lengths across all tested algorithms
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={routeDistributionData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="range" />
                <YAxis />
                <ChartTooltip />
                <Bar dataKey="count" fill="hsl(var(--chart-1))" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Elevation vs Energy - Bar Chart Replacement */}
        <Card>
          <CardHeader>
            <CardTitle>Elevation vs Energy Consumption</CardTitle>
            <CardDescription>
              Average energy usage by elevation range and vehicle type
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart 
                data={elevationEnergyBarData}
                margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis 
                  dataKey="elevation_range" 
                  label={{ value: 'Elevation Range', position: 'insideBottom', offset: -5 }} 
                />
                <YAxis 
                  label={{ value: 'Avg Energy (kWh)', angle: -90, position: 'insideLeft' }}
                />
                <ChartTooltip 
                  formatter={(value: number) => [`${value.toFixed(2)} kWh`, 'Energy']}
                  labelFormatter={(label) => `Elevation: ${label}`}
                />
                <Bar 
                  dataKey="avg_energy" 
                  name="Energy Consumption"
                  fill="hsl(var(--chart-1))" 
                />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

          {/* Enhanced Route Performance Distribution Dashboard */}
          {/* Enhanced Route Performance Distribution Dashboard */}
<Card className="col-span-2">
  <CardHeader>
    <CardTitle>Route Performance Distribution Dashboard</CardTitle>
    <CardDescription>
      Comprehensive analysis of route energy consumption patterns and efficiency distribution.
    </CardDescription>
  </CardHeader>
  <CardContent className="grid grid-cols-1 lg:grid-cols-3 gap-6">
    {/* Enhanced Summary Statistics */}
    <div className="space-y-4 lg:col-span-1">
      <h3 className="text-lg font-semibold flex items-center gap-2">
        <TrendingUp className="h-5 w-5" />
        Energy Consumption Profile
      </h3>
      {analyticsData?.energy_consumption_summary ? (
        <div className="grid grid-cols-1 gap-3">
          <div className="p-3 bg-muted/50 rounded-lg">
            <p className="text-xs text-muted-foreground">Energy Range</p>
            <p className="font-semibold">
              {analyticsData.energy_consumption_summary.min_energy.toFixed(1)} - {analyticsData.energy_consumption_summary.max_energy.toFixed(1)} kWh
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <MetricCard
              title="Mean"
              value={`${analyticsData.energy_consumption_summary.mean_energy.toFixed(1)} kWh`}
              icon={Zap}
            />
            <MetricCard
              title="Median"
              value={`${analyticsData.energy_consumption_summary.median_energy.toFixed(1)} kWh`}
              icon={Zap}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="p-3 bg-blue-50 dark:bg-blue-950/20 rounded-lg border">
              <p className="text-xs text-muted-foreground">25th %ile</p>
              <p className="font-semibold text-blue-600 dark:text-blue-400">
                {analyticsData.energy_consumption_summary.percentile_25.toFixed(1)} kWh
              </p>
            </div>
            <div className="p-3 bg-orange-50 dark:bg-orange-950/20 rounded-lg border">
              <p className="text-xs text-muted-foreground">75th %ile</p>
              <p className="font-semibold text-orange-600 dark:text-orange-400">
                {analyticsData.energy_consumption_summary.percentile_75.toFixed(1)} kWh
              </p>
            </div>
          </div>
        </div>
      ) : (
        <div className="text-muted-foreground">No summary data available.</div>
      )}
      
      {/* Energy Distribution Insights */}
      {treemapData.length > 0 && (
        <div className="mt-4 p-3 bg-muted/30 rounded-lg">
          <h4 className="font-semibold text-sm mb-2">Distribution Insights</h4>
          <div className="space-y-1 text-xs">
            <div className="flex justify-between">
              <span>Most Common Range:</span>
              <span className="font-medium">
                {treemapData.reduce((max, item) => item.count > max.count ? item : max, treemapData[0]).name}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Total Routes Analyzed:</span>
              <span className="font-medium">
                {treemapData.reduce((sum, item) => sum + item.count, 0)}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Efficiency Range:</span>
              <span className="font-medium">
                {Math.min(...treemapData.map(d => d.efficiency)).toFixed(2)} - {Math.max(...treemapData.map(d => d.efficiency)).toFixed(2)}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>

    {/* Enhanced Interactive Treemap Visualization */} 
    <div className="space-y-3 lg:col-span-2"> 
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-semibold">Route Energy Distribution</h3>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <div className="flex items-center gap-1">
            <div className="w-3 h-3 rounded bg-green-500"></div>
            <span>High Efficiency</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-3 h-3 rounded bg-red-500"></div>
            <span>Low Efficiency</span>
          </div>
        </div>
      </div>
      
      <div className="text-xs text-muted-foreground mb-2"> 
        <p>• Rectangle size represents number of routes in each energy range</p>
        <p>• Color intensity indicates energy efficiency (darker green = better)</p>
      </div>
      
      <ResponsiveContainer width="100%" height={400}> 
        <Treemap 
          data={treemapData} 
          dataKey="count" 
          aspectRatio={4/3} 
          stroke="#fff" 
          content={<CustomTreemapContent />} 
        > 
          <ChartTooltip content={<CustomTreemapTooltip />} />
            {
  treemapData.map((entry, index) => (
    <Cell
      key={`cell-${index}`}
      fill={getTreemapColor(entry.avgEnergy)} // ← TO THIS
    />
  ))
}
        </Treemap>
      </ResponsiveContainer>
    </div>
  </CardContent>
</Card>

          {/* Energy & Emissions Hotspots Heatmap - Full Width */}
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Energy & Emissions Hotspots</CardTitle>
            <CardDescription>
              Geographic heatmap of areas with highest energy consumption and/or carbon emissions. 
              Segment-level data shows energy intensity as colored lines (green=low, yellow=medium, red=high).
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="min-h-[400px]">
              <RouteHeatmap />
              <div className="mt-4 pt-2 border-t space-y-2">
                <p className="text-xs font-semibold text-foreground">Heatmap Legend:</p>
                <div className="flex flex-wrap gap-3 text-xs">
                  <div className="flex items-center gap-1.5">
                    <div className="w-2.5 h-2.5 rounded-full bg-red-500 shadow-sm"></div>
                    <span className="text-muted-foreground">High Energy/Emissions</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <div className="w-2.5 h-2.5 rounded-full bg-yellow-400 shadow-sm"></div>
                    <span className="text-muted-foreground">Medium</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <div className="w-2.5 h-2.5 rounded-full bg-blue-500 shadow-sm"></div>
                    <span className="text-muted-foreground">Low</span>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>



      {/* Segment-Level Details Table */}
      <Card>
        <CardHeader>
          <div>
            <CardTitle>Segment Characteristics Analysis</CardTitle>
            <CardDescription>
              Detailed breakdown of segment attributes and their impact on energy consumption.
            </CardDescription>
          </div>
          
          {/* Filters and Search for Segments */}
          <div className="flex flex-col gap-3 mt-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by Route ID, Origin, or Destination..."
                value={segmentSearch}
                onChange={(e) => {
                  setSegmentSearch(e.target.value);
                  setSegmentCurrentPage(1);
                }}
                className="pl-9"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Select value={segmentRouteFilter} onValueChange={(value) => {
                setSegmentRouteFilter(value);
                setSegmentCurrentPage(1);
              }}>
                <SelectTrigger>
                  <SelectValue placeholder="Filter by Route" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Routes</SelectItem>
                  {uniqueRouteIds.slice(0, 10).map(id => (
                    <SelectItem key={id} value={id}>{id}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={segmentRoadTypeFilter} onValueChange={(value) => {
                setSegmentRoadTypeFilter(value);
                setSegmentCurrentPage(1);
              }}>
                <SelectTrigger>
                  <SelectValue placeholder="Road Type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Road Types</SelectItem>
                  <SelectItem value="Highway">Highway</SelectItem>
                  <SelectItem value="Urban">Urban</SelectItem>
                  <SelectItem value="Rural">Rural</SelectItem>
                  <SelectItem value="Provincial">Provincial</SelectItem>
                  <SelectItem value="Mixed">Mixed</SelectItem>
                </SelectContent>
              </Select>
              <Select value={segmentSteepnessFilter} onValueChange={(value) => {
                setSegmentSteepnessFilter(value);
                setSegmentCurrentPage(1);
              }}>
                <SelectTrigger>
                  <SelectValue placeholder="Steepness" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Steepness</SelectItem>
                  <SelectItem value="Flat">Flat</SelectItem>
                  <SelectItem value="Gentle">Gentle</SelectItem>
                  <SelectItem value="Moderate">Moderate</SelectItem>
                  <SelectItem value="Steep">Steep</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Summary Metrics */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Summary Metrics</h3>
              <div className="grid grid-cols-2 gap-4">
                <MetricCard title="Total Segments Analyzed" value={String(segmentCharData.totalSegments)} />
                <MetricCard title="Avg Segment Distance" value={`${segmentCharData.avgSegmentDistance.toFixed(2)} km`} />
                <MetricCard title="Avg Segment Energy" value={`${segmentCharData.avgSegmentEnergy.toFixed(2)} kWh`} />
                <MetricCard title="Avg Segment Steepness" value={`${segmentCharData.avgSegmentSteepness.toFixed(2)}%`} />
              </div>
            </div>

            {/* Segment Distribution by Road Type */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Segment Distribution by Road Type</h3>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart
                  data={Object.entries(segmentCharData.segmentCountByRoadType).map(([name, value]) => ({ name, value }))}
                >
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <ChartTooltip />
                  <Bar dataKey="value" fill="hsl(var(--chart-1))" />
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Segment Distribution by Steepness Category */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Segment Distribution by Steepness</h3>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart
                  data={Object.entries(segmentCharData.segmentCountBySteepness).map(([name, value]) => ({ name, value }))}
                >
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <ChartTooltip />
                  <Bar dataKey="value" fill="hsl(var(--chart-2))" />
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Average Energy Consumption by Segment Type */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Average Energy Consumption by Road Type</h3>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart
                  data={roadTypeEnergyData.map(item => ({ name: item.road_type, value: item.avg_energy_consumption }))}
                >
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <ChartTooltip formatter={(value: number) => [`${value.toFixed(2)} kWh`, 'Energy']} />
                  <Bar dataKey="value" fill="hsl(var(--chart-3))" />
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Segment Factor Correlation with Energy */}
            {/* <div className="space-y-4">
              <h3 className="text-lg font-semibold">Segment Factor Correlation with Energy</h3>
              <div className="grid grid-cols-1 gap-4">
                <MetricCard
                  title="Steepness vs. Energy/km Correlation"
                  value={segmentCorrelations?.steepness_energy_per_km !== undefined
                    ? segmentCorrelations.steepness_energy_per_km.toFixed(2)
                    : 'N/A'}
                />
                <MetricCard
                  title="Distance vs. Energy/km Correlation"
                  value={segmentCorrelations?.distance_energy_per_km !== undefined
                    ? segmentCorrelations.distance_energy_per_km.toFixed(2)
                    : 'N/A'}
                />
              </div>
            </div> */}
          </div>
        </CardContent>
      </Card>

      {/* PHASE 6: Route Comparison Section */}
      {/* <Card className="lg:col-span-2">
        <CardHeader>
          <CardTitle>Route Comparison</CardTitle>
          <CardDescription>Compare selected routes side-by-side based on key performance indicators.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="mb-4">
            <Select
              onValueChange={(value) => {
                setSelectedRoutesForComparison(prev => {
                  if (prev.includes(value)) {
                    return prev.filter(id => id !== value);
                  } else {
                    return [...prev, value];
                  }
                });
              }}
              value=""
            >
              <SelectTrigger className="w-[240px]">
                <SelectValue placeholder="Select routes to compare" />
              </SelectTrigger>
              <SelectContent>
                {analyticsData?.route_rankings.eco_friendly.map(route => (
                  <SelectItem key={route.route_id} value={route.route_id}>
                    {route.route_id} (Eco-Friendly)
                  </SelectItem>
                ))}
                {analyticsData?.route_rankings.balanced.map(route => (
                  <SelectItem key={route.route_id} value={route.route_id}>
                    {route.route_id} (Balanced)
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <div className="mt-2 flex flex-wrap gap-2">
              {selectedRoutesForComparison.map(routeId => (
                <Badge key={routeId} variant="secondary" className="flex items-center gap-1">
                  {routeId}
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-auto p-0.5"
                    onClick={() => setSelectedRoutesForComparison(prev => prev.filter(id => id !== routeId))}
                  >
                    <X className="h-3 w-3" />
                  </Button>
                </Badge>
              ))}
            </div>
            {selectedRoutesForComparison.length === 0 && (
              <p className="text-center text-gray-500 py-8">Select routes above to compare their performance.</p>
            )}

            {selectedRoutesForComparison.length > 0 && (
              <div className="mt-8 grid grid-cols-1 lg:grid-cols-2 gap-4">
                {selectedRoutesForComparison.map(routeId => {
                  const routeData = [...(analyticsData?.route_rankings.eco_friendly || []), ...(analyticsData?.route_rankings.balanced || [])].find(r => r.route_id === routeId);
                  if (!routeData) return null;

                  return (
                    <Card key={routeId} className="p-4">
                      <CardTitle className="text-lg font-semibold mb-2">Route: {routeId}</CardTitle>
                      <div className="space-y-2">
                        <p><strong>Total Distance:</strong> {formatNumber(routeData.total_distance_km, 2)} km</p>
                        <p><strong>Total Energy:</strong> {formatNumber(routeData.total_energy_kwh, 2)} kWh</p>
                        <p><strong>Avg. Energy/km:</strong> {formatNumber(routeData.avg_energy_per_km, 2)} kWh/km</p>
                        <p><strong>Avg. Speed:</strong> {formatNumber(routeData.avg_speed_kmh, 2)} km/h</p>
                        <p><strong>Max Elevation:</strong> {formatNumber(routeData.max_elevation_m, 2)} m</p>
                        <p><strong>Min Elevation:</strong> {formatNumber(routeData.min_elevation_m, 2)} m</p>
                        <p><strong>Elevation Gain:</strong> {formatNumber(routeData.elevation_gain_m, 2)} m</p>
                        <p><strong>Elevation Loss:</strong> {formatNumber(routeData.elevation_loss_m, 2)} m</p>
                      </div>
                    </Card>
                  );
                })}
              </div>
            )}
          </div>
        </CardContent>
      </Card> */}
    </div>
  );
}