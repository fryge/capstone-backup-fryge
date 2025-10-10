import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { ChevronDown, Download, Info } from 'lucide-react';

const CarbonEmissions = () => {
  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Overview</h1>
        <div className="flex items-center space-x-4">
          <span className="text-gray-600">Welcome Back!</span>
          <Button className="bg-green-600 text-white hover:bg-green-700">
            <Download className="mr-2 h-4 w-4" /> Export Report
          </Button>
        </div>
      </div>

      {/* Date Range and Vehicle Details */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <Card className="col-span-1">
          <CardContent className="p-4">
            <p className="text-sm font-semibold mb-2">Select Date Range</p>
            <div className="flex items-center gap-2">
              <Select>
                <SelectTrigger className="w-[140px]">
                  <SelectValue placeholder="Apr 1, 2025" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="apr-1">Apr 1, 2025</SelectItem>
                </SelectContent>
              </Select>
              <span>To</span>
              <Select>
                <SelectTrigger className="w-[140px]">
                  <SelectValue placeholder="May 31, 2025" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="may-31">May 31, 2025</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>
        <Card className="col-span-2">
          <CardContent className="p-4 flex justify-between items-center">
            <div>
              <p className="text-sm font-semibold mb-2">Vehicle Details</p>
              <p className="text-gray-600 text-sm">View detailed emission data and performance metrics for individual vehicles in your fleet.</p>
            </div>
            <Button className="bg-blue-600 text-white hover:bg-blue-700">View Details</Button>
          </CardContent>
        </Card>
      </div>

      {/* Key Metrics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
        <Card className="bg-green-100 border-green-500 border-l-4">
          <CardContent className="p-4">
            <div className="flex justify-between items-center mb-2">
              <CardTitle className="text-lg font-semibold text-green-700">Pollution Prevented</CardTitle>
              <Info className="h-4 w-4 text-gray-500" />
            </div>
            <p className="text-3xl font-bold text-green-700">1,245 kg</p>
            <p className="text-sm text-gray-600">Vs. Gas Cars: 74% Less</p>
          </CardContent>
        </Card>
        <Card className="bg-blue-100 border-blue-500 border-l-4">
          <CardContent className="p-4">
            <div className="flex justify-between items-center mb-2">
              <CardTitle className="text-lg font-semibold text-blue-700">Electric Vehicle Pollution</CardTitle>
              <Info className="h-4 w-4 text-gray-500" />
            </div>
            <p className="text-3xl font-bold text-blue-700">328 kg</p>
            <p className="text-sm text-gray-600">From Clean Electricity Sources</p>
          </CardContent>
        </Card>
        <Card className="bg-green-100 border-green-500 border-l-4">
          <CardContent className="p-4">
            <div className="flex justify-between items-center mb-2">
              <CardTitle className="text-lg font-semibold text-green-700">Trees Saved</CardTitle>
              <Info className="h-4 w-4 text-gray-500" />
            </div>
            <p className="text-3xl font-bold text-green-700">15 <span className="text-gray-500 text-xl">vs</span> 58</p>
            <p className="text-sm text-gray-600">EVs ICE</p>
          </CardContent>
        </Card>
      </div>

      {/* GLEC Compliance Section */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle>GLEC Framework Compliance Metrics</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-center">
            <div>
              <p className="text-sm text-gray-600">Emissions</p>
              <p className="font-medium text-blue-600">EV Fleet <span className="text-green-600">0.089</span> kg CO2/km</p>
              <p className="font-medium text-gray-800">ICE Fleet <span className="text-red-600">0.245</span> kg CO2/km</p>
              <p className="text-xs text-gray-500">GLEC Standard &lt;0.3 kg CO2/km</p>
            </div>
            <div>
              <p className="text-sm text-gray-600">Energy Efficiency</p>
              <p className="font-medium text-blue-600">EV <span className="text-green-600">4.2</span> km/kWh</p>
              <p className="font-medium text-gray-800">ICE <span className="text-red-600">12.5</span> km/L</p>
              <p className="text-xs text-gray-500">GLEC Target &gt;3.5 km/kWh (EV)</p>
            </div>
            <div>
              <p className="text-sm text-gray-600">Emission Intensity</p>
              <p className="font-medium text-gray-800">Current Fleet <span className="text-green-600">0.112</span> kg CO2/km</p>
              <p className="font-medium text-gray-800">Industry Avg <span className="text-blue-600">0.195</span> kg CO2/km</p>
            </div>
            <div className="flex flex-col items-center">
              <p className="text-sm text-gray-600 mb-2">GLEC COMPLIANCE</p>
              {/* Placeholder for Gauge Chart */}
              <div className="w-24 h-24 rounded-full bg-gray-200 flex items-center justify-center text-sm font-bold text-green-600">
                94% Excellent
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Carbon Emission Comparison Charts */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
        <Card>
          <CardHeader>
            <CardTitle>Carbon Emission Comparison: EV vs ICE</CardTitle>
          </CardHeader>
          <CardContent>
            {/* Placeholder for Bar Chart */}
            <div className="h-48 bg-gray-100 flex items-center justify-center text-gray-500">
              Bar Chart Placeholder
            </div>
            <div className="flex justify-center mt-2 space-x-4">
              <span className="flex items-center text-sm"><span className="w-3 h-3 bg-blue-600 rounded-full mr-1"></span>EV</span>
              <span className="flex items-center text-sm"><span className="w-3 h-3 bg-green-600 rounded-full mr-1"></span>ICE</span>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Trees Saved</CardTitle>
          </CardHeader>
          <CardContent>
            {/* Placeholder for Bar Chart */}
            <div className="h-48 bg-gray-100 flex items-center justify-center text-gray-500">
              Bar Chart Placeholder
            </div>
            <div className="flex justify-center mt-2 space-x-4">
              <span className="flex items-center text-sm"><span className="w-3 h-3 bg-blue-600 rounded-full mr-1"></span>EV</span>
              <span className="flex items-center text-sm"><span className="w-3 h-3 bg-green-600 rounded-full mr-1"></span>ICE</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Vehicle Details Table */}
      <Card>
        <CardHeader>
          <CardTitle>Vehicle Details</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="mb-4">
            <p className="font-semibold mb-2">ICE Emissions</p>
            <div className="flex flex-wrap gap-x-4 text-sm">
              <span className="text-red-600">&gt; 25,000 g - High</span>
              <span className="text-orange-500">8,000 g - 15,000 g - Low</span>
              <span className="text-yellow-600">15,000 g - 25,000 g - Medium</span>
              <span className="text-green-600">&lt; 8,000 g - Very Low</span>
            </div>
          </div>
          <div className="mb-4">
            <p className="font-semibold mb-2">EV Emissions</p>
            <div className="flex flex-wrap gap-x-4 text-sm">
              <span className="text-red-600">&gt; 15,000 g - High</span>
              <span className="text-orange-500">7,200 g - 15,000 g - Medium</span>
              <span className="text-green-600">&lt; 7,200 g - Very Low</span>
            </div>
          </div>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Plate No.</TableCell>
                <TableCell>Date</TableCell>
                <TableCell>Distance Driven</TableCell>
                <TableCell>ICE Emissions (g)</TableCell>
                <TableCell>EV Emissions (g)</TableCell>
                <TableCell>Trees Helped</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              <TableRow>
                <TableCell>EH7152</TableCell>
                <TableCell>Apr 1, 2025</TableCell>
                <TableCell>145km</TableCell>
                <TableCell className="text-red-600">27,840</TableCell>
                <TableCell className="text-orange-500">7,250</TableCell>
                <TableCell className="text-green-600">1</TableCell>
              </TableRow>
              <TableRow>
                <TableCell>NH1234</TableCell>
                <TableCell>Apr 1, 2025</TableCell>
                <TableCell>188km</TableCell>
                <TableCell className="text-red-600">36,096</TableCell>
                <TableCell className="text-green-600">9,400</TableCell>
                <TableCell className="text-green-600">1</TableCell>
              </TableRow>
              <TableRow>
                <TableCell>EB1283</TableCell>
                <TableCell>Apr 1, 2025</TableCell>
                <TableCell>87km</TableCell>
                <TableCell className="text-orange-500">16,704</TableCell>
                <TableCell className="text-green-600">4,350</TableCell>
                <TableCell className="text-green-600">1</TableCell>
              </TableRow>
              <TableRow>
                <TableCell>JK1010</TableCell>
                <TableCell>Apr 1, 2025</TableCell>
                <TableCell>96km</TableCell>
                <TableCell className="text-orange-500">18,432</TableCell>
                <TableCell className="text-green-600">4,800</TableCell>
                <TableCell className="text-green-600">1</TableCell>
              </TableRow>
              <TableRow>
                <TableCell>RE4045</TableCell>
                <TableCell>Apr 1, 2025</TableCell>
                <TableCell>123km</TableCell>
                <TableCell className="text-orange-500">23,616</TableCell>
                <TableCell className="text-green-600">6,150</TableCell>
                <TableCell className="text-green-600">1</TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
};

export default CarbonEmissions;