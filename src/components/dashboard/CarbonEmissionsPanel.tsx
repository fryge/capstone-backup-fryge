import React, { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import GaugeChart from 'react-gauge-chart';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { 
  Leaf, 
  Zap, 
  TrendingDown, 
  Gauge, 
  TreePine, 
  FileText, 
  Search, 
  ArrowUpDown,
  Info
} from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, ResponsiveContainer, Legend, PieChart, Pie, Cell } from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { MetricCard } from "./MetricCard";

interface CarbonEmissionsPanelProps {
  vehicleFilter?: string;
}

// Mock data for demonstration
const monthlyEmissionsData = [
  { month: "Jan", evCO2: 10, iceCO2: 40, evTrees: 5, iceTrees: 20 },
  { month: "Feb", evCO2: 9, iceCO2: 38, evTrees: 5, iceTrees: 19 },
  { month: "Mar", evCO2: 8, iceCO2: 35, evTrees: 5, iceTrees: 19 },
  { month: "Apr", evCO2: 7, iceCO2: 33, evTrees: 6, iceTrees: 21 },
];

// Aggregated vehicle data (per dataset, not per day)
// Updated with Philippines standards: 0.231 kg CO₂e/km baseline, 0.7 kg CO₂e/kWh grid factor
// Formula: Pollution Prevented = (Distance × 0.231) - (Energy_kWh × 0.7)
const vehicleData = [
  { plate: "EH7152", distance: 1450, iceCO2: 334950, evCO2: 101500, prevented: 233450, trees: 11, riskBand: "Low" },
  { plate: "NH1234", distance: 1880, iceCO2: 434280, evCO2: 131600, prevented: 302680, trees: 14, riskBand: "Medium" },
  { plate: "EB1283", distance: 870, iceCO2: 200970, evCO2: 60900, prevented: 140070, trees: 6, riskBand: "Low" },
  { plate: "AD1230", distance: 1140, iceCO2: 263340, evCO2: 79800, prevented: 183540, trees: 8, riskBand: "Medium" },
  { plate: "JK1010", distance: 960, iceCO2: 221760, evCO2: 67200, prevented: 154560, trees: 7, riskBand: "Low" },
  { plate: "RE4045", distance: 1230, iceCO2: 284130, evCO2: 86100, prevented: 198030, trees: 9, riskBand: "High" },
];

const getRiskColor = (risk: string) => {
  switch (risk.toLowerCase()) {
    case "high": return "text-destructive";
    case "medium": return "text-warning";
    case "low": return "text-success";
    default: return "text-muted-foreground";
  }
};

