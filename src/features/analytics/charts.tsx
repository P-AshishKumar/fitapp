"use client";
import {
  BarChart,
  Bar,
  CartesianGrid,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import type { MeasurementType } from "@/types";
const tooltipStyle = {
  background: "var(--card)",
  border: "1px solid var(--border)",
  borderRadius: 10,
  color: "var(--text)",
  fontSize: 12,
};
const axis = {
  stroke: "#828282",
  fontSize: 11,
  tickLine: false,
  axisLine: false,
};
const colors = [
  "#C4ED65",
  "#a8c675",
  "#7e9d58",
  "#657c48",
  "#c5bd82",
  "#819485",
  "#c0cba4",
];
type Datum = {
  date?: string;
  name?: string;
  value?: number;
  volume?: number;
  duration?: number;
  weight?: number;
  reps?: number;
  estimated1rm?: number;
};
export interface AnalyticsChartProps {
  kind: "volume" | "muscles" | "weight" | "reps" | "duration" | "bodyweight";
  data: Datum[];
  unit?: "kg" | "lb";
  measurement?: MeasurementType;
}
export default function AnalyticsChart({
  kind,
  data,
  unit = "kg",
  measurement,
}: AnalyticsChartProps) {
  if (kind === "muscles")
    return (
      <div
        className="chart-frame"
        role="img"
        aria-label="Completed working sets by primary muscle group"
      >
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="50%"
              innerRadius={65}
              outerRadius={95}
              paddingAngle={3}
              stroke="var(--card)"
            >
              {data.map((d, i) => (
                <Cell fill={colors[i % colors.length]} key={d.name} />
              ))}
            </Pie>
            <Tooltip contentStyle={tooltipStyle} />
          </PieChart>
        </ResponsiveContainer>
      </div>
    );
  if (kind === "volume")
    return (
      <div
        className="chart-frame"
        role="img"
        aria-label={`Loaded training volume over time in ${unit}`}
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            margin={{ top: 10, right: 10, left: -18, bottom: 0 }}
          >
            <CartesianGrid
              stroke="var(--border)"
              vertical={false}
              strokeDasharray="3 5"
            />
            <XAxis dataKey="date" {...axis} />
            <YAxis {...axis} />
            <Tooltip
              contentStyle={tooltipStyle}
              cursor={{ fill: "#c4ed6507" }}
            />
            <Bar
              dataKey="volume"
              name={`Loaded volume (${unit})`}
              fill="#C4ED65"
              radius={[5, 5, 0, 0]}
              maxBarSize={35}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    );
  const key =
    kind === "reps" ? "reps" : kind === "duration" ? "duration" : "weight";
  const name =
    kind === "reps"
      ? "Repetitions"
      : kind === "duration"
        ? "Training minutes"
        : kind === "bodyweight"
          ? `Bodyweight (${unit})`
          : measurement === "assisted"
            ? "Assistance"
            : "Heaviest load";
  return (
    <div className="chart-frame" role="img" aria-label={`${name} over time`}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart
          data={data}
          margin={{ top: 15, right: 15, left: -15, bottom: 0 }}
        >
          <CartesianGrid
            stroke="var(--border)"
            vertical={false}
            strokeDasharray="3 5"
          />
          <XAxis dataKey="date" {...axis} />
          <YAxis
            {...axis}
            allowDecimals={kind !== "reps"}
            domain={kind === "bodyweight" ? ["auto", "auto"] : undefined}
          />
          <Tooltip contentStyle={tooltipStyle} />
          <Line
            type="monotone"
            dataKey={key}
            name={name}
            stroke="#C4ED65"
            strokeWidth={2.5}
            dot={{ r: 4 }}
          />
          {kind === "weight" && measurement === "weight-reps" && (
            <Line
              type="monotone"
              dataKey="estimated1rm"
              name="Estimated 1RM"
              stroke="#9eaa88"
              strokeWidth={1.5}
              strokeDasharray="5 5"
              dot={false}
            />
          )}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
