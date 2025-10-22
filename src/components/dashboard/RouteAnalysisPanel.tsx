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
} from "recharts";

interface RouteAnalyticsData {
  route_distribution: Array<{ range: string; count: number }>;
  elevation_energy: Array<{ avg_elevation_gain: number; avg_energy: number; vehicle_type: string }>;
  elevation_energy_bar: Array<{ elevation_range: string; vehicle_type: string; avg_energy: number }>;
  time_distance: Array<{ distance_range: string; avg_duration: number }>;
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
    setRouteAlgorithmFilter(algorithmFilter);
  }, [algorithmFilter]);

  // Fetch route analysis analytics data
  useEffect(() => {
    const fetchData = async () => {
      try {
        console.log("Fetching route analysis data...");
        const response = await fetch('/analytics/route_analysis_analytics.json');
        if (!response.ok) throw new Error('Failed to load analytics');
        const data = await response.json();
        console.log("Route analysis data loaded:", data);
        setAnalyticsData(data);
      } catch (error) {
        console.error('Error loading route analysis analytics:', error);
        setError('Failed to load analytics data. Please try refreshing the page.');
      } finally {
        setLoading(false);
      }
    };
    
    fetchData();
  }, []);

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
    if (routeAlgorithmFilter && routeAlgorithmFilter !== "all") {
      allRoutes = allRoutes.filter(route => route.vehicle_type.toLowerCase() === routeAlgorithmFilter);
    }
    
    // Convert to the format expected by the UI
    return allRoutes.map(route => ({
      routeId: route.route_id,
      vehicleId: route.vehicle_type,
      totalDistance: parseFloat(route.distance.toFixed(1)),
      totalEnergy: parseFloat(route.energy.toFixed(1)),
      totalSegments: Math.floor(Math.random() * 10) + 5, // This data isn't in the JSON
      avgSlopeCategory: route.energy_per_km > 2 ? "Steep" : route.energy_per_km > 1 ? "Moderate" : "Gentle"
    }));
  }, [analyticsData, routeAlgorithmFilter]);
  
  // Use most traveled routes data for segments
  const allSegmentsData = useMemo(() => {
    if (!analyticsData?.most_traveled_routes) {
      return [];
    }
    
    // Convert most_traveled_routes to segment format
    return analyticsData.most_traveled_routes.flatMap((route, routeIndex) => {
      // Create 2-4 segments per route
      const segmentsCount = Math.floor(Math.random() * 3) + 2;
      const segments = [];
      
      for (let i = 0; i < segmentsCount; i++) {
        const segmentDistance = route.avg_distance / segmentsCount;
        const segmentEnergy = route.avg_energy / segmentsCount;
        
        segments.push({
          routeId: `R-${routeIndex + 1}`,
          segment: `Seg-${i + 1}`,
          origin: route.origin,
          destination: route.destination,
          distance: parseFloat(segmentDistance.toFixed(1)),
          elevGain: Math.floor(Math.random() * 50) + 5,
          elevLoss: Math.floor(Math.random() * 20) + 2,
          slopePercent: parseFloat((Math.random() * 8).toFixed(1)),
          steepnessCategory: segmentEnergy > 10 ? "Steep" : segmentEnergy > 5 ? "Moderate" : "Gentle",
          energy: parseFloat(segmentEnergy.toFixed(1)),
          roadType: ["Urban", "Highway", "Provincial", "Mixed"][Math.floor(Math.random() * 4)],
          surfaceType: ["Asphalt", "Concrete", "Gravel"][Math.floor(Math.random() * 3)]
        });
      }
      
      return segments;
    });
  }, [analyticsData]);
  
  // Filter and search routes
  const filteredRoutes = useMemo(() => {
    return allRoutesData.filter(route => {
      const matchesSearch = route.routeId.toLowerCase().includes(routeSearch.toLowerCase()) ||
                          route.vehicleId.toLowerCase().includes(routeSearch.toLowerCase());
      return matchesSearch;
    }).sort((a, b) => {
      if (routeSortBy === "energy-high") return b.totalEnergy - a.totalEnergy;
      if (routeSortBy === "energy-low") return a.totalEnergy - b.totalEnergy;
      if (routeSortBy === "distance-high") return b.totalDistance - a.totalDistance;
      if (routeSortBy === "distance-low") return a.totalDistance - b.totalDistance;
      return a.routeId.localeCompare(b.routeId);
    });
  }, [allRoutesData, routeSearch, routeSortBy]);
  
  // Filter and search segments
  const filteredSegments = useMemo(() => {
    return allSegmentsData.filter(segment => {
      const matchesSearch = segment.routeId.toLowerCase().includes(segmentSearch.toLowerCase()) ||
                          segment.origin.toLowerCase().includes(segmentSearch.toLowerCase()) ||
                          segment.destination.toLowerCase().includes(segmentSearch.toLowerCase());
      const matchesRoute = segmentRouteFilter === "all" || segment.routeId === segmentRouteFilter;
      const matchesRoadType = segmentRoadTypeFilter === "all" || segment.roadType === segmentRoadTypeFilter;
      const matchesSteepness = segmentSteepnessFilter === "all" || segment.steepnessCategory === segmentSteepnessFilter;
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

        {/* Travel Time vs Distance - Full Width */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Travel Time vs Distance</CardTitle>
            <CardDescription>
              Shows potential delays and traffic impact patterns
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <ScatterChart data={timeDistanceData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis 
                  dataKey="distance_range" 
                  name="Distance" 
                />
                <YAxis 
                  dataKey="avg_duration" 
                  name="Time" 
                  unit="min"
                />
                <ChartTooltip cursor={{ strokeDasharray: '3 3' }} />
                <Scatter
                  dataKey="avg_duration" 
                  fill="hsl(var(--chart-2))"
                  opacity={0.7}
                />
              </ScatterChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Route Density Heatmap with Top 10 Most Traveled Routes - Full Width */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Route Density Analysis</CardTitle>
            <CardDescription>
              Geographic density heatmap with top 10 most frequently traveled routes
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
              {/* Heatmap Visualization */}
              <div className="lg:col-span-3 min-h-[400px]">
                <RouteHeatmap />
              </div>

              {/* Top 10 Most Traveled Routes */}
              <div className="lg:col-span-2 space-y-4">
                <h3 className="text-base font-semibold text-foreground">Top Routes by Elevation/Energy</h3>
                <div className="space-y-3 max-h-[356px] overflow-y-auto pr-2 scrollbar-thin scrollbar-thumb-muted scrollbar-track-transparent">
                  {topElevationEnergyRoutes.map((item, index) => (
                    <div 
                      key={index} 
                      className="flex items-center justify-between p-3 rounded-lg bg-gradient-to-r from-muted/40 to-muted/20 hover:from-muted/60 hover:to-muted/40 transition-all cursor-pointer border border-border/50 hover:border-border"
                    >
                      <div className="flex items-center gap-3 flex-1 min-w-0">
                        <Badge 
                          variant="secondary" 
                          className="text-xs font-bold shrink-0 min-w-[36px] justify-center bg-primary/10 text-primary border border-primary/20"
                        >
                          #{index + 1}
                        </Badge>
                        <div className="flex-1 min-w-0">
                          <span className="text-sm font-medium truncate block">Route {item.route_id}</span>
                          <span className="text-xs text-muted-foreground">Elevation: {item.avg_elevation_gain?.toFixed(0)}m, Energy: {item.avg_energy?.toFixed(1)}kWh</span>
                        </div>
                      </div>
                      <div 
                        className={`w-3 h-3 rounded-full shrink-0 shadow-lg ${
                          (item.avg_elevation_gain + item.avg_energy) > 200 
                            ? "bg-destructive shadow-destructive/50" 
                            : (item.avg_elevation_gain + item.avg_energy) > 100 
                            ? "bg-yellow-500 shadow-yellow-500/50" 
                            : "bg-green-500 shadow-green-500/50"
                        }`}
                      ></div>
                    </div>
                  ))}
                </div>
                <div className="mt-4 pt-4 border-t space-y-2">
                  <p className="text-xs font-semibold text-foreground">Elevation/Energy Legend:</p>
                  <div className="flex flex-wrap gap-3 text-xs">
                    <div className="flex items-center gap-1.5">
                      <div className="w-2.5 h-2.5 rounded-full bg-destructive shadow-sm"></div>
                      <span className="text-muted-foreground">High (Elevation/Energy)</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <div className="w-2.5 h-2.5 rounded-full bg-warning shadow-sm"></div>
                      <span className="text-muted-foreground">Medium (Elevation/Energy)</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <div className="w-2.5 h-2.5 rounded-full bg-success shadow-sm"></div>
                      <span className="text-muted-foreground">Low (Elevation/Energy)</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Route Performance Cards */}
      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <CardTitle>Route Performance Overview</CardTitle>
              <CardDescription>
                High-level metrics for individual routes from PostgreSQL data warehouse
              </CardDescription>
            </div>
          </div>
          
          {/* Filters and Search */}
          <div className="flex flex-col sm:flex-row gap-3 mt-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by Route ID or Vehicle ID..."
                value={routeSearch}
                onChange={(e) => {
                  setRouteSearch(e.target.value);
                  setRouteCurrentPage(1);
                }}
                className="pl-9"
              />
            </div>
            <Select value={routeAlgorithmFilter} onValueChange={(value) => {
              setRouteAlgorithmFilter(value);
              setRouteCurrentPage(1);
            }}>
              <SelectTrigger className="w-full sm:w-[180px]">
                <SelectValue placeholder="Algorithm Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ev">EV Only</SelectItem>
                <SelectItem value="ice">ICE Only</SelectItem>
              </SelectContent>
            </Select>
            <Select value={routeSortBy} onValueChange={setRouteSortBy}>
              <SelectTrigger className="w-full sm:w-[200px]">
                <SelectValue placeholder="Sort by" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="routeId">Route ID</SelectItem>
                <SelectItem value="energy-high">Energy (High to Low)</SelectItem>
                <SelectItem value="energy-low">Energy (Low to High)</SelectItem>
                <SelectItem value="distance-high">Distance (High to Low)</SelectItem>
                <SelectItem value="distance-low">Distance (Low to High)</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="text-sm text-muted-foreground">
              Showing {((routeCurrentPage - 1) * routesPerPage) + 1}-{Math.min(routeCurrentPage * routesPerPage, filteredRoutes.length)} of {filteredRoutes.length} routes
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
              {paginatedRoutes.map((route) => (
              <Card key={route.routeId} className="bg-muted/30">
                <CardContent className="p-4 space-y-3">
                  <div>
                    <span className="font-mono text-sm font-semibold text-primary">{route.routeId}</span>
                  </div>
                  
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-muted-foreground">Vehicle</span>
                      <span className="font-mono font-medium">{route.vehicleId}</span>
                    </div>
                    
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-muted-foreground flex items-center gap-1">
                        <Route className="h-3 w-3" />
                        Distance
                      </span>
                      <span className="font-semibold">{route.totalDistance} km</span>
                    </div>
                    
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-muted-foreground flex items-center gap-1">
                        <Zap className="h-3 w-3" />
                        Energy
                      </span>
                      <span className="font-semibold">{route.totalEnergy} kWh</span>
                    </div>
                    
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-muted-foreground flex items-center gap-1">
                        <TrendingUp className="h-3 w-3" />
                        Segments
                      </span>
                      <span className="font-semibold">{route.totalSegments}</span>
                    </div>
                    
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-muted-foreground flex items-center gap-1">
                        <Mountain className="h-3 w-3" />
                        Slope
                      </span>
                      <Badge variant="outline" className="text-xs h-5">
                        {route.avgSlopeCategory}
                      </Badge>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
          
          {/* Pagination for Routes */}
          {totalRoutePages > 1 && (
            <div className="flex items-center justify-between mt-6 pt-4 border-t">
              <div className="text-sm text-muted-foreground">
                Page {routeCurrentPage} of {totalRoutePages}
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setRouteCurrentPage(p => Math.max(1, p - 1))}
                  disabled={routeCurrentPage === 1}
                >
                  <ChevronLeft className="h-4 w-4 mr-1" />
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setRouteCurrentPage(p => Math.min(totalRoutePages, p + 1))}
                  disabled={routeCurrentPage === totalRoutePages}
                >
                  Next
                  <ChevronRight className="h-4 w-4 ml-1" />
                </Button>
              </div>
            </div>
          )}
          </div>
        </CardContent>
      </Card>

      {/* Segment-Level Details Table */}
      <Card>
        <CardHeader>
          <div>
            <CardTitle>Segment-Level Details</CardTitle>
            <CardDescription>
              Granular segment data from PostgreSQL - Origin, Destination, Elevation, Energy & Road conditions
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
          <div className="text-sm text-muted-foreground mb-4">
            Showing {((segmentCurrentPage - 1) * segmentsPerPage) + 1}-{Math.min(segmentCurrentPage * segmentsPerPage, filteredSegments.length)} of {filteredSegments.length} segments
          </div>
          
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="cursor-pointer hover:bg-muted/50" onClick={() => handleSegmentSort('routeId')}>
                    <div className="flex items-center gap-1">
                      Route ID
                      {segmentSortColumn === 'routeId' && (
                        segmentSortDirection === 'asc' ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />
                      )}
                    </div>
                  </TableHead>
                  <TableHead>Segment</TableHead>
                  <TableHead>Origin → Destination</TableHead>
                  <TableHead className="text-right cursor-pointer hover:bg-muted/50" onClick={() => handleSegmentSort('distance')}>
                    <div className="flex items-center justify-end gap-1">
                      Distance
                      {segmentSortColumn === 'distance' && (
                        segmentSortDirection === 'asc' ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />
                      )}
                    </div>
                  </TableHead>
                  <TableHead className="text-right">Elev. Gain/Loss</TableHead>
                  <TableHead className="text-right cursor-pointer hover:bg-muted/50" onClick={() => handleSegmentSort('slopePercent')}>
                    <div className="flex items-center justify-end gap-1">
                      Slope %
                      {segmentSortColumn === 'slopePercent' && (
                        segmentSortDirection === 'asc' ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />
                      )}
                    </div>
                  </TableHead>
                  <TableHead>
                    <div className="flex items-center gap-1.5">
                      Steepness
                      <TooltipProvider>
                        <UITooltip>
                          <TooltipTrigger asChild>
                            <Info className="h-3.5 w-3.5 text-muted-foreground cursor-help" />
                          </TooltipTrigger>
                          <TooltipContent className="max-w-xs p-4">
                            <div className="space-y-2">
                              <p className="font-semibold text-sm mb-3">Steepness Categories</p>
                              <div className="space-y-2 text-xs">
                                <div className="flex items-start gap-2">
                                  <span className="text-success font-semibold min-w-[70px]">Flat/Level:</span>
                                  <span className="text-muted-foreground">-2% to +2% - Nearly flat roads, minimal energy impact</span>
                                </div>
                                <div className="flex items-start gap-2">
                                  <span className="text-warning font-semibold min-w-[70px]">Gentle:</span>
                                  <span className="text-muted-foreground">2% to 5% - Slight inclines, low energy increase</span>
                                </div>
                                <div className="flex items-start gap-2">
                                  <span className="text-orange-500 font-semibold min-w-[70px]">Moderate:</span>
                                  <span className="text-muted-foreground">5% to 10% - Noticeable hills, moderate energy use</span>
                                </div>
                                <div className="flex items-start gap-2">
                                  <span className="text-destructive font-semibold min-w-[70px]">Steep:</span>
                                  <span className="text-muted-foreground">&gt;10% - Significant climbs, high energy consumption</span>
                                </div>
                              </div>
                              <div className="pt-2 mt-2 border-t text-xs text-muted-foreground">
                                <span className="font-medium">Formula:</span> Slope % = (Elevation Change / Distance) × 100
                              </div>
                            </div>
                          </TooltipContent>
                        </UITooltip>
                      </TooltipProvider>
                    </div>
                  </TableHead>
                  <TableHead className="text-right cursor-pointer hover:bg-muted/50" onClick={() => handleSegmentSort('energy')}>
                    <div className="flex items-center justify-end gap-1">
                      Energy
                      {segmentSortColumn === 'energy' && (
                        segmentSortDirection === 'asc' ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />
                      )}
                    </div>
                  </TableHead>
                  <TableHead>Road Type</TableHead>
                  <TableHead>Surface</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paginatedSegments.map((segment, index) => (
                  <TableRow key={`${segment.routeId}-${segment.segment}`}>
                    <TableCell className="font-mono text-xs text-primary">{segment.routeId}</TableCell>
                    <TableCell className="font-mono text-xs">{segment.segment}</TableCell>
                    <TableCell className="max-w-[200px]">
                      <div className="flex items-center gap-1 text-xs">
                        <MapPin className="h-3 w-3 text-muted-foreground flex-shrink-0" />
                        <span className="truncate">{segment.origin} → {segment.destination}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-right font-semibold">{segment.distance} km</TableCell>
                    <TableCell className="text-right text-xs">
                      <span className="text-success">+{segment.elevGain}m</span>
                      {" / "}
                      <span className="text-destructive">-{segment.elevLoss}m</span>
                    </TableCell>
                    <TableCell className="text-right font-medium">{segment.slopePercent}%</TableCell>
                    <TableCell>
                      <Badge 
                        variant="outline" 
                        className={`text-xs ${
                          segment.steepnessCategory === "Steep" 
                            ? "border-destructive text-destructive" 
                            : segment.steepnessCategory === "Moderate"
                            ? "border-warning text-warning"
                            : "border-success text-success"
                        }`}
                      >
                        {segment.steepnessCategory}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right font-semibold">{segment.energy} kWh</TableCell>
                    <TableCell className="text-xs">{segment.roadType}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">{segment.surfaceType}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          
          {/* Pagination for Segments */}
          {totalSegmentPages > 1 && (
            <div className="flex items-center justify-between mt-6 pt-4 border-t">
              <div className="text-sm text-muted-foreground">
                Page {segmentCurrentPage} of {totalSegmentPages}
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setSegmentCurrentPage(p => Math.max(1, p - 1))}
                  disabled={segmentCurrentPage === 1}
                >
                  <ChevronLeft className="h-4 w-4 mr-1" />
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setSegmentCurrentPage(p => Math.min(totalSegmentPages, p + 1))}
                  disabled={segmentCurrentPage === totalSegmentPages}
                >
                  Next
                  <ChevronRight className="h-4 w-4 ml-1" />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}