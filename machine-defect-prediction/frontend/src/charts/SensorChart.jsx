import { memo } from 'react';
import { Area, AreaChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

function ChartTooltip({ active, payload, unit, name }) {
  if (!active || !payload?.length) return null;
  const row = payload[0].payload;
  return (
    <div className="tooltip">
      <span>{row.local_time}</span>
      <strong>{name}: {payload[0].value.toFixed(2)} {unit}</strong>
      <span>{row.status}</span>
    </div>
  );
}

function SensorChart({ title, field, unit, color, domain, ticks, limits, data }) {
  const gradient = `fill-${field}`;
  return (
    <article className="card chart-card">
      <div className="card-head">
        <h2>{title} <small>({unit})</small></h2>
        <div className="legend">
          <span><i className="line warn" />Warning {limits?.warning}</span>
          <span><i className="line crit" />Critical {limits?.critical}</span>
        </div>
      </div>
      {data.length === 0 ? (
        <div className="empty">Waiting for readings…</div>
      ) : (
        <ResponsiveContainer width="100%" height={230}>
          <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -18 }}>
            <defs>
              <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={color} stopOpacity={0.3} />
                <stop offset="100%" stopColor={color} stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke="#25324b" vertical={false} />
            <XAxis dataKey="time" stroke="#8b9bb8" tickLine={false} fontSize={11} minTickGap={36} />
            <YAxis domain={domain} ticks={ticks} stroke="#8b9bb8" tickLine={false} axisLine={false} fontSize={11} />
            <Tooltip content={<ChartTooltip unit={unit} name={title} />} />
            {limits && <ReferenceLine y={limits.warning} stroke="#F59E0B" strokeDasharray="5 4" />}
            {limits && <ReferenceLine y={limits.critical} stroke="#EF4444" strokeDasharray="5 4" />}
            <Area type="monotone" dataKey={field} stroke={color} strokeWidth={2}
              fill={`url(#${gradient})`} dot={false} activeDot={{ r: 5 }} animationDuration={500} />
          </AreaChart>
        </ResponsiveContainer>
      )}
    </article>
  );
}

export default memo(SensorChart);
