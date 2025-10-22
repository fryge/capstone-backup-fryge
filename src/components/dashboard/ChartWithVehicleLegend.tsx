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
  algorithmFilter?: string;
}

export function ChartWithVehicleLegend({ 
  data, 
  height = 300,
  algorithmFilter = "ev"
}: ChartWithVehicleLegendProps) {
  // Filter data based on vehicle type
  const processedData = data.map(item => {
    if (algorithmFilter === "ev") {
      return { ...item, ice: 0 };
    } else if (algorithmFilter === "ice") {
      return { ...item, ev: 0 };
    }
    return item; // Show both EV and ICE for "all"
  });

  // Show legend only when "all" vehicles are selected
  const showLegend = algorithmFilter === "all";
  
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={processedData}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey="category" />
        <YAxis />
        <Tooltip 
          formatter={(value: number, name) => [
            `${value.toFixed(3)} kWh`,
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
        {(algorithmFilter === "all" || algorithmFilter === "ev") && (
          <Bar 
            dataKey="ev" 
            fill="hsl(var(--chart-2))" 
            name="ev"
            radius={[2, 2, 0, 0]}
          />
        )}
        {(algorithmFilter === "all" || algorithmFilter === "ice") && (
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