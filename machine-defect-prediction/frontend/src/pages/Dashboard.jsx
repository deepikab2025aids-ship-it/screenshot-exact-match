import { useMemo, useState } from 'react';
import { HeartPulse, OctagonAlert, Thermometer, Waves, WifiOff, Zap } from 'lucide-react';
import DistributionDonut from '../charts/DistributionDonut';
import SensorChart from '../charts/SensorChart';
import DefectAlert from '../components/DefectAlert';
import HealthPanel from '../components/HealthPanel';
import HealthReport from '../components/HealthReport';
import HistoryTable from '../components/HistoryTable';
import KpiCard from '../components/KpiCard';
import Navbar from '../components/Navbar';
import { statusOf } from '../components/status';
import { api } from '../services/api';
import { useLiveData } from '../services/useLiveData';

const SENSORS = [
  { field: 'temperature', title: 'Temperature', kpi: 'Current Temperature', unit: '°C', icon: Thermometer, color: '#6366F1', domain: [25, 120], ticks: [25, 50, 70, 90, 120] },
  { field: 'vibration', title: 'Vibration', kpi: 'Current Vibration', unit: 'mm/s', icon: Waves, color: '#0891B2', domain: [0, 15], ticks: [0, 4.5, 7.1, 11, 15] },
  { field: 'current', title: 'Current', kpi: 'Current Consumption', unit: 'A', icon: Zap, color: '#C026D3', domain: [0, 30], ticks: [0, 6, 12, 18, 23, 30] },
];
const LEVEL = (value, limits) =>
  !limits || value === undefined ? 'primary'
    : value >= limits.critical ? 'defect' : value >= limits.warning ? 'warning' : 'primary';

export default function Dashboard() {
  const { data, online, refresh } = useLiveData();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const history = data?.history;
  const chartData = useMemo(
    () => [...(history || [])].reverse().map((r) => ({ ...r, time: r.local_time.slice(11) })),
    [history],
  );

  async function control(action) {
    setBusy(true);
    setError('');
    try {
      await action();
      refresh();
    } catch {
      setError('The command did not reach the backend. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  const reading = data?.sensors.reading;
  const previous = data?.sensors.previous;
  const thresholds = data?.sensors.thresholds;
  const prediction = data?.prediction;
  const running = Boolean(data?.status.running) && online;
  const health = statusOf(prediction?.status);
  const delta = (key) => (reading && previous ? reading[key] - previous[key] : null);

  return (
    <>
      <Navbar status={data?.status} reading={data?.sensors.reading} online={online} busy={busy}
        onStart={() => control(api.start)} onStop={() => control(api.stop)} />

      <main>
        {!online && (
          <div className="banner error" role="alert">
            <WifiOff size={18} aria-hidden="true" />
            Cannot reach the backend. Start it with <code>python app.py</code>; this page reconnects automatically.
          </div>
        )}
        {(error || data?.status.last_error) && (
          <div className="banner error" role="alert">{error || `Acquisition error: ${data.status.last_error}`}</div>
        )}
        {running && prediction?.status === 'DEFECT DETECTED' && (
          <div className="banner defect">
            <OctagonAlert size={18} aria-hidden="true" />
            <b>Defect active:</b> {prediction.indication}
          </div>
        )}

        <section className="kpi-grid" aria-label="Current readings">
          {SENSORS.map((s) => (
            <KpiCard key={s.field} title={s.kpi} icon={s.icon} unit={s.unit}
              value={reading ? reading[s.field].toFixed(2) : '—'} delta={delta(s.field)}
              tone={LEVEL(reading?.[s.field], thresholds?.[s.field])}
              footnote={thresholds && `Warning ≥ ${thresholds[s.field].warning} · Critical ≥ ${thresholds[s.field].critical}`} />
          ))}
          <KpiCard title="Machine Health Status" icon={HeartPulse} value={health.label} tone={health.key}
            delta={reading && previous ? reading.health_score - previous.health_score : null}
            deltaUnit="pts" goodWhenUp
            footnote={reading && `Health score ${reading.health_score}/100 · ${reading.confidence}% confidence`} />
        </section>

        <section className="chart-grid" aria-label="Real-time charts">
          {SENSORS.map((s) => (
            <SensorChart key={s.field} {...s} limits={thresholds?.[s.field]} data={chartData} />
          ))}
        </section>

        <section className="analysis-grid">
          <HealthPanel prediction={prediction} model={data?.model} running={running} />
          <DistributionDonut stats={data?.stats} />
        </section>

        <HistoryTable latestId={reading?.id} />
        <HealthReport stats={data?.stats} onError={setError} />
      </main>

      <DefectAlert prediction={prediction} running={running} />
    </>
  );
}
