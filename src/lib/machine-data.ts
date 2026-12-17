export type ReadingOrigin = "hardware" | "simulation" | "unknown";

export interface SourceTaggedReading {
  source?: string | null;
}

const HARDWARE_SOURCES = new Set(["hardware", "http", "mqtt"]);

export function classifyReadingSource(source: string | null | undefined): ReadingOrigin {
  const normalized = source?.trim().toLowerCase();
  if (!normalized) return "unknown";
  if (HARDWARE_SOURCES.has(normalized)) return "hardware";
  if (normalized === "simulation" || normalized === "sim") return "simulation";
  return "unknown";
}

export function isHardwareReading(reading: SourceTaggedReading | null | undefined): boolean {
  return classifyReadingSource(reading?.source) === "hardware";
}

export function hardwareReadingsOnly<T extends SourceTaggedReading>(readings: T[]): T[] {
  return readings.filter(isHardwareReading);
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
