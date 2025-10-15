import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";

interface VehicleData {
  category: string;
  ev: number;
  ice: number;
  total?: number;
}

interface ChartWithVehicleLegendProps {
  data: VehicleData[];
  title?: string;
  height?: number;
  dataKey?: string;
  vehicleFilter?: string;
}

export function ChartWithVehicleLegend({ 
  data, 
  height = 300,
  vehicleFilter = "all"
}: ChartWithVehicleLegendProps) {
  // Filter data based on vehicle type
  const processedData = data.map(item => {
    if (vehicleFilter === "ev") {
      return { ...item, ice: 0 };
    } else if (vehicleFilter === "ice") {
      return { ...item, ev: 0 };
    }
    return item; // Show both EV and ICE for "all"
  });

  // Show legend only when "all" vehicles are selected
  const showLegend = vehicleFilter === "all";
  
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={processedData}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey="category" />
        <YAxis />
        <Tooltip 
          formatter={(value, name) => [
            `${value}${name === 'ev' ? ' kWh' : ' L/100km'}`,
            name === 'ev' ? 'Electric Vehicle' : 'ICE Vehicle'
          ]}
        />
        {showLegend && (
          <Legend 
            formatter={(value) => 
              value === 'ev' ? 'Electric Vehicle' : 'ICE Vehicle'
            }
          />
        )}
        {(vehicleFilter === "all" || vehicleFilter === "ev") && (
          <Bar 
            dataKey="ev" 
            fill="hsl(var(--chart-2))" 
            name="ev"
            radius={[2, 2, 0, 0]}
          />
        )}
        {(vehicleFilter === "all" || vehicleFilter === "ice") && (
          <Bar 
            dataKey="ice" 
            fill="hsl(var(--chart-1))" 
            name="ice"
            radius={[2, 2, 0, 0]}
          />
        )}
      </BarChart>
    </ResponsiveContainer>
  );
}