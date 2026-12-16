import { useState } from 'react';
import { Database, Download } from 'lucide-react';
import { downloadReport } from '../services/api';
import { STATUS } from './status';

export default function HealthReport({ stats, onError }) {
  const [busy, setBusy] = useState(false);
  const number = (v) => (v ?? 0).toLocaleString();
  const fixed = (v) => (v === null || v === undefined ? '—' : v.toFixed(2));

  async function download() {
    setBusy(true);
    try {
      await downloadReport();
    } catch {
      onError('Report download failed. Check that the backend is running.');
    } finally {
      setBusy(false);
    }
  }

  const tiles = [
    { label: 'Total readings', value: stats?.total, key: 'primary', Icon: Database },
    ...Object.values(STATUS).map((s) => ({
      label: `${s.key[0].toUpperCase()}${s.key.slice(1)} readings`, value: stats?.[s.key], key: s.key, Icon: s.Icon,
    })),
  ];

  return (
    <section className="card">
      <div className="card-head wrap">
        <h2>Machine Health Report <small>{stats?.first_reading ? `since ${stats.first_reading}` : 'all stored data'}</small></h2>
        <button className="btn primary" onClick={download} disabled={busy || !stats?.total}>
          <Download size={15} aria-hidden="true" /> {busy ? 'Preparing…' : 'Download CSV'}
        </button>
      </div>
      <div className="tiles">
        {tiles.map(({ label, value, key, Icon }) => (
          <div key={label} className={`tile tone-${key}`}>
            <Icon size={18} aria-hidden="true" />
            <strong>{number(value)}</strong>
            <span>{label}</span>
          </div>
        ))}
      </div>
      <div className="table-wrap">
        <table className="summary">
          <thead><tr><th>Sensor</th><th className="num">Average</th><th className="num">Maximum</th></tr></thead>
          <tbody>
            {[['Temperature (°C)', 'temperature'], ['Vibration (mm/s)', 'vibration'], ['Current (A)', 'current']].map(([label, key]) => (
              <tr key={key}>
                <td>{label}</td>
                <td className="num">{fixed(stats?.[`avg_${key}`])}</td>
                <td className="num">{fixed(stats?.[`max_${key}`])}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="muted">Last defect: {stats?.last_defect || 'none recorded'}</p>
    </section>
  );
}
