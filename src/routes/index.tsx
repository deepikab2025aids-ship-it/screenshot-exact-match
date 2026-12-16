import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import {
  Activity,
  AlertTriangle,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Cpu,
  Download,
  Gauge,
  Radio,
  RotateCw,
  ShieldCheck,
  Thermometer,
  Waves,
  Zap,
  type LucideIcon,
} from "lucide-react";

import { ConnectBackendDialog } from "@/components/machine-dashboard/ConnectBackendDialog";
import { HistoryTable } from "@/components/machine-dashboard/HistoryTable";
import { PredictionSummary } from "@/components/machine-dashboard/PredictionSummary";
import { SensorCharts } from "@/components/machine-dashboard/SensorCharts";
import { MotorTwin } from "@/game/scene/MotorTwin";
import {
  downloadHistoryReport,
  getDefaultApiOrigin,
  normalizeBackendOrigin,
  setMonitoring,
  storedApiOrigin,
  type MachineStats,
  type MachineReading,
} from "@/lib/machine-api";
import { classifyReadingSource, originLabel, readActualRpm } from "@/lib/machine-data";
import { useMachineData } from "@/lib/use-machine-data";

const searchSchema = z.object({
  historyPage: z.coerce.number().int().default(1).catch(1),
  historySearch: z.string().default("").catch(""),
  historyStatus: z.string().default("").catch(""),
});

