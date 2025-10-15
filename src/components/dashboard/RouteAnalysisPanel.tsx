import { useState, useMemo, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from "@/components/ui/pagination";
import { MetricCard } from "./MetricCard";
import { RouteHeatmap } from "./RouteHeatmap";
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

// Mock data for visualizations
const routeDistributionData = [
  { range: "0-5km", count: 45 },
  { range: "5-10km", count: 78 },
  { range: "10-20km", count: 92 },
  { range: "20-50km", count: 34 },
  { range: "50km+", count: 12 },
];

const elevationEnergyData = [
  { elevation: 50, energy: 12.5, routeId: "R001" },
  { elevation: 120, energy: 18.2, routeId: "R002" },
  { elevation: 200, energy: 24.8, routeId: "R003" },
  { elevation: 80, energy: 15.1, routeId: "R004" },
  { elevation: 300, energy: 32.4, routeId: "R005" },
  { elevation: 150, energy: 21.3, routeId: "R006" },
  { elevation: 90, energy: 16.7, routeId: "R007" },
  { elevation: 250, energy: 29.1, routeId: "R008" },
];

const timeDistanceData = [
  { distance: 5.2, time: 12, delayed: false },
  { distance: 8.7, time: 18, delayed: false },
  { distance: 12.3, time: 35, delayed: true },
  { distance: 15.8, time: 28, delayed: false },
  { distance: 22.1, time: 55, delayed: true },
  { distance: 18.5, time: 42, delayed: false },
  { distance: 7.9, time: 16, delayed: false },
  { distance: 14.2, time: 32, delayed: false },
];

// Route Performance Cards Data
const routePerformanceData = [
  { 
    routeId: "R-2024-001", 
    vehicleId: "EV-A123", 
    totalDistance: 45.8, 
    totalEnergy: 62.4, 
    totalSegments: 12, 
    avgSlopeCategory: "Moderate"
  },
  { 
    routeId: "R-2024-002", 
    vehicleId: "EV-B456", 
    totalDistance: 28.3, 
    totalEnergy: 38.7, 
    totalSegments: 8, 
    avgSlopeCategory: "Gentle"
  },
  { 
    routeId: "R-2024-003", 
    vehicleId: "ICE-C789", 
    totalDistance: 67.2, 
    totalEnergy: 94.1, 
    totalSegments: 18, 
    avgSlopeCategory: "Steep"
  },
  { 
    routeId: "R-2024-004", 
    vehicleId: "EV-D012", 
    totalDistance: 19.6, 
    totalEnergy: 24.3, 
    totalSegments: 6, 
    avgSlopeCategory: "Flat"
  },
];

// Segment-Level Details Data (matching PostgreSQL structure)
const segmentDetailsData = [
  { 
    routeId: "R-2024-001", 
    segment: "Seg-1", 
    origin: "Makati CBD", 
    destination: "BGC",
    distance: 4.2,
    elevGain: 15,
    elevLoss: 8,
    slopePercent: 2.1,
    steepnessCategory: "Gentle",
    energy: 5.8,
    roadType: "Urban",
    surfaceType: "Asphalt"
  },
  { 
    routeId: "R-2024-001", 
    segment: "Seg-2", 
    origin: "BGC", 
    destination: "Ortigas",
    distance: 6.8,
    elevGain: 45,
    elevLoss: 12,
    slopePercent: 4.8,
    steepnessCategory: "Moderate",
    energy: 9.2,
    roadType: "Highway",
    surfaceType: "Asphalt"
  },
  { 
    routeId: "R-2024-002", 
    segment: "Seg-1", 
    origin: "Quezon City", 
    destination: "Marikina",
    distance: 8.3,
    elevGain: 65,
    elevLoss: 22,
    slopePercent: 5.2,
    steepnessCategory: "Moderate",
    energy: 11.4,
    roadType: "Mixed",
    surfaceType: "Asphalt"
  },
  { 
    routeId: "R-2024-003", 
    segment: "Seg-1", 
    origin: "Manila", 
    destination: "Tagaytay",
    distance: 12.4,
    elevGain: 180,
    elevLoss: 45,
    slopePercent: 10.9,
    steepnessCategory: "Steep",
    energy: 18.7,
    roadType: "Provincial",
    surfaceType: "Concrete"
  },
  { 
    routeId: "R-2024-004", 
    segment: "Seg-1", 
    origin: "Pasig", 
    destination: "Mandaluyong",
    distance: 3.2,
    elevGain: 5,
    elevLoss: 8,
    slopePercent: 0.9,
    steepnessCategory: "Flat",
    energy: 4.1,
    roadType: "Urban",
    surfaceType: "Asphalt"
  },
];

export function RouteAnalysisPanel({ vehicleFilter = "all" }: { vehicleFilter?: string }) {
  const [analyticsData, setAnalyticsData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // Fetch route analysis analytics data
  useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await fetch('/analytics/route_analysis_analytics.json');
        if (!response.ok) throw new Error('Failed to load analytics');
        const data = await response.json();
        setAnalyticsData(data);
      } catch (error) {
        console.error('Error loading route analysis analytics:', error);
      } finally {
        setLoading(false);
      }
    };
    
    fetchData();
  }, []);

  // Pagination state for Route Performance
  const [routeCurrentPage, setRouteCurrentPage] = useState(1);
  const routesPerPage = 8;
  
  // Pagination state for Segment Details
  const [segmentCurrentPage, setSegmentCurrentPage] = useState(1);
  const segmentsPerPage = 25;
  
  // Search state
  const [routeSearch, setRouteSearch] = useState("");
  const [segmentSearch, setSegmentSearch] = useState("");
  
  // Filter state for routes
  const [routeVehicleFilter, setRouteVehicleFilter] = useState("all");
  const [routeSortBy, setRouteSortBy] = useState("routeId");
  
  // Filter state for segments
  const [segmentRouteFilter, setSegmentRouteFilter] = useState("all");
  const [segmentRoadTypeFilter, setSegmentRoadTypeFilter] = useState("all");
  const [segmentSteepnessFilter, setSegmentSteepnessFilter] = useState("all");
  
  // Sort state for segments
  const [segmentSortColumn, setSegmentSortColumn] = useState<string>("routeId");
  const [segmentSortDirection, setSegmentSortDirection] = useState<"asc" | "desc">("asc");
  
  // Mock expanded data for pagination (Generate more routes)
  const allRoutesData = useMemo(() => {
    const base = [...routePerformanceData];
    const expanded = [];
    for (let i = 0; i < 30; i++) {
      const template = base[i % base.length];
      expanded.push({
        ...template,
        routeId: `R-2024-${String(i + 1).padStart(3, '0')}`,
        vehicleId: i % 3 === 0 ? `EV-${String.fromCharCode(65 + (i % 26))}${String(100 + i).slice(-3)}` : `ICE-${String.fromCharCode(65 + (i % 26))}${String(100 + i).slice(-3)}`,
        totalDistance: (Math.random() * 50 + 10).toFixed(1),
        totalEnergy: (Math.random() * 70 + 20).toFixed(1),
      });
    }
    return expanded;
  }, []);
  
  // Mock expanded segment data
  const allSegmentsData = useMemo(() => {
    const base = [...segmentDetailsData];
    const expanded = [];
    for (let i = 0; i < 120; i++) {
      const template = base[i % base.length];
      expanded.push({
        ...template,
        routeId: `R-2024-${String((i % 30) + 1).padStart(3, '0')}`,
        segment: `Seg-${i + 1}`,
      });
    }
    return expanded;
  }, []);
  
  // Filter and search routes
  const filteredRoutes = useMemo(() => {
    return allRoutesData.filter(route => {
      const matchesSearch = route.routeId.toLowerCase().includes(routeSearch.toLowerCase()) ||
                          route.vehicleId.toLowerCase().includes(routeSearch.toLowerCase());
      const matchesVehicle = routeVehicleFilter === "all" || 
                           (routeVehicleFilter === "EV" && route.vehicleId.startsWith("EV")) ||
                           (routeVehicleFilter === "ICE" && route.vehicleId.startsWith("ICE"));
      return matchesSearch && matchesVehicle;
    }).sort((a, b) => {
      if (routeSortBy === "energy-high") return parseFloat(b.totalEnergy) - parseFloat(a.totalEnergy);
      if (routeSortBy === "energy-low") return parseFloat(a.totalEnergy) - parseFloat(b.totalEnergy);
      if (routeSortBy === "distance-high") return parseFloat(b.totalDistance) - parseFloat(a.totalDistance);
      if (routeSortBy === "distance-low") return parseFloat(a.totalDistance) - parseFloat(b.totalDistance);
      return a.routeId.localeCompare(b.routeId);
    });
  }, [allRoutesData, routeSearch, routeVehicleFilter, routeSortBy]);
  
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
      let aVal: any = a[segmentSortColumn as keyof typeof a];
      let bVal: any = b[segmentSortColumn as keyof typeof b];
      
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
              value={analyticsData?.summary?.total_routes?.toString() || "0"}
              icon={Route}
            />
            <MetricCard
              title="Average Distance"
              value={`${analyticsData?.summary?.avg_distance?.toFixed(1) || '0'} km`}
              icon={MapPin}
            />
            <MetricCard
              title="Avg Elevation Gain"
              value={`${analyticsData?.summary?.avg_elevation?.toFixed(0) || '0'} m`}
              icon={Mountain}
            />
            <MetricCard
              title="Avg Travel Time"
              value={`${analyticsData?.summary?.avg_time?.toFixed(1) || '0'} min`}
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
              Most routes are short & flat, but spikes in energy use appear in 
              medium-length steep routes (10-20km with 200m+ elevation).
            </p>
          </div>
          <div className="p-4 bg-success/10 border border-success/20 rounded-lg">
            <h4 className="font-semibold text-sm text-success mb-2">
              ✅ Optimization Opportunity
            </h4>
            <p className="text-sm text-muted-foreground">
              Routes in the 10-20km range show highest optimization potential 
              with 23% average energy savings possible.
            </p>
          </div>
          <div className="p-4 bg-warning/10 border border-warning/20 rounded-lg">
            <h4 className="font-semibold text-sm text-warning mb-2">
              ⚠️ Traffic Impact
            </h4>
            <p className="text-sm text-muted-foreground">
              15% of routes show significant delays, concentrated in 
              urban areas during peak hours.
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

        {/* Elevation vs Energy Scatter */}
        <Card>
          <CardHeader>
            <CardTitle>Elevation vs Energy Consumption</CardTitle>
            <CardDescription>
              Correlation between elevation gain and energy usage
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <ScatterChart data={elevationEnergyData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis 
                  dataKey="elevation" 
                  name="Elevation" 
                  unit="m"
                />
                <YAxis 
                  dataKey="energy" 
                  name="Energy" 
                  unit="kWh"
                />
                <ChartTooltip cursor={{ strokeDasharray: '3 3' }} />
                <Scatter
                  dataKey="energy" 
                  fill="hsl(var(--chart-2))"
                  opacity={0.7}
                />
              </ScatterChart>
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
                  dataKey="distance" 
                  name="Distance" 
                  unit="km"
                />
                <YAxis 
                  dataKey="time" 
                  name="Time" 
                  unit="min"
                />
                <ChartTooltip cursor={{ strokeDasharray: '3 3' }} />
                <Scatter
                  dataKey="time" 
                  fill="hsl(var(--chart-3))"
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
              <div className="lg:col-span-3">
                <RouteHeatmap />
              </div>

              {/* Top 10 Most Traveled Routes */}
              <div className="lg:col-span-2 space-y-4">
                <h3 className="text-base font-semibold text-foreground">Top 10 Most Traveled Routes</h3>
                <div className="space-y-3 max-h-[356px] overflow-y-auto pr-2 scrollbar-thin scrollbar-thumb-muted scrollbar-track-transparent">
                  {[
                    { rank: 1, route: "Makati CBD → BGC", count: 342, density: "high" },
                    { rank: 2, route: "Ortigas → QC", count: 298, density: "high" },
                    { rank: 3, route: "Manila → Pasig", count: 267, density: "high" },
                    { rank: 4, route: "BGC → Alabang", count: 234, density: "medium" },
                    { rank: 5, route: "QC → Marikina", count: 201, density: "medium" },
                    { rank: 6, route: "Pasay → Parañaque", count: 189, density: "medium" },
                    { rank: 7, route: "Mandaluyong → Pasig", count: 156, density: "medium" },
                    { rank: 8, route: "Cubao → Eastwood", count: 143, density: "low" },
                    { rank: 9, route: "Alabang → Laguna", count: 128, density: "low" },
                    { rank: 10, route: "BGC → Tagaytay", count: 115, density: "low" },
                  ].map((item) => (
                    <div 
                      key={item.rank} 
                      className="flex items-center justify-between p-3 rounded-lg bg-gradient-to-r from-muted/40 to-muted/20 hover:from-muted/60 hover:to-muted/40 transition-all cursor-pointer border border-border/50 hover:border-border"
                    >
                      <div className="flex items-center gap-3 flex-1 min-w-0">
                        <Badge 
                          variant="secondary" 
                          className="text-xs font-bold shrink-0 min-w-[36px] justify-center bg-primary/10 text-primary border border-primary/20"
                        >
                          #{item.rank}
                        </Badge>
                        <div className="flex-1 min-w-0">
                          <span className="text-sm font-medium truncate block">{item.route}</span>
                          <span className="text-xs text-muted-foreground">{item.count} trips</span>
                        </div>
                      </div>
                      <div 
                        className={`w-3 h-3 rounded-full shrink-0 shadow-lg ${
                          item.density === "high" 
                            ? "bg-destructive shadow-destructive/50" 
                            : item.density === "medium" 
                            ? "bg-warning shadow-warning/50" 
                            : "bg-success shadow-success/50"
                        }`}
                      />
                    </div>
                  ))}
                </div>
                <div className="mt-4 pt-4 border-t space-y-2">
                  <p className="text-xs font-semibold text-foreground">Density Legend:</p>
                  <div className="flex flex-wrap gap-3 text-xs">
                    <div className="flex items-center gap-1.5">
                      <div className="w-2.5 h-2.5 rounded-full bg-destructive shadow-sm"></div>
                      <span className="text-muted-foreground">High (200+)</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <div className="w-2.5 h-2.5 rounded-full bg-warning shadow-sm"></div>
                      <span className="text-muted-foreground">Medium (100-200)</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <div className="w-2.5 h-2.5 rounded-full bg-success shadow-sm"></div>
                      <span className="text-muted-foreground">Low (&lt;100)</span>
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
            <Select value={routeVehicleFilter} onValueChange={(value) => {
              setRouteVehicleFilter(value);
              setRouteCurrentPage(1);
            }}>
              <SelectTrigger className="w-full sm:w-[180px]">
                <SelectValue placeholder="Vehicle Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Vehicles</SelectItem>
                <SelectItem value="EV">EV Only</SelectItem>
                <SelectItem value="ICE">ICE Only</SelectItem>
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