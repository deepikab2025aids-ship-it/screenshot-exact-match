import { ArrowDownRight, ArrowRight, ArrowUpRight } from 'lucide-react';

export default function KpiCard({ title, icon: Icon, value, unit, delta, deltaUnit = unit, footnote, tone = 'primary', goodWhenUp = false }) {
  const flat = delta === null || delta === undefined || Math.abs(delta) < 0.005;
  const Trend = flat ? ArrowRight : delta > 0 ? ArrowUpRight : ArrowDownRight;
  const trend = flat ? 'flat' : (delta > 0) === goodWhenUp ? 'better' : 'worse';

  return (
    <article className={`card kpi tone-${tone}`}>
      <div className="kpi-head">
        <h2>{title}</h2>
        <span className="kpi-icon"><Icon size={18} aria-hidden="true" /></span>
      </div>
      <div className="kpi-value">
        <span className={String(value).length > 8 ? 'long' : ''}>{value}</span>
        {unit && <small>{unit}</small>}
      </div>
      <div className={`trend ${trend}`}>
        <Trend size={15} aria-hidden="true" />
        {delta === null || delta === undefined
          ? 'No previous reading'
          : `${delta > 0 ? '+' : ''}${delta.toFixed(2)} ${deltaUnit} vs previous`}
      </div>
      {footnote && <p className="kpi-foot">{footnote}</p>}
    </article>
  );
}
