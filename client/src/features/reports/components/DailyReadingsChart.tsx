import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  READING_SLOT_LABELS,
  type GlucoseReading,
} from "../../readings/types/reading.types";

interface DailyReadingsChartProps {
  readings: GlucoseReading[];
}

export function DailyReadingsChart({ readings }: DailyReadingsChartProps) {
  if (readings.length === 0) {
    return null;
  }

  const chartData = readings.map((reading) => ({
    slot: READING_SLOT_LABELS[reading.slot],
    value: reading.value,
  }));

  return (
    <div className="rounded-3xl border border-border bg-surface-elevated p-6 shadow-soft">
      <div className="mb-4">
        <h3 className="text-base font-bold text-ink">Daily slot breakdown</h3>
        <p className="text-xs text-ink-muted">
          Glucose readings (mg/dL) across mealtime slots for the selected date.
        </p>
      </div>

      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={chartData}
            margin={{ top: 10, right: 16, left: -12, bottom: 4 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#d7e3e0" />
            <XAxis
              dataKey="slot"
              tick={{ fill: "#526a67", fontSize: 12 }}
              axisLine={{ stroke: "#d7e3e0" }}
            />
            <YAxis
              domain={[0, "dataMax + 40"]}
              tick={{ fill: "#526a67", fontSize: 12 }}
              axisLine={{ stroke: "#d7e3e0" }}
            />
            <Tooltip
              formatter={(value) => [`${value} mg/dL`, "Glucose"]}
              contentStyle={{
                borderRadius: "12px",
                borderColor: "#d7e3e0",
                backgroundColor: "#ffffff",
              }}
            />
            <Bar
              dataKey="value"
              fill="#0f8272"
              radius={[8, 8, 0, 0]}
              maxBarSize={56}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
