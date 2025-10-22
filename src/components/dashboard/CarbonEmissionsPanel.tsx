import React, { useState, useEffect, useMemo } from "react";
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
  Info,
  CarIcon
} from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, ResponsiveContainer, Legend, PieChart, Pie, Cell } from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { MetricCard } from "./MetricCard";

interface CarbonEmissionsPanelProps {
  algorithmFilter?: string;
}

// Constants for calculations
const GLEC_STANDARD_KG_CO2_PER_KM = 0.231; // Philippines baseline for ICE
const KG_CO2_PER_TREE_ANNUAL = 22; // Annual CO2 absorption per tree
const GLEC_TARGET_KM_PER_KWH = 3.5; // GLEC Framework v3.1 - Minimum energy efficiency for electric vehicles

interface CarbonAnalyticsData {
  summary: {
    total_emissions_combined: number;
    total_emissions_ev: number;
    total_emissions_ice: number;
    pollution_prevented_kg: number;
    reduction_percentage: number;
    emissions_intensity_combined: number;
    emissions_intensity_ev: number;
    emissions_intensity_ice: number;
    glec_compliance_score_ev: number;
    glec_compliance_score_ice: number;
    glec_compliance_score_all: number;
    glec_compliance_score: number;
    pollution_prevented_ev_contextual: number;
    pollution_prevented_ice_contextual: number;
    ev_efficiency: number;
    ice_efficiency: number;
  };
  vehicle_emission_ranges: {
    ice_min_kg: number;
    ice_max_kg: number;
    ev_min_kg: number;
    ev_max_kg: number;
  };
  risk_band_thresholds: {
    high: number;
    medium: number;
    low: number;
  };
  monthly_trend: Array<{
    month: string;
    vehicle_type: string;
    emissions: number;
  }>;
  per_vehicle_data: Array<{
    vehicle_plate: string;
    total_distance: number;
    ice_emissions_kg: number;
    ev_emissions_kg: number;
    prevented_kg: number;
    trees_saved: number;
    risk_band: string;
    risk_band_ev: string;
    risk_band_ice: string;
    actual_vehicle_type: string;
  }>;
}

