import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Calendar, Download, Search, Leaf, TrendingDown, Gauge, TreePine, Info } from "lucide-react";
import { StatCard } from "@/components/ui/stat-card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { DateRangeDialog } from "@/components/dialogs/DateRangeDialog";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Legend, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";
import { Tooltip as RechartsTooltip } from "recharts";
import { Tooltip, TooltipProvider, TooltipTrigger, TooltipContent } from "@/components/ui/tooltip";
import GaugeChart from 'react-gauge-chart';

const emissionComparison = [
  { month: "Jan", ICE: 8500, EV: 2200 },
  { month: "Feb", ICE: 9200, EV: 2400 },
  { month: "Mar", ICE: 8800, EV: 2100 },
  { month: "Apr", ICE: 9500, EV: 2600 },
];

const treesSaved = [
  { month: "Jan", trees: 24 },
  { month: "Feb", trees: 28 },
  { month: "Mar", trees: 26 },
  { month: "Apr", trees: 31 },
];

const vehicleEmissions = [
  { plateNo: "ABC-1234", distance: 450, iceCO2: 28500, evCO2: 7650, prevented: 20850, trees: 8.5, riskBand: "Low" },
  { plateNo: "DEF-5678", distance: 380, iceCO2: 24080, evCO2: 6460, prevented: 17620, trees: 7.2, riskBand: "Low" },
  { plateNo: "GHI-9012", distance: 520, iceCO2: 32960, evCO2: 8840, prevented: 24120, trees: 9.8, riskBand: "Medium" },
  { plateNo: "JKL-3456", distance: 290, iceCO2: 18380, evCO2: 4930, prevented: 13450, trees: 5.5, riskBand: "Low" },
  { plateNo: "MNO-7890", distance: 610, iceCO2: 38640, evCO2: 10370, prevented: 28270, trees: 11.5, riskBand: "Medium" },
  { plateNo: "PQR-2345", distance: 340, iceCO2: 21540, evCO2: 5780, prevented: 15760, trees: 6.4, riskBand: "Low" },
];

const glecCompliance = [
  { name: "Compliant", value: 94, color: "hsl(var(--success))" },
  { name: "Gap", value: 6, color: "hsl(var(--destructive))" },
];