export function CarbonEmissionsPanel({ vehicleFilter = "all" }: CarbonEmissionsPanelProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [sortField, setSortField] = useState<string>("");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");
  const [viewMode, setViewMode] = useState<"absolute" | "intensity">("absolute");
  const [baseline, setBaseline] = useState("industry");
  const [analyticsData, setAnalyticsData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // Fetch carbon emissions analytics data
  useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await fetch('/analytics/carbon_emissions_analytics.json');
        if (!response.ok) throw new Error('Failed to load analytics');
        const data = await response.json();
        setAnalyticsData(data);
      } catch (error) {
        console.error('Error loading carbon emissions analytics:', error);
      } finally {
        setLoading(false);
      }
    };
    
    fetchData();
  }, []);

  // Calculate totals from analytics data or use defaults
  const totalCO2e = analyticsData?.summary?.total_emissions_ev || 1739;
  const pollutionPrevented = analyticsData?.summary?.emissions_prevented || 1512;
  const emissionsIntensity = analyticsData?.summary?.emissions_intensity || 0.112;
  const industryAvgIntensity = 0.231;
  const glecCompliance = analyticsData?.glec_compliance?.overall_score || 94;

  const getComplianceLabel = (score: number) => {
    if (score >= 90) return { label: "Excellent", color: "text-success" };
    if (score >= 75) return { label: "Good", color: "text-success" };
    if (score >= 60) return { label: "Fair", color: "text-warning" };
    return { label: "Poor", color: "text-destructive" };
  };

  const complianceInfo = getComplianceLabel(glecCompliance);

  // Filter and sort vehicle data
  const filteredData = vehicleData
    .filter(vehicle => 
      vehicle.plate.toLowerCase().includes(searchTerm.toLowerCase())
    )
    .sort((a, b) => {
      if (!sortField) return 0;
      const aValue = a[sortField as keyof typeof a];
      const bValue = b[sortField as keyof typeof b];
      const direction = sortDirection === "asc" ? 1 : -1;
      return aValue < bValue ? -direction : aValue > bValue ? direction : 0;
    });

  const handleSort = (field: string) => {
    if (sortField === field) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortDirection("asc");
    }
  };

  const chartData = viewMode === "absolute" ? monthlyEmissionsData : 
    monthlyEmissionsData.map(d => ({
      ...d,
      evCO2: d.evCO2 / 100, // Convert to per-km intensity
      iceCO2: d.iceCO2 / 100
    }));

  const treesData = monthlyEmissionsData.map(d => ({
    month: d.month,
    trees: d.evTrees + d.iceTrees
  }));

  return (
    <TooltipProvider>
      <div className="space-y-6">
        {/* Controls */}
        <div className="flex flex-wrap gap-4 p-4 bg-muted/30 rounded-lg border">
          <div className="flex items-center gap-2">
            <Label htmlFor="baseline" className="text-sm font-medium">Baseline:</Label>
            <Select value={baseline} onValueChange={setBaseline}>
              <SelectTrigger className="w-[140px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="industry">Industry Avg</SelectItem>
                <SelectItem value="fleet">Your ICE Fleet</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Tooltip>
            <TooltipTrigger asChild>
              <div className="flex items-center gap-2 text-xs text-muted-foreground cursor-help">
                <Info className="h-3.5 w-3.5" />
                <span>Grid EF: <strong>0.7 kg CO₂e/kWh</strong></span>
              </div>
            </TooltipTrigger>
            <TooltipContent className="max-w-xs">
              <p className="text-xs">Philippines National Grid Standard - Used to convert EV energy (kWh) to CO₂ equivalent</p>
            </TooltipContent>
          </Tooltip>
        </div>

        {/* KPI Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Tooltip>
            <TooltipTrigger asChild>
              <div className="h-full">
                <MetricCard
                  title="Total CO₂e"
                  value={`${totalCO2e.toLocaleString()} kg`}
                  icon={Leaf}
                />
              </div>
            </TooltipTrigger>
            <TooltipContent>
              <p>EV CO₂e (grid-adjusted): Σ(kWh × grid emissions factor).</p>
            </TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <div className="h-full">
                <MetricCard
                  title="Pollution Prevented"
                  value={`${pollutionPrevented.toLocaleString()} kg`}
                  subtitle="vs. Gas Cars: 74% Less"
                  icon={TrendingDown}
                />
              </div>
            </TooltipTrigger>
            <TooltipContent>
              <p>Pollution Prevented: ICE baseline − EV actual (never below 0).</p>
            </TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <div className="h-full">
                <MetricCard
                  title="Emissions Intensity"
                  value={`${emissionsIntensity} kg CO₂e/km`}
                  subtitle={`Current vs Industry: ${Math.round((1 - emissionsIntensity/industryAvgIntensity) * 100)}% better`}
                  icon={Gauge}
                  change="-8.3% vs industry avg"
                  changeType="positive"
                />
              </div>
            </TooltipTrigger>
            <TooltipContent>
              <p>Emissions Intensity: Total CO₂e ÷ Total km.</p>
            </TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <div className="h-full">
                <MetricCard
                  title="GLEC Compliance"
                  value={`${glecCompliance}%`}
                  subtitle={complianceInfo.label}
                  icon={FileText}
                  change="Excellent rating"
                  changeType="positive"
                />
              </div>
            </TooltipTrigger>
            <TooltipContent>
              <p>GLEC Framework compliance based on emissions reporting standards.</p>
            </TooltipContent>
          </Tooltip>
        </div>


        {/* GLEC Framework Panel - Redesigned with 2-Column Layout */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-primary" />
              GLEC Framework Compliance Metrics
            </CardTitle>
            <CardDescription>
              Comprehensive emissions tracking and reporting standards aligned with GLEC (Global Logistics Emissions Council) framework
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* LEFT: Metrics Grid */}
              <div className="space-y-4">
                {/* Emissions */}
                <Card className="p-4 bg-gradient-to-br from-green-50/50 to-blue-50/50 dark:from-green-950/20 dark:to-blue-950/20">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <Leaf className="h-4 w-4 text-success" />
                        <h4 className="font-semibold text-sm">Emissions</h4>
                      </div>
                      <div className="space-y-1">
                        <div className="flex justify-between items-center">
                          <span className="text-xs text-muted-foreground">EV Average:</span>
                          <span className="text-sm font-medium">0.089 kg CO₂/km</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-xs text-muted-foreground">ICE Average:</span>
                          <span className="text-sm font-medium">0.245 kg CO₂/km</span>
                        </div>
                        <div className="flex justify-between items-center pt-1 border-t">
                          <span className="text-xs text-muted-foreground">GLEC Standard:</span>
                          <span className="text-sm font-medium text-success">&lt; 0.5 kg CO₂/km</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </Card>

                {/* Energy Efficiency */}
                <Card className="p-4 bg-gradient-to-br from-blue-50/50 to-purple-50/50 dark:from-blue-950/20 dark:to-purple-950/20">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <Zap className="h-4 w-4 text-primary" />
                        <h4 className="font-semibold text-sm">Energy Efficiency</h4>
                      </div>
                      <div className="space-y-1">
                        <div className="flex justify-between items-center">
                          <span className="text-xs text-muted-foreground">EV Average:</span>
                          <span className="text-sm font-medium">4.2 km/kWh</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-xs text-muted-foreground">ICE Average:</span>
                          <span className="text-sm font-medium">12.5 km/L</span>
                        </div>
                        <div className="flex justify-between items-center pt-1 border-t">
                          <span className="text-xs text-muted-foreground">GLEC Target:</span>
                          <span className="text-sm font-medium text-success">&gt; 3.5 km/kWh</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </Card>

                {/* Emission Intensity */}
                <Card className="p-4 bg-gradient-to-br from-orange-50/50 to-yellow-50/50 dark:from-orange-950/20 dark:to-yellow-950/20">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <Gauge className="h-4 w-4 text-warning" />
                        <h4 className="font-semibold text-sm">Emission Intensity</h4>
                      </div>
                      <div className="space-y-2">
                        <div className="flex justify-between items-center">
                          <span className="text-xs text-muted-foreground">Current:</span>
                          <span className="text-sm font-medium">{emissionsIntensity.toFixed(3)} kg CO₂/km</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-xs text-muted-foreground">Industry Avg:</span>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <span className="text-sm font-medium cursor-help underline decoration-dotted">0.231 kg CO₂/km</span>
                            </TooltipTrigger>
                            <TooltipContent className="w-80">
                              <div className="space-y-2">
                                <h4 className="font-semibold">Philippines Industry Standard</h4>
                                <p className="text-sm text-muted-foreground">
                                  Based on the average emissions intensity for the logistics sector in the Philippines, considering the local energy mix and transportation standards.
                                </p>
                              </div>
                            </TooltipContent>
                          </Tooltip>
                        </div>
                        <div className="pt-2 border-t">
                          <div className="flex justify-between items-center mb-1">
                            <span className="text-xs font-medium text-success">51.5% Better</span>
                          </div>
                          <div className="w-full bg-muted rounded-full h-2">
                            <div className="bg-success rounded-full h-2" style={{ width: '51.5%' }}></div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </Card>
              </div>

              {/* RIGHT: Gauge Card */}
              <Card className="flex items-center justify-center p-8 bg-gradient-to-br from-blue-50/50 to-slate-50/50 dark:from-blue-950/20 dark:to-slate-950/20">
                <div className="text-center w-full">
                  <p className="text-sm text-muted-foreground mb-4">GLEC COMPLIANCE</p>
                  <GaugeChart
                    id="glec-gauge"
                    nrOfLevels={3}
                    colors={["#1e3a8a", "#eab308", "#22c55e"]}
                    arcWidth={0.3}
                    percent={glecCompliance / 100}
                    hideText={true}
                    arcPadding={0.02}
                    cornerRadius={3}
                    needleColor="#475569"
                    needleBaseColor="#475569"
                    style={{ width: '100%', maxWidth: '300px', margin: '0 auto' }}
                  />
                  <div className="text-5xl font-bold text-success mt-2">{glecCompliance}%</div>
                  <div className="inline-block px-4 py-2 mt-3 rounded-full bg-success/20 text-success text-lg font-bold">
                    {complianceInfo.label}
                  </div>
                </div>
              </Card>
            </div>
          </CardContent>
        </Card>

        {/* Charts - Optimized for Space */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* EV vs ICE Comparison */}
          <Card className="flex flex-col overflow-hidden">
            <CardHeader className="pb-2 px-4 pt-4">
              <CardTitle className="flex items-center justify-between text-base">
                <span>Carbon Emission Comparison: EV vs ICE</span>
                <div className="flex items-center gap-2">
                  <Switch
                    id="view-mode"
                    checked={viewMode === "intensity"}
                    onCheckedChange={(checked) => setViewMode(checked ? "intensity" : "absolute")}
                  />
                  <Label htmlFor="view-mode" className="text-xs">
                    {viewMode === "intensity" ? "Per-km" : "Absolute"}
                  </Label>
                </div>
              </CardTitle>
            </CardHeader>
            <CardContent className="flex-1 p-0">
              <ChartContainer
                config={{
                  evCO2: {
                    label: "EV CO₂e",
                    color: "hsl(var(--success))",
                  },
                  iceCO2: {
                    label: "ICE CO₂e", 
                    color: "hsl(var(--primary))",
                  },
                }}
                className="h-[420px] w-full"
              >
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart 
                    data={chartData} 
                    margin={{ top: 20, right: 30, left: 10, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                    <XAxis 
                      dataKey="month" 
                      tick={{ fontSize: 13 }}
                      tickLine={false}
                    />
                    <YAxis 
                      tick={{ fontSize: 13 }}
                      tickLine={false}
                      axisLine={false}
                    />
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <Legend 
                      verticalAlign="bottom"
                      height={36}
                      iconType="square"
                      iconSize={12}
                      wrapperStyle={{ paddingTop: '15px', fontSize: '13px' }}
                    />
                    <Bar 
                      dataKey="evCO2" 
                      fill="hsl(var(--success))" 
                      name="EV" 
                      radius={[6, 6, 0, 0]}
                      maxBarSize={60}
                    />
                    <Bar 
                      dataKey="iceCO2" 
                      fill="hsl(var(--primary))" 
                      name="ICE" 
                      radius={[6, 6, 0, 0]}
                      maxBarSize={60}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </ChartContainer>
            </CardContent>
          </Card>

          {/* Trees Offset */}
          <Card className="flex flex-col overflow-hidden">
            <CardHeader className="pb-2 px-4 pt-4">
              <CardTitle className="text-base">Trees Saved</CardTitle>
            </CardHeader>
            <CardContent className="flex-1 p-0">
              <ChartContainer
                config={{
                  trees: {
                    label: "Trees Required",
                    color: "hsl(var(--success))",
                  },
                }}
                className="h-[380px] w-full"
              >
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart 
                    data={treesData} 
                    margin={{ top: 20, right: 30, left: 10, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                    <XAxis 
                      dataKey="month" 
                      tick={{ fontSize: 13 }}
                      tickLine={false}
                    />
                    <YAxis 
                      tick={{ fontSize: 13 }}
                      tickLine={false}
                      axisLine={false}
                    />
                    <ChartTooltip 
                      content={<ChartTooltipContent />}
                      labelFormatter={(label) => `${label}`}
                    />
                    <Bar 
                      dataKey="trees" 
                      fill="hsl(var(--success))" 
                      radius={[6, 6, 0, 0]}
                      maxBarSize={60}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </ChartContainer>
              <div className="px-4 pb-3 pt-2">
                <div className="flex items-start gap-2 p-2 bg-muted/30 rounded text-xs text-muted-foreground">
                  <Info className="h-3 w-3 mt-0.5 shrink-0" />
                  <span>Assumes 22 kg CO₂e annual absorption per tree (configurable)</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Per-Vehicle Table */}
        <Card>
          <CardHeader>
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1">
                <CardTitle className="flex items-center gap-2 mb-2">
                  <span>Per-Vehicle Emissions Data</span>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Info className="h-4 w-4 text-muted-foreground cursor-help" />
                    </TooltipTrigger>
                    <TooltipContent className="max-w-md" side="bottom">
                      <div className="space-y-4">
                        <div>
                          <h4 className="font-semibold mb-2 text-sm">Vehicle Emissions Legend</h4>
                          <div className="space-y-2">
                            <div className="flex items-center justify-between gap-4 p-2 bg-[hsl(var(--chart-1))]/10 rounded border border-[hsl(var(--chart-1))]/20">
                              <div className="flex items-center gap-2">
                                <div className="w-3 h-3 bg-[hsl(var(--chart-1))] rounded"></div>
                                <span className="text-xs font-medium">ICE Emissions</span>
                              </div>
                              <span className="text-xs text-muted-foreground">16,704 - 36,096g CO₂e</span>
                            </div>
                            <div className="flex items-center justify-between gap-4 p-2 bg-success/10 rounded border border-success/20">
                              <div className="flex items-center gap-2">
                                <div className="w-3 h-3 bg-success rounded"></div>
                                <span className="text-xs font-medium">EV Emissions</span>
                              </div>
                              <span className="text-xs text-muted-foreground">4,350 - 9,400g CO₂e</span>
                            </div>
                          </div>
                        </div>
                        <div>
                          <h4 className="font-semibold mb-2 text-sm">Emission Risk Bands</h4>
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between gap-4">
                              <div className="flex items-center gap-2">
                                <div className="w-2.5 h-2.5 bg-destructive rounded"></div>
                                <span className="text-xs">High Risk</span>
                              </div>
                              <span className="text-xs text-muted-foreground">&gt; 25,000g</span>
                            </div>
                            <div className="flex items-center justify-between gap-4">
                              <div className="flex items-center gap-2">
                                <div className="w-2.5 h-2.5 bg-warning rounded"></div>
                                <span className="text-xs">Medium Risk</span>
                              </div>
                              <span className="text-xs text-muted-foreground">15,000 - 25,000g</span>
                            </div>
                            <div className="flex items-center justify-between gap-4">
                              <div className="flex items-center gap-2">
                                <div className="w-2.5 h-2.5 bg-success rounded"></div>
                                <span className="text-xs">Low Risk</span>
                              </div>
                              <span className="text-xs text-muted-foreground">&lt; 15,000g</span>
                            </div>
                          </div>
                        </div>
                        <div className="text-xs text-muted-foreground pt-2 border-t">
                          * Emissions per trip. Risk bands based on distance and vehicle efficiency.
                        </div>
                      </div>
                    </TooltipContent>
                  </Tooltip>
                </CardTitle>
                <CardDescription>
                  Detailed emissions data for individual vehicles with sorting and search capabilities
                </CardDescription>
              </div>
              <div className="relative w-64">
                <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search by plate or date..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-8"
                />
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="rounded-md border overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>
                      <Button variant="ghost" size="sm" onClick={() => handleSort("plate")} className="h-auto p-0 font-semibold">
                        Plate No.
                        <ArrowUpDown className="ml-1 h-3 w-3" />
                      </Button>
                    </TableHead>
                    <TableHead>
                      <Button variant="ghost" size="sm" onClick={() => handleSort("distance")} className="h-auto p-0 font-semibold">
                        Distance (km)
                        <ArrowUpDown className="ml-1 h-3 w-3" />
                      </Button>
                    </TableHead>
                    <TableHead className="text-[hsl(var(--chart-1))]">ICE CO₂e (g)</TableHead>
                    <TableHead className="text-success">EV CO₂e (g)</TableHead>
                    <TableHead>Prevented (g)</TableHead>
                    <TableHead>Trees (est.)</TableHead>
                    <TableHead>Risk Band</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredData.map((vehicle) => (
                    <TableRow key={vehicle.plate}>
                      <TableCell className="font-medium">{vehicle.plate}</TableCell>
                      <TableCell>{vehicle.distance} km</TableCell>
                      <TableCell className="font-semibold" style={{ color: 'hsl(var(--chart-1))' }}>
                        {vehicle.iceCO2.toLocaleString()}
                      </TableCell>
                      <TableCell className="text-success font-semibold">
                        {vehicle.evCO2.toLocaleString()}
                      </TableCell>
                      <TableCell className="text-success font-semibold">
                        {vehicle.prevented.toLocaleString()}
                      </TableCell>
                      <TableCell>{vehicle.trees}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className={getRiskColor(vehicle.riskBand)}>
                          {vehicle.riskBand}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            
            <div className="flex items-center justify-between mt-4">
              <div className="text-sm text-muted-foreground">
                Showing {filteredData.length} of {vehicleData.length} vehicles
              </div>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" disabled>
                  Previous
                </Button>
                <Button variant="outline" size="sm" disabled>
                  Next
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </TooltipProvider>
  );
}