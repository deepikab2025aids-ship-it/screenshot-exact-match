import { AlertTriangle, CheckCircle2, CircleDashed, Lightbulb, ShieldAlert } from "lucide-react";

import type { MachinePrediction, ModelInfo } from "@/lib/machine-api";

interface PredictionSummaryProps {
  prediction: MachinePrediction | null;
  model: ModelInfo | null;
}

const CLASS_INFO = [
  { key: "HEALTHY", label: "Healthy", icon: CheckCircle2, color: "healthy" },
  { key: "WARNING", label: "Warning", icon: AlertTriangle, color: "warning" },
  { key: "DEFECT DETECTED", label: "Defect", icon: ShieldAlert, color: "danger" },
] as const;

function statusStyle(status?: string): { label: string; tone: string; icon: typeof CircleDashed } {
  if (status === "HEALTHY") return { label: "Healthy", tone: "healthy", icon: CheckCircle2 };
  if (status === "WARNING") return { label: "Warning", tone: "warning", icon: AlertTriangle };
  if (status === "DEFECT DETECTED")
    return { label: "Defect detected", tone: "danger", icon: ShieldAlert };
  return { label: "No prediction", tone: "muted", icon: CircleDashed };
}

export function PredictionSummary({ prediction, model }: PredictionSummaryProps) {
  const status = statusStyle(prediction?.status);
  const StatusIcon = status.icon;
  const synthetic = model?.data_source?.toLowerCase() === "synthetic";

  return (
    <section className="panel prediction-panel" aria-labelledby="prediction-title">
      <div className="section-heading">
        <div>
          <p className="eyebrow">RANDOM FOREST · FASTAPI</p>
          <h2 id="prediction-title">Machine health analysis</h2>
        </div>
        {model && (
          <span className="model-pill">
            <span className="status-dot status-dot-blue" /> MODEL READY
          </span>
        )}
      </div>

      {!prediction ? (
        <div className="prediction-empty">
          <CircleDashed size={24} />
          <strong>Waiting for a model result</strong>
          <span>A prediction appears when the connected API has processed a sensor reading.</span>
        </div>
      ) : (
        <>
          <div className={`prediction-result tone-${status.tone}`}>
            <div className="prediction-result-icon">
              <StatusIcon size={24} />
            </div>
            <div className="prediction-result-label">
              <span>Latest model assessment</span>
              <strong>{status.label}</strong>
            </div>
            <div className="prediction-confidence">
              <strong>{prediction.confidence.toFixed(1)}%</strong>
              <span>confidence</span>
            </div>
          </div>

          <div className="health-score-row">
            <div className="health-score-heading">
              <span>Machine health score</span>
              <strong>
                {prediction.health_score.toFixed(0)}
                <small> / 100</small>
              </strong>
            </div>
            <div
              className="health-score-track"
              role="meter"
              aria-label="Machine health score"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={prediction.health_score}
            >
              <span style={{ width: `${Math.min(100, Math.max(0, prediction.health_score))}%` }} />
            </div>
          </div>

          <div className="probability-list" aria-label="Prediction probabilities">
            {CLASS_INFO.map(({ key, label, icon: Icon, color }) => {
              const value = prediction.probabilities?.[key] ?? 0;
              return (
                <div className="probability-row" key={key}>
                  <span className={`probability-name ${color}`}>
                    <Icon size={15} />
                    {label}
                  </span>
                  <div className="probability-track">
                    <span
                      className={color}
                      style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
                    />
                  </div>
                  <strong>{value.toFixed(1)}%</strong>
                </div>
              );
            })}
          </div>

          <div className="prediction-indication">
            <Lightbulb size={17} />
            <div>
              <span>Advisory indication</span>
              <p>{prediction.indication || "No further indication was returned by the API."}</p>
            </div>
          </div>
          {prediction.local_time && (
            <p className="prediction-time">Last model update · {prediction.local_time}</p>
          )}
        </>
      )}

      {model && (
        <div className="model-caveat">
          <strong>{synthetic ? "Synthetic-data evaluation" : "Model evaluation"}</strong>
          <span>
            {synthetic
              ? `The supplied model reports ${(model.test_accuracy * 100).toFixed(1)}% accuracy on held-out synthetic samples; this is not real-machine validation.`
              : `Held-out accuracy reported by the supplied model: ${(model.test_accuracy * 100).toFixed(1)}%.`}
          </span>
        </div>
      )}
    </section>
  );
}
