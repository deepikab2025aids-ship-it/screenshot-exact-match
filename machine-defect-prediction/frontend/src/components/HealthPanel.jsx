import { Gauge, Lightbulb, Thermometer, Waves, Zap } from 'lucide-react';
import { STATUS, statusOf } from './status';

const ICONS = { temperature: Thermometer, vibration: Waves, current: Zap };
const RANGE = { temperature: [25, 120], vibration: [0, 15], current: [0, 30] };
const LEVEL_TONE = { normal: 'healthy', warning: 'warning', critical: 'defect' };

export default function HealthPanel({ prediction, model, running }) {
  const status = statusOf(prediction?.status);
  const health = prediction?.health_score ?? 0;
  const radius = 62;
  const circumference = 2 * Math.PI * radius;

  return (
    <article className={`card health tone-${status.key}`}>
      <div className="card-head">
        <h2>Machine Health Analysis</h2>
        <span className="muted">
          {prediction ? `${running ? 'Updated' : 'Last reading'} ${prediction.local_time.slice(11)}` : 'No data yet'}
        </span>
      </div>

      <div className="health-top">
        <div className="gauge" role="img" aria-label={`Machine health ${Math.round(health)} percent`}>
          <svg viewBox="0 0 150 150">
            <circle cx="75" cy="75" r={radius} className="gauge-track" />
            <circle cx="75" cy="75" r={radius} className="gauge-value" stroke={status.color}
              strokeDasharray={circumference} strokeDashoffset={circumference * (1 - health / 100)} />
          </svg>
          <div><strong>{prediction ? Math.round(health) : '—'}</strong><span>health score</span></div>
        </div>

        <div className="health-summary">
          <div className="health-status">
            <status.Icon size={30} aria-hidden="true" />
            <strong>{status.label}</strong>
          </div>
          <div className="confidence">
            <span>Prediction confidence</span>
            <b>{prediction ? `${prediction.confidence.toFixed(1)}%` : '—'}</b>
          </div>
          <div className="bar"><i style={{ width: `${prediction?.confidence || 0}%` }} /></div>
          <div className="probabilities">
            {Object.entries(STATUS).map(([name, s]) => (
              <span key={name}>
                <i className="dot" style={{ background: s.color }} />
                {name === 'DEFECT DETECTED' ? 'Defect' : name[0] + name.slice(1).toLowerCase()}{' '}
                <b>{prediction ? `${prediction.probabilities[name]?.toFixed(1) ?? '0.0'}%` : '—'}</b>
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="sensor-analysis">
        {(prediction?.analysis || []).map((item) => {
          const Icon = ICONS[item.sensor] || Gauge;
          const [low, high] = RANGE[item.sensor];
          return (
            <div key={item.sensor} className={`sensor tone-${LEVEL_TONE[item.level]}`}>
              <div className="sensor-head">
                <Icon size={16} aria-hidden="true" />
                <span>{item.sensor}</span>
                <em>{item.level}</em>
              </div>
              <strong>{item.value.toFixed(2)} <small>{item.unit}</small></strong>
              <div className="bar"><i style={{ width: `${((item.value - low) / (high - low)) * 100}%` }} /></div>
              <p>{item.message}</p>
            </div>
          );
        })}
      </div>

      <div className="indication">
        <Lightbulb size={18} aria-hidden="true" />
        <div>
          <span>Possible defect indication</span>
          <p>{prediction?.indication || 'Start monitoring to analyse the machine.'}</p>
        </div>
      </div>
      {model && (
        <p className="model-note">
          Random Forest trained on {model.data_source === 'synthetic' ? 'synthetic' : 'your'} data ·
          test accuracy {(model.test_accuracy * 100).toFixed(1)}% on held-out {model.data_source === 'synthetic' ? 'synthetic ' : ''}samples
        </p>
      )}
    </article>
  );
}
