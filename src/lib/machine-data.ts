export type ReadingOrigin = "hardware" | "simulation" | "unknown";

const HARDWARE_SOURCES = new Set(["hardware", "http", "mqtt"]);

export function classifyReadingSource(source: string | null | undefined): ReadingOrigin {
  const normalized = source?.trim().toLowerCase();
  if (!normalized) return "unknown";
  if (HARDWARE_SOURCES.has(normalized)) return "hardware";
  if (normalized === "simulation" || normalized === "sim") return "simulation";
  return "unknown";
}

export function readActualRpm(value: unknown, origin: ReadingOrigin): number | null {
  if (origin !== "hardware" || typeof value !== "number" || !Number.isFinite(value) || value < 0) {
    return null;
  }
  return value;
}

export function originLabel(origin: ReadingOrigin): string {
  if (origin === "hardware") return "Hardware telemetry";
  if (origin === "simulation") return "Backend simulation · demo data";
  return "Source not reported";
}
