import { useMemo } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import type { MachineReading, SensorLimits } from "@/lib/machine-api";

type SensorField = "temperature" | "vibration" | "current";

const CHARTS: Array<{
  field: SensorField;
  title: string;
  unit: string;
  color: string;
  format: (value: number) => string;
}> = [
  {
    field: "temperature",
    title: "Temperature",
    unit: "°C",
    color: "var(--sensor-temperature)",
    format: (v) => `${v.toFixed(1)} °C`,
  },
  {
    field: "vibration",
    title: "Vibration",
    unit: "mm/s",
    color: "var(--sensor-vibration)",
    format: (v) => `${v.toFixed(2)} mm/s`,
  },
  {
    field: "current",
    title: "Current",
    unit: "A",
    color: "var(--sensor-current)",
    format: (v) => `${v.toFixed(2)} A`,
  },
];

interface SensorChartsProps {
  readings: MachineReading[];
  thresholds?: SensorLimits | undefined;
  online: boolean;
}

export function SensorCharts({ readings, thresholds, online }: SensorChartsProps) {
  const chartData = useMemo(
    () =>
      readings
        .slice()
        .reverse()
        .map((reading) => ({
          ...reading,
          time: reading.local_time?.slice(11, 19) ?? "",
        })),
    [readings],
  );

  return (
    <section className="panel chart-panel" aria-labelledby="trends-title">
      <div className="section-heading">
        <div>
          <p className="eyebrow">HARDWARE HISTORY</p>
          <h2 id="trends-title">Sensor trends</h2>
        </div>
        <span className="subtle-caption">Only records labeled as hardware are shown</span>
      </div>
      <div className="sensor-chart-grid">
        {CHARTS.map(({ field, title, unit, color, format }) => {
          const limits = thresholds?.[field];
          return (
            <article className="sensor-chart" key={field}>
              <div className="chart-title-row">
                <h3>{title}</h3>
                <span>{unit}</span>
              </div>
              {chartData.length === 0 ? (
                <div className="chart-empty">
                  <span className="chart-empty-line" />
                  <p>
                    {online
                      ? "No hardware readings found in the latest 40 records"
                      : "Waiting for a connected API"}
                  </p>
                </div>
              ) : (
                <ResponsiveContainer width="100%" height={154}>
                  <AreaChart data={chartData} margin={{ top: 8, right: 4, left: -21, bottom: 0 }}>
                    <defs>
                      <linearGradient id={`fill-${field}`} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={color} stopOpacity={0.22} />
                        <stop offset="100%" stopColor={color} stopOpacity={0.015} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid
                      vertical={false}
                      stroke="var(--chart-grid)"
                      strokeDasharray="3 5"
                    />
                    <XAxis
                      dataKey="time"
                      tickLine={false}
                      axisLine={false}
                      tick={{ fill: "var(--text-soft)", fontSize: 9 }}
                      minTickGap={24}
                    />
                    <YAxis
                      tickLine={false}
                      axisLine={false}
                      tick={{ fill: "var(--text-soft)", fontSize: 9 }}
                      width={36}
                    />
                    <Tooltip
                      labelFormatter={(label) => String(label)}
                      formatter={(value) => [format(Number(value)), title]}
                      contentStyle={{
                        background: "var(--surface-strong)",
                        border: "1px solid var(--line)",
                        borderRadius: 10,
                        color: "var(--ink)",
                      }}
                    />
                    {limits && (
                      <ReferenceLine
                        y={limits.warning}
                        stroke="var(--status-warning)"
                        strokeDasharray="4 4"
                      />
                    )}
                    {limits && (
                      <ReferenceLine
                        y={limits.critical}
                        stroke="var(--status-danger)"
                        strokeDasharray="4 4"
                      />
                    )}
                    <Area
                      type="monotone"
                      dataKey={field}
                      stroke={color}
                      strokeWidth={2}
                      fill={`url(#fill-${field})`}
                      dot={false}
                      activeDot={{ r: 4, strokeWidth: 0 }}
                      isAnimationActive={false}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              )}
              <div className="chart-thresholds">
                <span>
                  <i className="threshold-mark warning" /> Warn{" "}
                  {limits ? `${limits.warning} ${unit}` : "—"}
                </span>
                <span>
                  <i className="threshold-mark critical" /> Critical{" "}
                  {limits ? `${limits.critical} ${unit}` : "—"}
                </span>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
