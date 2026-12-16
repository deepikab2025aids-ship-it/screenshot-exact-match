import { useEffect, useRef, useState } from 'react';
import { OctagonAlert, X } from 'lucide-react';

/** Pops up once when a new defect episode begins (not for every defect reading). */
export default function DefectAlert({ prediction, running }) {
  const [alert, setAlert] = useState(null);
  const wasDefect = useRef(false);

  useEffect(() => {
    if (!prediction) return;
    const isDefect = prediction.status === 'DEFECT DETECTED';
    if (isDefect && !wasDefect.current && running) setAlert(prediction);
    wasDefect.current = isDefect;
  }, [prediction, running]);

  useEffect(() => {
    if (!alert) return undefined;
    const id = setTimeout(() => setAlert(null), 8000);
    return () => clearTimeout(id);
  }, [alert]);

  if (!alert) return null;
  return (
    <div className="toast" role="alert">
      <OctagonAlert size={24} aria-hidden="true" />
      <div>
        <strong>Machine defect detected</strong>
        <p>{alert.indication}</p>
        <span>
          {alert.local_time.slice(11)} · {alert.temperature} °C · {alert.vibration} mm/s · {alert.current} A ·
          {' '}{alert.confidence}% confidence
        </span>
      </div>
      <button onClick={() => setAlert(null)} aria-label="Dismiss alert"><X size={16} /></button>
    </div>
  );
}