export function CarbonEmissionsPanel({ algorithmFilter = "ev" }: CarbonEmissionsPanelProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [sortField, setSortField] = useState<string>("");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");
  const [viewMode, setViewMode] = useState<"absolute" | "intensity">("absolute");
  const [baseline, setBaseline] = useState("industry");
  const [analyticsData, setAnalyticsData] = useState<CarbonAnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  
  // Pagination states for charts
  const [emissionsChartPage, setEmissionsChartPage] = useState(0);
  const [treesChartPage, setTreesChartPage] = useState(0);
  const [vehicleTablePage, setVehicleTablePage] = useState(0);
  
  const ITEMS_PER_PAGE = 7; // 7 months per page
  const VEHICLES_PER_PAGE = 10; // 10 vehicles per page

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
  const totalCO2e = useMemo(() => {
    if (!analyticsData?.summary) return 0;
    if (algorithmFilter === "ev") return analyticsData.summary.total_emissions_ev;
    if (algorithmFilter === "ice") return analyticsData.summary.total_emissions_ice;
    return analyticsData.summary.total_emissions_combined;
  }, [analyticsData, algorithmFilter]);
  const pollutionPrevented = analyticsData?.summary?.pollution_prevented_kg || 0;
  const pollutionPreventedEvContextual = analyticsData?.summary?.pollution_prevented_ev_contextual || 0;
  const pollutionPreventedIceContextual = analyticsData?.summary?.pollution_prevented_ice_contextual || 0;
  const reductionPercentage = analyticsData?.summary?.reduction_percentage || 0;
  const emissionsIntensity = (() => {
    if (algorithmFilter === "ev") {
      return analyticsData?.summary?.emissions_intensity_ev || 0;
    } else if (algorithmFilter === "ice") {
      return analyticsData?.summary?.emissions_intensity_ice || 0;
    } else {
      return analyticsData?.summary?.emissions_intensity_combined || 0;
    }
  })();
  const industryAvgIntensity = GLEC_STANDARD_KG_CO2_PER_KM; // Using GLEC standard as industry average
  const glecCompliance = (() => {
    if (algorithmFilter === "ev") {
      return analyticsData?.summary?.glec_compliance_score_ev || 0;
    } else if (algorithmFilter === "ice") {
      return analyticsData?.summary?.glec_compliance_score_ice || 0;
    } else {
      return analyticsData?.summary?.glec_compliance_score_all || 0;
    }
  })();

  // Derived data for charts and tables
  const filteredMonthlyTrend = useMemo(() => {
    if (!analyticsData?.monthly_trend) return [];
    if (algorithmFilter === "all") return analyticsData.monthly_trend;
    return analyticsData.monthly_trend.filter(item => item.vehicle_type.toLowerCase() === algorithmFilter);
  }, [analyticsData?.monthly_trend, algorithmFilter]);

  const unfilteredMonthlyEmissionsData = useMemo(() => {
    if (!analyticsData?.monthly_trend) return [];

    const groupedData = analyticsData.monthly_trend.reduce((acc, item) => {
      const existingMonth = acc.find(data => data.month === item.month);
      if (existingMonth) {
        if (item.vehicle_type === 'ev') {
          existingMonth.evCO2 += item.emissions;
        } else if (item.vehicle_type === 'ice') {
          existingMonth.iceCO2 += item.emissions;
        }
      } else {
        acc.push({
          month: item.month,
          evCO2: item.vehicle_type === 'ev' ? item.emissions : 0,
          iceCO2: item.vehicle_type === 'ice' ? item.emissions : 0,
        });
      }
      return acc;
    }, []);

    return groupedData.map(data => ({
      month: data.month,
      evCO2: data.evCO2,
      iceCO2: data.iceCO2,
      treeSavings: Math.max(0, Math.round((data.iceCO2 - data.evCO2) / KG_CO2_PER_TREE_ANNUAL)), // Ensure tree savings is not negative
    }));
  }, [analyticsData?.monthly_trend]);

  const monthlyEmissionsData = useMemo(() => {
    if (!filteredMonthlyTrend) return [];

    const groupedData = filteredMonthlyTrend.reduce((acc, item) => {
      const existingMonth = acc.find(data => data.month === item.month);
      if (existingMonth) {
        if (item.vehicle_type === 'ev') {
          existingMonth.evCO2 += item.emissions;
        } else if (item.vehicle_type === 'ice') {
          existingMonth.iceCO2 += item.emissions;
        }
      } else {
        acc.push({
          month: item.month,
          evCO2: item.vehicle_type === 'ev' ? item.emissions : 0,
          iceCO2: item.vehicle_type === 'ice' ? item.emissions : 0,
        });
      }
      return acc;
    }, []);

    // Merge with unfiltered tree savings
    return groupedData.map(data => {
      const unfilteredData = unfilteredMonthlyEmissionsData.find(d => d.month === data.month);
      return {
        ...data,
        treeSavings: unfilteredData?.treeSavings || 0,
      };
    });
  }, [filteredMonthlyTrend, unfilteredMonthlyEmissionsData]);

  // Use per_vehicle_data from analytics
  const vehicleTableData = useMemo(() => {
    if (!analyticsData?.per_vehicle_data) return [];
    
    return analyticsData.per_vehicle_data.map(item => ({
      plate: item.vehicle_plate,
      distance: item.total_distance, // Keep as number for proper sorting
      iceCO2: item.ice_emissions_kg,
      evCO2: item.ev_emissions_kg,
      prevented: item.prevented_kg,
      trees: item.trees_saved,
      riskBandEv: item.risk_band_ev,
      riskBandIce: item.risk_band_ice,
    }));
  }, [analyticsData?.per_vehicle_data]);

  const getComplianceLabel = (score: number) => {
    if (score >= 80) return { label: "Excellent", color: "text-success" };
    if (score >= 60) return { label: "Good", color: "text-success" };
    if (score >= 40) return { label: "Fair", color: "text-warning" };
    return { label: "Poor", color: "text-destructive" };
  };

  const getRiskColor = (riskBand: string, vehicleType?: string) => {
    let baseStyle = "";
    if (vehicleType === "EV") {
      baseStyle = "bg-blue-100 text-blue-800"; // Example: EV specific styling
    } else if (vehicleType === "ICE") {
      baseStyle = "bg-red-100 text-red-800"; // Example: ICE specific styling
    }

    switch (riskBand) {
      case "Low":
        return `${baseStyle} bg-green-100 text-green-800`;
      case "Medium":
        return `${baseStyle} bg-yellow-100 text-yellow-800`;
      case "High":
        return `${baseStyle} bg-red-100 text-red-800`;
      default:
        return `${baseStyle} bg-gray-100 text-gray-800`;
    }
  };

  const complianceInfo = getComplianceLabel(glecCompliance);

  // Filter and sort vehicle data
  const filteredData = vehicleTableData
    .filter(vehicle => 
      vehicle.plate.toLowerCase().includes(searchTerm.toLowerCase())
    )
    .sort((a, b) => {
      if (!sortField) return 0;
      const aValue = a[sortField as keyof typeof a];
      const bValue = b[sortField as keyof typeof b];
      const direction = sortDirection === "asc" ? 1 : -1;

      // Handle numerical sorting for distance, otherwise string sorting
      if (sortField === "distance") {
        return (aValue as number - (bValue as number)) * direction;
      } else if (typeof aValue === 'string' && typeof bValue === 'string') {
        return aValue.localeCompare(bValue) * direction;
      } else {
        return aValue < bValue ? -direction : aValue > bValue ? direction : 0;
      }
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
  
  // Paginated data for charts
  const paginatedEmissionsData = useMemo(() => {
    const start = emissionsChartPage * ITEMS_PER_PAGE;
    const end = start + ITEMS_PER_PAGE;
    return chartData.slice(start, end);
  }, [chartData, emissionsChartPage]);
  
  const paginatedTreesData = useMemo(() => {
    const start = treesChartPage * ITEMS_PER_PAGE;
    const end = start + ITEMS_PER_PAGE;
    return monthlyEmissionsData.slice(start, end);
  }, [monthlyEmissionsData, treesChartPage]);
  
  const paginatedVehicleData = useMemo(() => {
    const start = vehicleTablePage * VEHICLES_PER_PAGE;
    const end = start + VEHICLES_PER_PAGE;
    return filteredData.slice(start, end);
  }, [filteredData, vehicleTablePage]);
  
  const totalEmissionsPages = Math.ceil(chartData.length / ITEMS_PER_PAGE);
  const totalTreesPages = Math.ceil(monthlyEmissionsData.length / ITEMS_PER_PAGE);
  const totalVehiclePages = Math.ceil(filteredData.length / VEHICLES_PER_PAGE);

  const overallMaxTreeSavings = useMemo(() => {
    if (!monthlyEmissionsData || monthlyEmissionsData.length === 0) return 0;
    return Math.max(...monthlyEmissionsData.map(d => d.treeSavings));
  }, [monthlyEmissionsData]);

  const yAxisUpperBound = useMemo(() => {
    if (overallMaxTreeSavings === 0) return 25; // Ensure at least one tick if all values are 0
    return Math.ceil(overallMaxTreeSavings / 25) * 25;
  }, [overallMaxTreeSavings]);

  return (
    <TooltipProvider>
      <div className="space-y-6">
        {/* Controls */}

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
              {(() => {
                if (algorithmFilter === "ev") {
                  return <p>Total CO₂e for Electric Vehicles (EVs):<br />Calculated as the sum of energy consumption (kWh).</p>;
                } else if (algorithmFilter === "ice") {
                  return <p>Total CO₂e for Internal Combustion Engine (ICE) Vehicles:<br />Represents the direct CO₂e emissions from your ICE fleet.</p>;
                } else {
                  return <p>Total CO₂e for All Vehicles:<br />Represents the combined CO₂e emissions from both<br />Electric Vehicles (EVs) and Internal Combustion Engine (ICE)<br />vehicles in your fleet.</p>;
                }
              })()}
            </TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <div className="h-full">
                <MetricCard
                  title="Pollution Prevented"
                  value={(() => {
                    if (algorithmFilter === "ev") {
                      return `${pollutionPreventedEvContextual.toLocaleString()} kg`;
                    } else if (algorithmFilter === "ice") {
                      return `${pollutionPreventedIceContextual.toLocaleString()} kg`;
                    } else {
                      return `${pollutionPrevented.toLocaleString()} kg`;
                    }
                  })()}
                  subtitle={(() => {
                    if (algorithmFilter === "ev") {
                      return `EV baseline: ${GLEC_STANDARD_KG_CO2_PER_KM} kg CO₂e/km`;
                    } else if (algorithmFilter === "ice") {
                      return `ICE baseline: ${emissionsIntensity.toFixed(3)} kg CO₂e/km`;
                    } else {
                      return `vs. Gas Cars: ${reductionPercentage.toFixed(0)}% Less`;
                    }
                  })()}
                  icon={TrendingDown}
                />
              </div>
            </TooltipTrigger>
            <TooltipContent>
              {(() => {
                if (algorithmFilter === "ev") {
                  return <p>Pollution Prevented: Emissions saved by EV fleet compared to equivalent ICE vehicle travel (using Industry Avg baseline).</p>;
                } else if (algorithmFilter === "ice") {
                  return <p>Pollution Prevented: Potential emissions saved if ICE fleet travel was completed by equivalent EV vehicles (using Your ICE Fleet baseline).</p>;
                } else {
                  return <p>Pollution Prevented: ICE baseline − EV actual (never below 0).</p>;
                }
              })()}
            </TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <div className="h-full">
                <MetricCard
                  title="Emissions Intensity"
                  value={`${emissionsIntensity.toFixed(3)} kg CO₂e/km`}
                  subtitle={`${
                    emissionsIntensity < industryAvgIntensity ? "Current vs Industry: " : ""
                  }${Math.round(
                    (1 - emissionsIntensity / industryAvgIntensity) * 100
                  )}% better`}
                />
              </div>
            </TooltipTrigger>
            <TooltipContent className="w-80">
              <div className="space-y-2">
                {(() => {
                  if (algorithmFilter === "ev") {
                    return (
                      <>
                        <p>CO₂e emissions per km for Electric Vehicles.</p>
                      </>
                    );
                  } else if (algorithmFilter === "ice") {
                    return (
                      <>
                        <p>CO₂e emissions per km for Internal Combustion Engine vehicles.</p>
                      </>
                    );
                  } else {
                    return (
                      <>
                        <p>Average CO₂e emissions per km for the entire fleet (EV and ICE).</p>
                      </>
                    );
                  }
                })()}
              </div>
            </TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <div className="h-full">
                <MetricCard
                  title="GLEC Compliance"
                  value={`${glecCompliance.toFixed(3)}%`}
                  subtitle={complianceInfo.label}
                  icon={FileText}
                  changeType="positive"
                />
              </div>
            </TooltipTrigger>
            <TooltipContent>
              {(() => {
                if (algorithmFilter === "ev") {
                  return <p>GLEC Framework compliance based on emissions reporting standards for Electric Vehicles (EV).</p>;
                } else if (algorithmFilter === "ice") {
                  return <p>GLEC Framework compliance based on emissions reporting standards for Internal Combustion Engine (ICE) vehicles.</p>;
                } else {
                  return <p>GLEC Framework compliance based on emissions reporting standards for the entire fleet (EV and ICE).</p>;
                }
              })()}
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
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <span className="text-sm font-medium underline decoration-dotted cursor-help">0.089 kg CO₂/km</span>
                            </TooltipTrigger>
                            <TooltipContent>
                              <p>Your fleet's average CO₂ emissions per kilometer for Electric Vehicles.</p>
                            </TooltipContent>
                          </Tooltip>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-xs text-muted-foreground">ICE Average:</span>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <span className="text-sm font-medium underline decoration-dotted cursor-help">0.245 kg CO₂/km</span>
                            </TooltipTrigger>
                            <TooltipContent>
                              <p>Your fleet's average CO₂ emissions per kilometer for Internal Combustion Engine vehicles.</p>
                            </TooltipContent>
                          </Tooltip>
                        </div>
                        <div className="flex justify-between items-center pt-1 border-t">
                          <span className="text-xs text-muted-foreground">GLEC Standard:</span>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <span className="text-sm font-medium text-success underline decoration-dotted cursor-help">&lt; {GLEC_STANDARD_KG_CO2_PER_KM} kg CO₂/km</span>
                            </TooltipTrigger>
                            <TooltipContent>
                              <p>The GLEC Framework's recommended maximum CO₂ emissions per kilometer for compliance.</p>
                            </TooltipContent>
                          </Tooltip>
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
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <span className="text-sm font-medium underline decoration-dotted cursor-help">{analyticsData?.summary?.ev_efficiency?.toFixed(1)} km/kWh</span>
                            </TooltipTrigger>
                            <TooltipContent>
                              <p>Your fleet's average energy efficiency for Electric Vehicles (kilometers per kilowatt-hour).</p>
                            </TooltipContent>
                          </Tooltip>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-xs text-muted-foreground">ICE Average:</span>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <span className="text-sm font-medium underline decoration-dotted cursor-help">{analyticsData?.summary?.ice_efficiency?.toFixed(1)} km/L</span>
                            </TooltipTrigger>
                            <TooltipContent>
                              <p>Your fleet's average fuel efficiency for Internal Combustion Engine vehicles (kilometers per liter).</p>
                            </TooltipContent>
                          </Tooltip>
                        </div>
                        <div className="flex justify-between items-center pt-1 border-t">
                          <span className="text-xs text-muted-foreground">GLEC Target:</span>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <span className="text-sm font-medium text-success underline decoration-dotted cursor-help">&gt; {GLEC_TARGET_KM_PER_KWH} km/kWh</span>
                            </TooltipTrigger>
                            <TooltipContent>
                              <p>The GLEC Framework's minimum energy efficiency target for Electric Vehicles.</p>
                            </TooltipContent>
                          </Tooltip>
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
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <span className="text-sm font-medium cursor-help underline decoration-dotted">{emissionsIntensity.toFixed(3)} kg CO₂/km</span>
                            </TooltipTrigger>
                            <TooltipContent className="w-80">
                              <div className="space-y-2">
                                {(() => {
                                  if (algorithmFilter === "ev") {
                                    return (
                                      <>
                                        <h4 className="font-semibold">Your Fleet's Current EV Emissions Intensity</h4>
                                        <p className="text-sm text-muted-foreground">
                                          This value represents your fleet's actual average CO₂e emissions per kilometer for Electric Vehicles (EVs), calculated by dividing the total EV CO₂e emissions by the total distance traveled by your EV fleet over the selected period.
                                        </p>
                                      </>
                                    );
                                  } else if (algorithmFilter === "ice") {
                                    return (
                                      <>
                                        <h4 className="font-semibold">Your Fleet's Current ICE Emissions Intensity</h4>
                                        <p className="text-sm text-muted-foreground">
                                          This value represents your fleet's actual average CO₂e emissions per kilometer for Internal Combustion Engine (ICE) vehicles, calculated by dividing the total ICE CO₂e emissions by the total distance traveled by your ICE fleet over the selected period.
                                        </p>
                                      </>
                                    );
                                  } else {
                                    return (
                                      <>
                                        <h4 className="font-semibold">Your Fleet's Current Combined Emissions Intensity</h4>
                                        <p className="text-sm text-muted-foreground">
                                          This value represents your fleet's actual average CO₂e emissions per kilometer for all vehicles (EV and ICE), calculated by dividing the total combined CO₂e emissions by the total distance traveled by your entire fleet over the selected period.
                                        </p>
                                      </>
                                    );
                                  }
                                })()}
                              </div>
                            </TooltipContent>
                          </Tooltip>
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
                            <span className="text-xs font-medium text-success">{`${Math.round((1 - emissionsIntensity / industryAvgIntensity) * 100)}% Better`}</span>
                          </div>
                          <div className="w-full bg-muted rounded-full h-2">
                            <div className="bg-success rounded-full h-2" style={{ width: `${Math.round((1 - emissionsIntensity / industryAvgIntensity) * 100)}%` }}></div>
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
                  <div className="text-5xl font-bold text-success mt-2">{glecCompliance.toFixed(3)}%</div>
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
            <CardHeader className="pb-2 px-4 pt-4 relative">
              <CardTitle className="flex items-center gap-2">
                <CarIcon className="h-5 w-5 text-primary" />
                Carbon Emission Comparison: EV vs ICE
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Info className="h-4 w-4 text-muted-foreground cursor-help" />
                  </TooltipTrigger>
                  <TooltipContent className="max-w-xs">
                    <p>
                      {viewMode === "intensity"
                        ? "Carbon emissions are displayed in kilograms of CO₂ equivalent per kilometer (kg CO₂e/km)."
                        : "Carbon emissions are displayed in kilograms of CO₂ equivalent (kg CO₂e)."}
                    </p>
                  </TooltipContent>
                </Tooltip>
              </CardTitle>
              <CardDescription className="pb-4">
                Comparison of carbon emissions between EV and ICE vehicles over time.
              </CardDescription>
              <div className="absolute top-4 right-4 flex items-center gap-2">
                <Switch
                  id="view-mode"
                  checked={viewMode === "intensity"}
                  onCheckedChange={(checked) => setViewMode(checked ? "intensity" : "absolute")}
                />
                <Label htmlFor="view-mode" className="text-xs">
                  {viewMode === "intensity" ? "Per-km" : "Absolute"}
                </Label>
              </div>
            </CardHeader>
            <CardContent className="flex-1 p-0 pb-4">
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
                    data={paginatedEmissionsData} 
                    margin={{ top: 20, right: 30, left: 10, bottom: 5 }}
                  >
                    <CartesianGrid vertical={false} />
                    <XAxis 
                      dataKey="month" 
                      tick={{ fontSize: 13 }}
                    />
                    <YAxis 
                      tick={{ fontSize: 13 }}
                      tickLine={false}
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
              
              {/* Pagination for Emissions Chart */}
              <div className="flex items-center justify-end gap-2 px-4 pt-2">
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={() => setEmissionsChartPage(p => Math.max(0, p - 1))}
                  disabled={emissionsChartPage === 0}
                >
                  Previous
                </Button>
                <span className="text-sm text-muted-foreground">
                  Page {emissionsChartPage + 1} of {totalEmissionsPages}
                </span>
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={() => setEmissionsChartPage(p => Math.min(totalEmissionsPages - 1, p + 1))}
                  disabled={emissionsChartPage >= totalEmissionsPages - 1}
                >
                  Next
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Trees Offset */}
          <Card className="flex flex-col overflow-hidden">
            <CardHeader className="pb-2 px-4 pt-4">
              <CardTitle className="flex items-center gap-2">
              <TreePine className="h-5 w-5 text-primary" />
              Trees Saved (ICE vs EV)
              <Tooltip>
                <TooltipTrigger asChild>
                  <Info className="h-4 w-4 text-muted-foreground cursor-help" />
                </TooltipTrigger>
                <TooltipContent className="max-w-xs">
                  <p>
                    Trees Saved values are computed by taking the difference between ICE and EV emissions, dividing by 22 kg CO2 (annual absorption per tree), and then rounding to the nearest whole number.
                  </p>
                </TooltipContent>
              </Tooltip>
            </CardTitle>
            <CardDescription className="pb-4">
              Net equivalent number of trees saved by choosing EV over ICE vehicles.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex-1 p-0 pb-4">
            <ChartContainer
              config={{
                treeSavings: {
                  label: "Tree Savings",
                  color: "hsl(var(--chart-2))", // Use a single color for net savings
                },
              }}
              className="h-[420px] w-full"
            >
              <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={paginatedTreesData}
                    margin={{
                      top: 20, right: 30, left: 10, bottom: 5
                    }}
                  >
                    <XAxis
                      dataKey="month"
                      tick={{ fontSize: 13 }}
                    />
                    <YAxis
                      tick={{ fontSize: 13 }}
                      tickLine={false}
                      domain={[0, yAxisUpperBound]} // Ensure y-axis starts at 0 and extends beyond max value
                      tickCount={yAxisUpperBound / 25 + 1} // Consistent increments of 25
                      interval="preserveStartEnd"
                    />
                    <CartesianGrid vertical={false} />
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <Legend 
                      verticalAlign="bottom"
                      height={36}
                      iconType="square"
                      iconSize={12}
                      wrapperStyle={{ paddingTop: '15px', fontSize: '13px' }}
                    />
                    <Bar dataKey="treeSavings" fill="var(--color-treeSavings)" radius={4} name="Tree Savings" maxBarSize={40} />
                  </BarChart>
                </ResponsiveContainer>
              </ChartContainer>
              
              {/* Pagination for Trees Chart */}
              <div className="flex items-center justify-end gap-2 px-4 pt-2">
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={() => setTreesChartPage(p => Math.max(0, p - 1))}
                  disabled={treesChartPage === 0}
                >
                  Previous
                </Button>
                <span className="text-sm text-muted-foreground">
                  Page {treesChartPage + 1} of {totalTreesPages}
                </span>
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={() => setTreesChartPage(p => Math.min(totalTreesPages - 1, p + 1))}
                  disabled={treesChartPage >= totalTreesPages - 1}
                >
                  Next
                </Button>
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
                          <h4 className="font-semibold mb-2 text-sm">Emission Risk Bands</h4>
                          <div className="space-y-2">
                            <div className="flex items-center justify-between gap-4 p-2 bg-red-100/50 rounded border border-red-200/50">
                              <div className="flex items-center gap-2">
                                <div className="w-2.5 h-2.5 bg-red-500 rounded"></div>
                                <span className="text-xs">High Risk</span>
                              </div>
                              <span className="text-xs text-muted-foreground">&gt; 0.25 kg/km</span>
                            </div>
                            <div className="flex items-center justify-between gap-4 p-2 bg-yellow-100/50 rounded border border-yellow-200/50">
                              <div className="flex items-center gap-2">
                                <div className="w-2.5 h-2.5 bg-yellow-500 rounded"></div>
                                <span className="text-xs">Medium Risk</span>
                              </div>
                              <span className="text-xs text-muted-foreground">0.15 - 0.25 kg/km</span>
                            </div>
                            <div className="flex items-center justify-between gap-4 p-2 bg-green-100/50 rounded border border-green-200/50">
                              <div className="flex items-center gap-2">
                                <div className="w-2.5 h-2.5 bg-green-500 rounded"></div>
                                <span className="text-xs">Low Risk</span>
                              </div>
                              <span className="text-xs text-muted-foreground">&lt; 0.15 kg/km</span>
                            </div>
                          </div>
                        </div>
                        <div className="text-xs text-muted-foreground pt-2 border-t">
                          * Formula for Risk Band EV: EV CO₂e (kg) / Distance (km)
                          <br />
                          * Formula for Risk Band ICE: ICE CO₂e (kg) / Distance (km)
                          <br />
                          * Emissions intensity per kilometer. Risk bands based on comparison to 0.231 kg CO₂/km industry standard (Philippines logistics sector).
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
                  placeholder="Search by plate..."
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
                    <TableHead className="text-[hsl(var(--chart-1))]">ICE CO₂e (kg)</TableHead>
                    <TableHead className="text-success">EV CO₂e (kg)</TableHead>
                    <TableHead>Prevented (kg)</TableHead>
                    <TableHead>Trees (est.)</TableHead>
                      <TableHead>Risk Band (EV)</TableHead>
                      <TableHead>Risk Band (ICE)</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginatedVehicleData.map((vehicle) => (
                    <TableRow key={vehicle.plate}>
                      <TableCell className="font-medium">{vehicle.plate}</TableCell>
                      <TableCell>{vehicle.distance.toFixed(3)} km</TableCell>
                      <TableCell className="font-semibold" style={{ color: 'hsl(var(--chart-1))' }}>
                        {typeof vehicle.iceCO2 === 'number' ? vehicle.iceCO2.toFixed(3) : vehicle.iceCO2}
                      </TableCell>
                      <TableCell className="text-success font-semibold">
                        {typeof vehicle.evCO2 === 'number' ? vehicle.evCO2.toFixed(3) : vehicle.evCO2}
                      </TableCell>
                      <TableCell className="text-success font-semibold">
                        {typeof vehicle.prevented === 'number' ? vehicle.prevented.toFixed(3) : vehicle.prevented}
                      </TableCell>
                      <TableCell>{vehicle.trees}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className={getRiskColor(vehicle.riskBandEv, "EV")}>
                          {vehicle.riskBandEv}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className={getRiskColor(vehicle.riskBandIce, "ICE")}>
                          {vehicle.riskBandIce}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            
            <div className="flex items-center justify-between mt-4">
              <div className="text-sm text-muted-foreground">
                Showing {vehicleTablePage * VEHICLES_PER_PAGE + 1}-{Math.min((vehicleTablePage + 1) * VEHICLES_PER_PAGE, filteredData.length)} of {filteredData.length} vehicles
              </div>
              <div className="flex items-center gap-2">
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={() => setVehicleTablePage(p => Math.max(0, p - 1))}
                  disabled={vehicleTablePage === 0}
                >
                  Previous
                </Button>
                <span className="text-sm text-muted-foreground">
                  Page {vehicleTablePage + 1} of {totalVehiclePages}
                </span>
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={() => setVehicleTablePage(p => Math.min(totalVehiclePages - 1, p + 1))}
                  disabled={vehicleTablePage >= totalVehiclePages - 1}
                >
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