export const Route = createFileRoute("/")({
  validateSearch: searchSchema,
  ssr: false,
  head: () => ({
    meta: [
      { title: "Machine Defect Prediction · Digital Twin" },
      {
        name: "description",
        content:
          "Monitor industrial motor health with sensor telemetry, Random Forest predictions, and an interactive 3D digital twin.",
      },
      { property: "og:title", content: "Machine Defect Prediction · Digital Twin" },
      {
        property: "og:description",
        content: "Sensor-aware motor monitoring with a 360° industrial digital twin.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Dashboard,
});

const HISTORY_STATUSES = ["HEALTHY", "WARNING", "DEFECT DETECTED"];

function MetricCard({
  label,
  value,
  unit,
  icon: Icon,
  tone,
  note,
  delta,
}: {
  label: string;
  value: string;
  unit?: string | undefined;
  icon: LucideIcon;
  tone: string;
  note: string;
  delta?: number | null;
}) {
  const Trend =
    delta === null || delta === undefined || Math.abs(delta) < 0.005
      ? ArrowRight
      : delta > 0
        ? ArrowUpRight
        : ArrowDownRight;
  const deltaText =
    delta === null || delta === undefined
      ? "Awaiting previous reading"
      : `${delta > 0 ? "+" : ""}${delta.toFixed(2)} vs previous`;

  return (
    <article className={`metric-card metric-${tone}`}>
      <div className="metric-topline">
        <span>{label}</span>
        <span className="metric-icon">
          <Icon size={17} />
        </span>
      </div>
      <div className="metric-reading">
        <strong>{value}</strong>
        {unit && <span>{unit}</span>}
      </div>
      <div className="metric-bottomline">
        <span className="metric-delta">
          <Trend size={14} />
          {deltaText}
        </span>
        <small>{note}</small>
      </div>
    </article>
  );
}

function SourcePill({
  source,
  mode,
  online,
  hasReading,
}: {
  source: string | null | undefined;
  mode: string | undefined;
  online: boolean;
  hasReading: boolean;
}) {
  const origin = classifyReadingSource(source ?? mode);
  const className = !online
    ? "unknown"
    : origin === "hardware"
      ? "hardware"
      : origin === "simulation"
        ? "simulation"
        : "unknown";
  const label = !online
    ? "Service offline · last update only"
    : !hasReading && mode === "hardware"
      ? "Hardware mode · waiting for telemetry"
      : !hasReading && mode === "simulation"
        ? "Simulator mode · DEMO"
        : originLabel(origin);
  return (
    <span className={`source-pill ${className}`}>
      <i />
      {label}
    </span>
  );
}

function readingDelta(
  reading: MachineReading | null | undefined,
  previous: MachineReading | null | undefined,
  field: "temperature" | "vibration" | "current",
): number | null {
  if (!reading || !previous) return null;
  return reading[field] - previous[field];
}

function PipelinePanel({
  online,
  mode,
  readingSource,
  hasReading,
  running,
  busy,
  onToggle,
  error,
}: {
  online: boolean;
  mode: string | undefined;
  readingSource: string | undefined;
  hasReading: boolean;
  running: boolean;
  busy: boolean;
  onToggle: () => void;
  error: string;
}) {
  const origin = classifyReadingSource(readingSource ?? mode);
  const streamOrigin = !hasReading && mode !== "simulation" ? "unknown" : origin;
  const sourceText =
    !hasReading && mode === "hardware"
      ? "Hardware mode · waiting"
      : !hasReading && mode === "simulation"
        ? "Simulator mode · DEMO"
        : origin === "hardware"
          ? "Hardware stream"
          : origin === "simulation"
            ? "Simulator stream · DEMO"
            : "Awaiting sensor source";
  const buttonLabel =
    mode === "simulation"
      ? running
        ? "Pause demo feed"
        : "Start demo feed"
      : running
        ? "Pause monitoring"
        : "Resume monitoring";

  return (
    <section className="panel pipeline-panel" aria-labelledby="pipeline-title">
      <div className="section-heading">
        <div>
          <p className="eyebrow">CONNECTED SYSTEMS</p>
          <h2 id="pipeline-title">Telemetry path</h2>
        </div>
        <span className={`stream-chip ${online ? `stream-${streamOrigin}` : "stream-offline"}`}>
          <span className="status-dot" />
          {online ? sourceText : "API offline"}
        </span>
      </div>

      <div
        className="pipeline-flow"
        aria-label="Motor sensors through the prediction service to the digital twin"
      >
        <div className="pipeline-node">
          <span className="pipeline-node-icon">
            <Radio size={17} />
          </span>
          <strong>ESP32</strong>
          <small>sensor gateway</small>
        </div>
        <span className="pipeline-arrow">······›</span>
        <div className="pipeline-node">
          <span className="pipeline-node-icon">
            <Activity size={17} />
          </span>
          <strong>FastAPI</strong>
          <small>readings + history</small>
        </div>
        <span className="pipeline-arrow">······›</span>
        <div className="pipeline-node">
          <span className="pipeline-node-icon">
            <Cpu size={17} />
          </span>
          <strong>Random Forest</strong>
          <small>defect prediction</small>
        </div>
        <span className="pipeline-arrow">······›</span>
        <div className="pipeline-node">
          <span className="pipeline-node-icon">
            <RotateCw size={17} />
          </span>
          <strong>Digital twin</strong>
          <small>visual inspection</small>
        </div>
      </div>

      <div className="hardware-list">
        <span className="hardware-item">
          <Thermometer size={14} /> DS18B20
        </span>
        <span className="hardware-item">
          <Zap size={14} /> ACS758
        </span>
        <span className="hardware-item">
          <Waves size={14} /> MPU6050
        </span>
        <span className="hardware-item">
          <Gauge size={14} /> BTS7960 · driver
        </span>
      </div>
      <p className="pipeline-note">
        The API reports one combined sensor stream, not separate device-link states. BTS7960 is
        shown as a motor driver; this dashboard sends no motor commands.
      </p>
      {error && (
        <p className="inline-action-error" role="alert">
          {error}
        </p>
      )}
      <div className="pipeline-footer">
        <span>
          {online
            ? running
              ? "Acquisition is running"
              : "Acquisition is paused"
            : "Connect the existing FastAPI service to begin"}
        </span>
        <button
          type="button"
          className="monitor-button"
          disabled={!online || busy}
          onClick={onToggle}
        >
          {busy ? "Sending…" : buttonLabel}
        </button>
      </div>
    </section>
  );
}

function ReportSummary({
  stats,
  online,
  busy,
  error,
  onDownload,
}: {
  stats: MachineStats | null;
  online: boolean;
  busy: boolean;
  error: string;
  onDownload: () => void;
}) {
  const summary = [
    { key: "healthy" as const, label: "Healthy", tone: "healthy" },
    { key: "warning" as const, label: "Warning", tone: "warning" },
    { key: "defect" as const, label: "Defect", tone: "danger" },
  ];
  const number = (value: number | null | undefined) =>
    value === null || value === undefined ? "—" : value.toLocaleString();
  const fixed = (value: number | null | undefined) =>
    value === null || value === undefined ? "—" : value.toFixed(2);

  return (
    <section className="panel report-panel" aria-labelledby="report-title">
      <div className="section-heading report-heading">
        <div>
          <p className="eyebrow">STORED TELEMETRY</p>
          <h2 id="report-title">Reading summary</h2>
        </div>
        <button
          className="report-download"
          type="button"
          onClick={onDownload}
          disabled={!online || busy}
        >
          <Download size={15} />
          {busy ? "Preparing…" : "Export CSV"}
        </button>
      </div>
      <div className="report-total">
        <strong>{stats ? number(stats.total) : "—"}</strong>
        <span>total readings stored by the connected service</span>
      </div>
      <div className="report-counts">
        {summary.map(({ key, label, tone }) => (
          <div className={`report-count ${tone}`} key={key}>
            <span>{label}</span>
            <strong>{stats ? number(stats[key]) : "—"}</strong>
            <small>{stats ? `${stats[`${key}_pct`].toFixed(1)}%` : "—"}</small>
          </div>
        ))}
      </div>
      <div className="report-table-wrap">
        <table className="report-table">
          <thead>
            <tr>
              <th>Sensor</th>
              <th>Average</th>
              <th>Peak</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Temperature</td>
              <td>{fixed(stats?.avg_temperature)} °C</td>
              <td>{fixed(stats?.max_temperature)} °C</td>
            </tr>
            <tr>
              <td>Vibration</td>
              <td>{fixed(stats?.avg_vibration)} mm/s</td>
              <td>{fixed(stats?.max_vibration)} mm/s</td>
            </tr>
            <tr>
              <td>Current</td>
              <td>{fixed(stats?.avg_current)} A</td>
              <td>{fixed(stats?.max_current)} A</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p className="last-defect">Last recorded defect · {stats?.last_defect ?? "None reported"}</p>
      {error && (
        <p className="inline-action-error" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}

function Dashboard() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const historyPage = Math.max(1, Math.min(1_000_000, search.historyPage));
  const historySearch = search.historySearch;
  const historyStatus = HISTORY_STATUSES.includes(search.historyStatus) ? search.historyStatus : "";
  const [apiOrigin, setApiOrigin] = useState("");
  const [connectOpen, setConnectOpen] = useState(false);
  const [monitorBusy, setMonitorBusy] = useState(false);
  const [exportBusy, setExportBusy] = useState(false);
  const [monitorError, setMonitorError] = useState("");
  const [exportError, setExportError] = useState("");
  const { data, online, loading, lastUpdated, error, refresh } = useMachineData(
    apiOrigin,
    historyPage,
    historySearch,
    historyStatus,
  );
  const reading = data?.sensors.reading;
  const previous = data?.sensors.previous;
  const origin = classifyReadingSource(reading?.source ?? data?.status.mode);
  const actualRpm = readActualRpm(reading?.rpm, origin);

  useEffect(() => {
    const configured = getDefaultApiOrigin() || storedApiOrigin();
    if (!configured) return;
    try {
      setApiOrigin(normalizeBackendOrigin(configured));
    } catch {
      setApiOrigin("");
    }
  }, []);

  function updateSearch(
    patch: Partial<{ historyPage: number; historySearch: string; historyStatus: string }>,
    replace = false,
  ) {
    void navigate({
      replace,
      search: (previousSearch) => ({ ...previousSearch, ...patch }),
    });
  }

  async function toggleMonitoring() {
    if (!apiOrigin || !online || !data?.status) return;
    setMonitorBusy(true);
    setMonitorError("");
    try {
      await setMonitoring(apiOrigin, data.status.running ? "stop" : "start");
      refresh();
    } catch {
      setMonitorError("The monitoring command did not reach the FastAPI service.");
    } finally {
      setMonitorBusy(false);
    }
  }

  async function exportReport() {
    if (!apiOrigin || !online) return;
    setExportBusy(true);
    setExportError("");
    try {
      await downloadHistoryReport(apiOrigin);
    } catch {
      setExportError("The CSV report could not be downloaded from the FastAPI service.");
    } finally {
      setExportBusy(false);
    }
  }

  const statusLabel = online ? "API CONNECTED" : apiOrigin ? "API OFFLINE" : "NOT CONNECTED";

  return (
    <div className="app-shell" id="overview">
      <aside className="app-sidebar">
        <div className="sidebar-brand">
          <span className="brand-overline">MACHINE SYSTEMS</span>
          <strong>Condition monitor</strong>
          <span className="brand-subline">Digital twin workspace</span>
        </div>

        <div className="sidebar-section-label">WORKSPACE</div>
        <nav className="sidebar-nav" aria-label="Dashboard sections">
          <a className="nav-item active" href="#overview">
            <Activity size={16} />
            Overview
          </a>
          <a className="nav-item" href="#digital-twin">
            <RotateCw size={16} />
            Digital twin
          </a>
          <a className="nav-item" href="#sensor-trends">
            <Waves size={16} />
            Sensor trends
          </a>
          <a className="nav-item" href="#sensor-history">
            <Radio size={16} />
            History & reports
          </a>
        </nav>

        <div className="sidebar-divider" />
        <div className="asset-mini-card">
          <span className="asset-code">MONITORED ASSET</span>
          <strong>Industrial motor</strong>
          <span className="asset-id">
            <span className="status-dot status-dot-blue" /> Frame 04 · 3-phase
          </span>
        </div>

        <div className="sidebar-bottom">
          <div className="side-connection">
            <span className={`status-dot ${online ? "status-dot-green" : "status-dot-muted"}`} />
            <div>
              <strong>{online ? "Service online" : "Service disconnected"}</strong>
              <small>{statusLabel}</small>
            </div>
          </div>
          <span className="sidebar-footnote">Monitoring only · no motor control</span>
        </div>
      </aside>

      <div className="dashboard-main">
        <header className="topbar">
          <div className="breadcrumb">
            <span>ASSETS</span>
            <i>/</i>
            <strong>FRAME 04</strong>
          </div>
          <div className="topbar-actions">
            <span className={`connection-status ${online ? "connected" : "disconnected"}`}>
              <span className="status-dot" />
              {statusLabel}
            </span>
            {online && data?.status && (
              <button
                className="top-monitor-button"
                type="button"
                disabled={monitorBusy}
                onClick={() => void toggleMonitoring()}
              >
                {monitorBusy
                  ? "Sending…"
                  : data.status.running
                    ? "Pause monitoring"
                    : "Resume monitoring"}
              </button>
            )}
            <button className="connect-button" type="button" onClick={() => setConnectOpen(true)}>
              <span className="connect-button-dot" />
              {online ? "Connection settings" : "Connect API"}
            </button>
          </div>
        </header>

        <main className="dashboard-content">
          <div className="page-intro">
            <div>
              <p className="eyebrow">INDUSTRIAL ASSET INTELLIGENCE</p>
              <h1>Machine health overview</h1>
              <p className="page-description">
                Live telemetry, model assessment, and an interactive view of your blue industrial
                motor.
              </p>
            </div>
            <div className="updated-at">
              <span className={`status-dot ${online ? "status-dot-green" : "status-dot-muted"}`} />
              <div>
                <strong>
                  {online && lastUpdated ? new Date(lastUpdated).toLocaleTimeString() : "—"}
                </strong>
                <small>
                  {loading ? "Connecting…" : online ? "Last API update" : "Waiting for API"}
                </small>
              </div>
            </div>
          </div>

          {!apiOrigin && (
            <div className="notice notice-info" role="status">
              <Radio size={18} />
              <div>
                <strong>No sensor service connected</strong>
                <span>
                  Current values and history stay blank until you connect your FastAPI service.
                </span>
              </div>
              <button type="button" onClick={() => setConnectOpen(true)}>
                Connect service
              </button>
            </div>
          )}
          {apiOrigin && !online && error && (
            <div className="notice notice-danger" role="alert">
              <AlertTriangle size={18} />
              <div>
                <strong>FastAPI service unavailable</strong>
                <span>{error}</span>
              </div>
              <button type="button" onClick={refresh}>
                Retry
              </button>
            </div>
          )}
          {online && origin === "simulation" && (
            <div className="notice notice-warning" role="status">
              <AlertTriangle size={18} />
              <div>
                <strong>Backend simulation · DEMO DATA</strong>
                <span>
                  These values are generated by the supplied simulator, not connected physical
                  sensors.
                </span>
              </div>
            </div>
          )}
          {online && data?.status.mode === "hardware" && !reading && (
            <div className="notice notice-info" role="status">
              <Radio size={18} />
              <div>
                <strong>Hardware mode · waiting for telemetry</strong>
                <span>
                  No sensor reading has reached the service yet; no values are being estimated.
                </span>
              </div>
            </div>
          )}

          <section className="metric-grid" aria-label="Latest sensor and health readings">
            <MetricCard
              label="Temperature"
              value={reading ? reading.temperature.toFixed(1) : "—"}
              unit="°C"
              icon={Thermometer}
              tone="temperature"
              note={
                data?.sensors.thresholds
                  ? `Warn ${data.sensors.thresholds.temperature.warning}°`
                  : "No live reading"
              }
              delta={readingDelta(reading, previous, "temperature")}
            />
            <MetricCard
              label="Vibration"
              value={reading ? reading.vibration.toFixed(2) : "—"}
              unit="mm/s"
              icon={Waves}
              tone="vibration"
              note={
                data?.sensors.thresholds
                  ? `Warn ${data.sensors.thresholds.vibration.warning} mm/s`
                  : "No live reading"
              }
              delta={readingDelta(reading, previous, "vibration")}
            />
            <MetricCard
              label="Current draw"
              value={reading ? reading.current.toFixed(2) : "—"}
              unit="A"
              icon={Zap}
              tone="current"
              note={
                data?.sensors.thresholds
                  ? `Warn ${data.sensors.thresholds.current.warning} A`
                  : "No live reading"
              }
              delta={readingDelta(reading, previous, "current")}
            />
            <MetricCard
              label="Machine health"
              value={data?.prediction ? `${data.prediction.health_score.toFixed(0)}` : "—"}
              unit={data?.prediction ? "/ 100" : undefined}
              icon={ShieldCheck}
              tone={
                data?.prediction?.status === "DEFECT DETECTED"
                  ? "danger"
                  : data?.prediction?.status === "WARNING"
                    ? "warning"
                    : "health"
              }
              note={
                data?.prediction
                  ? `${data.prediction.status} · ${data.prediction.confidence.toFixed(1)}% confidence`
                  : "No model result"
              }
            />
          </section>

          <div className="source-line">
            <SourcePill
              source={reading?.source}
              mode={data?.status.mode}
              online={online}
              hasReading={Boolean(reading)}
            />
            <span>
              {reading?.device_id
                ? `Device · ${reading.device_id}`
                : "Individual device identifiers are not returned by the current API"}
            </span>
            {reading?.local_time && <span>Reading time · {reading.local_time}</span>}
          </div>

          <MotorTwin actualRpm={actualRpm} />

          <div className="analysis-layout">
            <PredictionSummary prediction={data?.prediction ?? null} model={data?.model ?? null} />
            <PipelinePanel
              online={online}
              mode={data?.status.mode}
              readingSource={reading?.source}
              hasReading={Boolean(reading)}
              running={Boolean(data?.status.running)}
              busy={monitorBusy}
              onToggle={() => void toggleMonitoring()}
              error={monitorError}
            />
          </div>

          <div id="sensor-trends" className="anchor-section">
            <SensorCharts
              readings={data?.chartHistory ?? []}
              thresholds={data?.sensors.thresholds}
              online={online}
            />
          </div>

          <HistoryTable
            result={data?.history ?? null}
            online={online}
            page={historyPage}
            search={historySearch}
            status={historyStatus}
            onPageChange={(page) => updateSearch({ historyPage: page })}
            onSearchChange={(search) =>
              updateSearch({ historySearch: search, historyPage: 1 }, true)
            }
            onStatusChange={(status) => updateSearch({ historyStatus: status, historyPage: 1 })}
          />

          <ReportSummary
            stats={data?.stats ?? null}
            online={online}
            busy={exportBusy}
            error={exportError}
            onDownload={() => void exportReport()}
          />

          <footer className="dashboard-footer">
            <span>
              <span className="footer-mark" /> MACHINE CONDITION MONITOR
            </span>
            <span>
              Prediction is advisory · verify against physical inspection and validated data
            </span>
          </footer>
        </main>
      </div>

      <ConnectBackendDialog
        open={connectOpen}
        currentOrigin={apiOrigin}
        onClose={() => setConnectOpen(false)}
        onConnected={(origin) => {
          setApiOrigin(origin);
          setMonitorError("");
          setExportError("");
        }}
        onDisconnected={() => {
          setApiOrigin("");
          setMonitorError("");
          setExportError("");
        }}
      />
    </div>
  );
}
