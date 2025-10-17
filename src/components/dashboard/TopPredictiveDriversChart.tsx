import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from "recharts";

interface TopPredictiveDriversChartProps {
  algorithmFilter: "all" | "ev" | "ice";
}

// 🧮 Normalize SHAP values to percentage scale (0–100)
function normalize(data: { name: string; impact: number; category: string }[]) {
  const max = Math.max(...data.map((d) => d.impact));
  return data.map((d) => ({
    ...d,
    normalizedImpact: max > 0 ? Math.round((d.impact / max) * 100) : 0,
  }));
}

// 🚫 “All” filter → intentionally zeroed out
const allData = [
  { name: "", impact: 0, category: "Route" },
  { name: "", impact: 0, category: "Route" },
  { name: "", impact: 0, category: "Route" },
  { name: "", impact: 0, category: "Route" },
];

// ⚡ EV Model — Top 4
const evDataRaw = [
  { name: "Distance (km)", impact: 1.667343, category: "Route" },
  { name: "Elevation Gain (m)", impact: 0.173155, category: "Route" },
  { name: "Elevation Loss (m)", impact: 0.030919, category: "Route" },
  { name: "Slope (%)", impact: 0.026699, category: "Route" },
];
const evData = normalize(evDataRaw);

// ⛽ ICE Model — Top 4
const iceDataRaw = [
  { name: "Distance (km)", impact: 2.542437, category: "Route" },
  { name: "Elevation Loss (m)", impact: 0.280903, category: "Route" },
  { name: "Slope (%)", impact: 0.081759, category: "Route" },
  { name: "Elevation Gain (m)", impact: 0.039052, category: "Route" },
];
const iceData = normalize(iceDataRaw);

export function TopPredictiveDriversChart({ algorithmFilter }: TopPredictiveDriversChartProps) {
  // pick dataset based on dashboard filter
  const getFilteredData = () => {
    switch (algorithmFilter) {
      case "ev":
        return evData;
      case "ice":
        return iceData;
      default:
        return allData;
    }
  };

  const driversData = getFilteredData();

  const label =
    algorithmFilter === "ev"
      ? "Electric Vehicles (EV)"
      : algorithmFilter === "ice"
      ? "Internal Combustion (ICE)"
      : "All Vehicles (No Data)";

  return (
    <Card>
      <CardHeader>
        <CardTitle>Top Predictive Drivers</CardTitle>
        <CardDescription>
          Variables with the strongest influence on energy consumption predictions ({label})
        </CardDescription>
      </CardHeader>

      <CardContent>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart
            data={driversData}
            layout="vertical"
            barCategoryGap={8}
            margin={{ left: 40, right: 20, top: 10, bottom: 10 }}
          >
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis type="number" domain={[0, 100]} />
            <YAxis dataKey="name" type="category" width={160} />

            <Tooltip
              formatter={(_, __, item) => {
                const shapValue = item?.payload?.impact ?? 0;
                return [`${shapValue.toFixed(3)} |SHAP|`, item.payload.name];
              }}
              labelStyle={{ color: "hsl(var(--foreground))" }}
              contentStyle={{
                backgroundColor: "hsl(var(--popover))",
                border: "1px solid hsl(var(--border))",
                borderRadius: "8px",
              }}
            />

            <Bar
              dataKey="normalizedImpact"
              fill="hsl(var(--primary))"
              radius={[0, 8, 8, 0]}
              isAnimationActive={true}
            />
          </BarChart>
        </ResponsiveContainer>

        <div className="mt-4 text-sm text-muted-foreground">
          <p>
            Bar lengths are normalized (0–100 scale), but hover values show actual Mean|SHAP| feature importance.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
