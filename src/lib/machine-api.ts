export interface MachineReading {
  id?: number;
  timestamp?: string;
  local_time?: string;
  temperature: number;
  vibration: number;
  current: number;
  rpm?: number | null;
  source?: string;
  device_id?: string | null;
  status?: string;
  confidence?: number;
  health_score?: number;
  probabilities?: Record<string, number>;
}

export interface SensorLimit {
  warning: number;
  critical: number;
  unit: string;
}

export interface SensorLimits {
  temperature: SensorLimit;
  vibration: SensorLimit;
  current: SensorLimit;
}

export interface MachinePrediction extends MachineReading {
  status: string;
  confidence: number;
  health_score: number;
  probabilities: Record<string, number>;
  indication?: string;
  analysis?: Array<{
    sensor: string;
    value: number;
    unit: string;
    level: string;
    message: string;
  }>;
}

export interface ModelInfo {
  data_source: string;
  test_accuracy: number;
  samples?: number;
  features?: string[];
  trained_at?: string;
}

export interface MachineStats {
  total: number;
  healthy: number;
  warning: number;
  defect: number;
  healthy_pct: number;
  warning_pct: number;
  defect_pct: number;
  avg_temperature: number | null;
  max_temperature: number | null;
  avg_vibration: number | null;
  max_vibration: number | null;
  avg_current: number | null;
  max_current: number | null;
  first_reading: string | null;
  last_defect: string | null;
}

export interface MachineStatus {
  running: boolean;
  mode: string;
  interval_seconds: number;
  started_at: string | null;
  last_error: string | null;
}

export interface HistoryResult {
  items: MachineReading[];
  total: number;
  page: number;
  page_size: number;
  pages: number;
}

export interface DashboardSnapshot {
  sensors: {
    reading: MachineReading | null;
    previous: MachineReading | null;
    thresholds: SensorLimits;
  };
  chartHistory: MachineReading[];
  history: HistoryResult;
  prediction: MachinePrediction | null;
  model: ModelInfo | null;
  stats: MachineStats | null;
  status: MachineStatus;
}

const API_ORIGIN_STORAGE_KEY = "machine-defect-api-origin";
const DEFAULT_API_ORIGIN =
  import.meta.env["VITE_MACHINE_API_URL"] ?? "https://machine-defect-backend.onrender.com";

export function getDefaultApiOrigin(): string {
  return DEFAULT_API_ORIGIN;
}

export function normalizeBackendOrigin(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) throw new Error("Enter a backend address.");

  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    throw new Error("Enter a full address beginning with http:// or https://.");
  }

  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new Error("Use an http:// or https:// address.");
  }
  const hostname = url.hostname.toLowerCase().replace(/^\[|\]$/g, "");
  const isLocalhost = ["localhost", "127.0.0.1", "::1"].includes(hostname);
  if (url.protocol === "http:" && !isLocalhost) {
    throw new Error("Use HTTPS for deployed services. HTTP is allowed only for localhost testing.");
  }
  if (url.username || url.password || url.search || url.hash) {
    throw new Error("Use only the backend address, without credentials or extra URL details.");
  }

  const path = url.pathname.replace(/\/+$/, "").replace(/\/api$/i, "");
  return `${url.origin}${path}`;
}

export function apiBaseFromOrigin(origin: string): string {
  return `${normalizeBackendOrigin(origin)}/api`;
}

export function storedApiOrigin(): string {
  if (typeof window === "undefined") return "";
  const stored = window.localStorage.getItem(API_ORIGIN_STORAGE_KEY);
  const raw = DEFAULT_API_ORIGIN || stored || "";
  if (!raw) return "";
  try {
    return normalizeBackendOrigin(raw);
  } catch {
    return "";
  }
}

export function saveApiOrigin(origin: string): void {
  if (typeof window !== "undefined") {
    window.localStorage.setItem(API_ORIGIN_STORAGE_KEY, origin);
  }
}

export function clearApiOrigin(): void {
  if (typeof window !== "undefined") {
    window.localStorage.removeItem(API_ORIGIN_STORAGE_KEY);
  }
}

async function getJson<T>(
  origin: string,
  path: string,
  params?: Record<string, string>,
  signal?: AbortSignal,
): Promise<T> {
  const url = new URL(`${apiBaseFromOrigin(origin)}${path}`);
  if (params) {
    for (const [key, value] of Object.entries(params)) {
      if (value) url.searchParams.set(key, value);
    }
  }
  const response = await fetch(url, {
    ...(signal ? { signal } : {}),
    headers: { Accept: "application/json" },
  });
  if (!response.ok) throw new Error(`Backend returned ${response.status}.`);
  return (await response.json()) as T;
}

export async function checkBackend(origin: string): Promise<void> {
  try {
    const response = await fetch(`${apiBaseFromOrigin(origin)}/health`, {
      headers: { Accept: "application/json" },
    });
    if (!response.ok) throw new Error("The service did not confirm its health check.");
    const result = (await response.json()) as { ok?: boolean };
    if (result.ok !== true) throw new Error("The service did not confirm its health check.");
  } catch (reason) {
    if (reason instanceof Error && reason.message.includes("health check")) throw reason;
    throw new Error("Could not reach the FastAPI service. Check its URL, availability, and CORS settings.");
  }
}