export default function CarbonEmissions() {
  const [searchQuery, setSearchQuery] = useState("");
  const [dateRangeOpen, setDateRangeOpen] = useState(false);
  const [dateRange, setDateRange] = useState("Last 30 days");

  const getRiskBadgeVariant = (risk: string) => {
    switch (risk) {
      case "Low":
        return "default";
      case "Medium":
        return "secondary";
      case "High":
        return "destructive";
      default:
        return "default";
    }
  };

  const filteredVehicles = vehicleEmissions.filter((vehicle) =>
    vehicle.plateNo.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="flex-1 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Carbon Emissions</h1>
          <p className="text-muted-foreground">Track and analyze your fleet's environmental impact</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setDateRangeOpen(true)} size="sm">
            <Calendar className="mr-2 h-4 w-4" />
            {dateRange}
          </Button>
          <Button size="sm">
            <Download className="mr-2 h-4 w-4" />
            Export Report
          </Button>
        </div>
      </div>

      {/* Summary Metrics */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total CO₂e"
          value="167.8 kg"
          subtitle="This period"
          icon={<Leaf className="h-6 w-6" />}
          trend="down"
          trendValue="↓ 18% vs last period"
          variant="success"
        />
        <StatCard
          title="Pollution Prevented"
          value="120.4 kg"
          subtitle="vs Gas Cars: 74% Less"
          icon={<TrendingDown className="h-6 w-6" />}
          trend="up"
          trendValue="↑ 12% improvement"
          variant="success"
        />
        <StatCard
          title="Emission Intensity"
          value="0.112 kg/km"
          subtitle="Industry Avg: 0.185 kg/km"
          icon={<Gauge className="h-6 w-6" />}
          variant="default"
        />
        <StatCard
          title="Trees Saved"
          value="109"
          subtitle="Equivalent trees planted"
          icon={<TreePine className="h-6 w-6" />}
          trend="up"
          trendValue="↑ 15 this month"
          variant="success"
        />
      </div>

      {/* GLEC Framework Compliance */}
      <Card>
        <CardHeader>
          <CardTitle>GLEC Framework Compliance Metrics</CardTitle>
          <CardDescription>Global Logistics Emissions Council Standards</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid gap-6 md:grid-cols-3">
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="font-medium">Emissions Reduction</span>
                <span className="text-success">74%</span>
              </div>
              <Progress value={74} className="h-2" />
              <p className="text-xs text-muted-foreground">EV Fleet vs ICE Fleet</p>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="font-medium">Energy Efficiency</span>
                <span className="text-success">89%</span>
              </div>
              <Progress value={89} className="h-2" />
              <p className="text-xs text-muted-foreground">EV: 5.2 km/kWh vs ICE: 12 km/L</p>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="font-medium">Emission Intensity</span>
                <span className="text-success">94%</span>
              </div>
              <Progress value={94} className="h-2" />
              <p className="text-xs text-muted-foreground">Fleet: 0.112 vs Industry: 0.185 kg/km</p>
            </div>
          </div>

          <div className="flex items-center gap-4 pt-4 border-t">
            <div className="flex-1">
              <p className="text-sm font-medium">GLEC Compliance Status</p>
              <p className="text-xs text-muted-foreground">Overall fleet performance against GLEC standards (&lt;0.5 kg CO₂/km)</p>
            </div>
            <div>
              <GaugeChart
                id="glec-gauge"
                style={{ width: '150px', height: '150px' }}
                nrOfLevels={3}
                arcsLength={[0.33, 0.33, 0.34]}
                colors={['#032A6C', '#F5CD19', '#4CD137']}
                percent={0.94}
                arcWidth={0.3}
                needleColor="#F5CD19"
                needleLength={0.8}
                animate={false}
              />
              <div className="text-center">
                <p className="text-2xl font-bold text-success">94%</p>
                <p className="text-xs text-muted-foreground">Excellent</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Comparative Charts */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Carbon Emission Comparison</CardTitle>
            <CardDescription>EV vs ICE Fleet (kg CO₂e)</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={emissionComparison}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis />
                <RechartsTooltip />
                <Legend />
                <Bar dataKey="ICE" fill="#032A6C" name="ICE Emissions" />
                <Bar dataKey="EV" fill="hsl(var(--success))" name="EV Emissions" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Trees Saved</CardTitle>
            <CardDescription>Monthly equivalent trees planted</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={treesSaved}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="trees" fill="hsl(var(--success))" name="Trees Saved" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Per-Vehicle Emissions Data */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CardTitle>Per-Vehicle Emissions Data</CardTitle>
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <span>
                      <Info className="h-4 w-4 text-muted-foreground cursor-pointer" />
                    </span>
                  </TooltipTrigger>
                  <TooltipContent className="w-96">
                    <div className="space-y-6">
                      {/* Vehicle Emissions Section */}
                      <div className="space-y-4">
                        <h4 className="font-semibold">Vehicle Emissions Ranges</h4>
                        <div className="grid gap-4">
                          <div className="flex items-center gap-4">
                            <div className="h-12 w-12 rounded-full bg-[#032A6C]/20 flex items-center justify-center">
                              <Leaf className="h-6 w-6 text-[#032A6C]" />
                            </div>
                            <div>
                              <p className="font-medium">ICE Emissions</p>
                              <p className="text-sm text-muted-foreground">Internal Combustion Engine Vehicles</p>
                              <p className="text-lg font-bold text-[#032A6C]">16,704 – 36,096g CO₂e</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-4">
                            <div className="h-12 w-12 rounded-full bg-success/20 flex items-center justify-center">
                              <Leaf className="h-6 w-6 text-success" />
                            </div>
                            <div>
                              <p className="font-medium">EV Emissions</p>
                              <p className="text-sm text-muted-foreground">Electric Vehicle Fleet</p>
                              <p className="text-lg font-bold text-success">4,350 – 9,400g CO₂e</p>
                            </div>
                          </div>
                        </div>
                      </div>
                      
                      {/* Risk Bands Section */}
                      <div className="space-y-4 pt-4 border-t">
                        <h4 className="font-semibold">Emission Risk Bands</h4>
                        <div className="space-y-3">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <span className="h-3 w-3 rounded-full bg-destructive" />
                              <span>High Risk</span>
                            </div>
                            <span className="text-muted-foreground">&gt; 25,000g</span>
                          </div>
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <span className="h-3 w-3 rounded-full bg-secondary" />
                              <span>Medium</span>
                            </div>
                            <span className="text-muted-foreground">10,000-15,000g</span>
                          </div>
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <span className="h-3 w-3 rounded-full bg-success" />
                              <span>Low</span>
                            </div>
                            <span className="text-muted-foreground">&lt; 15,000g</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>
            <div className="flex gap-2">
              <div className="relative">
                <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search plate number..."
                  className="pl-8 w-64"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
              <Button variant="outline">
                <Download className="mr-2 h-4 w-4" />
                Export CSV
              </Button>
            </div>
          </div>
          <CardDescription>Detailed emissions breakdown by vehicle</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Plate No.</TableHead>
                <TableHead>Distance (km)</TableHead>
                <TableHead>ICE CO₂e (g)</TableHead>
                <TableHead>EV CO₂e (g)</TableHead>
                <TableHead>Prevented (g)</TableHead>
                <TableHead>Trees (est.)</TableHead>
                <TableHead>Risk Band</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredVehicles.map((vehicle) => (
                <TableRow key={vehicle.plateNo}>
                  <TableCell className="font-medium">{vehicle.plateNo}</TableCell>
                  <TableCell>{vehicle.distance}</TableCell>
                  <TableCell className="text-[#032A6C]">{vehicle.iceCO2.toLocaleString()}</TableCell>
                  <TableCell className="text-success">{vehicle.evCO2.toLocaleString()}</TableCell>
                  <TableCell className="font-medium">{vehicle.prevented.toLocaleString()}</TableCell>
                  <TableCell>{vehicle.trees}</TableCell>
                  <TableCell>
                    <Badge variant={getRiskBadgeVariant(vehicle.riskBand)}>
                      {vehicle.riskBand}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          {/* Emission Risk Bands Key */}
          <div className="mt-6 pt-6 border-t">
            <p className="text-sm font-medium mb-3">Emission Risk Bands</p>
            <div className="flex gap-6">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-success"></div>
                <span className="text-sm text-muted-foreground">Low (&lt;10,000 g)</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-warning"></div>
                <span className="text-sm text-muted-foreground">Medium (10,000-15,000 g)</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-destructive"></div>
                <span className="text-sm text-muted-foreground">High (&gt;15,000 g)</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <DateRangeDialog
        open={dateRangeOpen}
        onOpenChange={setDateRangeOpen}
      />
    </div>
  );
}
