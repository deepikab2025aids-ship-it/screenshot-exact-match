import { useEffect, useState } from 'react';
import { Activity, Play, Square } from 'lucide-react';

function Clock() {
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  return (
    <div className="clock">
      <strong>{now.toLocaleTimeString()}</strong>
      <span>{now.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}</span>
    </div>
  );
}

export default function Navbar({ status, reading, online, busy, onStart, onStop }) {
  const running = Boolean(status?.running);
  const known = Boolean(status) && online;
  const hardware = status?.mode === 'hardware';
  // A silent device must not look "live". Re-checked on every poll.
  const silent = hardware && running && (!reading || Date.now() - Date.parse(reading.timestamp) > 10000);
  const live = !online ? ['offline', 'Backend offline']
    : !status ? ['stopped', 'Connecting…']
    : silent ? ['stopped', 'Waiting for device']
    : running ? ['live', 'Live Monitoring'] : ['stopped', 'Monitoring paused'];
  const source = hardware ? 'Hardware' : 'Simulation';

  return (
    <header className="navbar">
      <div className="brand">
        <div className="logo"><Activity size={22} aria-hidden="true" /></div>
        <div>
          <h1>Machine Defect Prediction System</h1>
          <p>Condition monitoring · Random Forest</p>
        </div>
      </div>
      <div className="nav-right">
        <span className={`pill ${live[0]}`} role="status"><i className="dot" />{live[1]}</span>
        <span className="pill neutral">
          {source}: <b>{!known ? '—' : running ? 'Running' : 'Stopped'}</b>
        </span>
        <Clock />
        <div className="controls">
          <button className="btn primary" onClick={onStart} disabled={!known || running || busy}>
            <Play size={15} aria-hidden="true" /> Start
          </button>
          <button className="btn danger" onClick={onStop} disabled={!known || !running || busy}>
            <Square size={14} aria-hidden="true" /> Stop
          </button>
        </div>
      </div>
    </header>
  );
}