async function getHistory(
  origin: string,
  params: Record<string, string>,
  signal: AbortSignal,
): Promise<HistoryResult> {
  return getJson<HistoryResult>(origin, "/sensors/history", params, signal);
}

export async function loadDashboard(
  origin: string,
  historyPage: number,
  historySearch: string,
  historyStatus: string,
  signal: AbortSignal,
): Promise<DashboardSnapshot> {
  const historyParams = {
    page: "1",
    page_size: "200",
    search: historySearch,
    status: historyStatus,
  };
  const chartParams = { page: "1", page_size: "200" };

  const [sensors, chart, history, predictionResponse, status] = await Promise.all([
    getJson<DashboardSnapshot["sensors"]>(origin, "/sensors/latest", undefined, signal),
    getHistory(origin, chartParams, signal),
    getHistory(origin, historyParams, signal),
    getJson<{ prediction: MachinePrediction | null; model: ModelInfo | null }>(
      origin,
      "/predictions/latest",
      undefined,
      signal,
    ),
    getJson<MachineStatus>(origin, "/simulation/status", undefined, signal),
  ]);

  const hardwareChart = chart.items.filter((reading) => classifyReadingSource(reading.source) === "hardware");
  const hardwareHistory = history.items.filter((reading) => classifyReadingSource(reading.source) === "hardware");
  const pageSize = 8;
  const pages = Math.max(1, Math.ceil(hardwareHistory.length / pageSize));
  const page = Math.min(historyPage, pages);
  const start = (page - 1) * pageSize;
  const average = (field: "temperature" | "vibration" | "current") =>
    hardwareChart.length
      ? hardwareChart.reduce((sum, item) => sum + item[field], 0) / hardwareChart.length
      : null;
  const maximum = (field: "temperature" | "vibration" | "current") =>
    hardwareChart.length ? Math.max(...hardwareChart.map((item) => item[field])) : null;
  const defect = hardwareChart.find((item) => item.status === "DEFECT DETECTED");
  const total = hardwareChart.length;
  const stats: MachineStats | null = total
    ? {
        total,
        healthy: hardwareChart.filter((item) => item.status === "HEALTHY").length,
        warning: hardwareChart.filter((item) => item.status === "WARNING").length,
        defect: hardwareChart.filter((item) => item.status === "DEFECT DETECTED").length,
        healthy_pct: 0,
        warning_pct: 0,
        defect_pct: 0,
        avg_temperature: average("temperature"),
        max_temperature: maximum("temperature"),
        avg_vibration: average("vibration"),
        max_vibration: maximum("vibration"),
        avg_current: average("current"),
        max_current: maximum("current"),
        first_reading: hardwareChart.at(-1)?.local_time ?? null,
        last_defect: defect?.local_time ?? null,
      }
    : null;
  if (stats) {
    stats.healthy_pct = (stats.healthy / total) * 100;
    stats.warning_pct = (stats.warning / total) * 100;
    stats.defect_pct = (stats.defect / total) * 100;
  }
  const latestHardware = hardwareChart[0] ?? null;
  const previousHardware = hardwareChart[1] ?? null;

  return {
    sensors: {
      ...sensors,
      reading:
        classifyReadingSource(sensors.reading?.source) === "hardware"
          ? sensors.reading
          : latestHardware,
      previous:
        classifyReadingSource(sensors.previous?.source) === "hardware"
          ? sensors.previous
          : previousHardware,
    },
    chartHistory: hardwareChart.slice(0, 40),
    history: {
      ...history,
      items: hardwareHistory.slice(start, start + pageSize),
      total: hardwareHistory.length,
      page,
      page_size: pageSize,
      pages,
    },
    prediction:
      classifyReadingSource(predictionResponse.prediction?.source) === "hardware"
        ? predictionResponse.prediction
        : latestHardware?.status && latestHardware.confidence !== undefined &&
            latestHardware.health_score !== undefined && latestHardware.probabilities
          ? {
              ...latestHardware,
              status: latestHardware.status,
              confidence: latestHardware.confidence,
              health_score: latestHardware.health_score,
              probabilities: latestHardware.probabilities,
            }
          : null,
    model: predictionResponse.model,
    stats,
    status,
  };
}

export async function setMonitoring(origin: string, action: "start" | "stop"): Promise<void> {
  const response = await fetch(`${apiBaseFromOrigin(origin)}/simulation/${action}`, {
    method: "POST",
    headers: { Accept: "application/json" },
  });
  if (!response.ok) throw new Error("The monitoring command was not accepted.");
}

export async function downloadHistoryReport(origin: string): Promise<void> {
  const response = await fetch(`${apiBaseFromOrigin(origin)}/reports/export`);
  if (!response.ok) throw new Error("The report could not be downloaded.");
  const blob = await response.blob();
  const disposition = response.headers.get("content-disposition") ?? "";
  const filename = /filename="([^"]+)"/i.exec(disposition)?.[1] ?? "sensor_history.csv";
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = objectUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(objectUrl);
}
