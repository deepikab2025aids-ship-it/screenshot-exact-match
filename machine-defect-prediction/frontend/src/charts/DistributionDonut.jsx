import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { STATUS } from '../components/status';

export default function DistributionDonut({ stats }) {
  const total = stats?.total || 0;
  const slices = Object.entries(STATUS).map(([name, s]) => ({
    name, color: s.color, Icon: s.Icon, value: stats?.[s.key] || 0, pct: stats?.[`${s.key}_pct`] || 0,
  }));

  return (
    <article className="card donut-card">
      <div className="card-head"><h2>Prediction Distribution</h2></div>
      <div className="donut">
        <ResponsiveContainer width="100%" height={210}>
          <PieChart>
            <Pie data={total ? slices : [{ name: 'No data', value: 1, color: '#25324b' }]}
              dataKey="value" innerRadius={68} outerRadius={94} paddingAngle={total ? 2 : 0}
              stroke="none" isAnimationActive={false}>
              {(total ? slices : [{ color: '#25324b', name: 'No data' }]).map((s) => <Cell key={s.name} fill={s.color} />)}
            </Pie>
            {total > 0 && (
              <Tooltip contentStyle={{ background: '#0B1120', border: '1px solid #2a3855', borderRadius: 10 }}
                itemStyle={{ color: '#e8edf7' }} />
            )}
          </PieChart>
        </ResponsiveContainer>
        <div className="donut-center">
          <strong>{total.toLocaleString()}</strong>
          <span>readings</span>
        </div>
      </div>
      <ul className="donut-legend">
        {slices.map(({ name, color, Icon, value, pct }) => (
          <li key={name}>
            <Icon size={15} color={color} aria-hidden="true" />
            <span>{name}</span>
            <em>{value.toLocaleString()}</em>
            <strong>{pct.toFixed(1)}%</strong>
          </li>
        ))}
      </ul>
    </article>
  );
}
