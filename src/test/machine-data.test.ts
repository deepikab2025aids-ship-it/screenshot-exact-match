import { describe, expect, it } from "vitest";

import { classifyReadingSource, readActualRpm } from "../lib/machine-data";

describe("machine telemetry labels", () => {
  it("recognizes the supplied backend's hardware source values", () => {
    expect(classifyReadingSource("http")).toBe("hardware");
    expect(classifyReadingSource("mqtt")).toBe("hardware");
  });

  it("keeps simulator data separate from hardware telemetry", () => {
    expect(classifyReadingSource("simulation")).toBe("simulation");
    expect(classifyReadingSource(undefined)).toBe("unknown");
  });

  it("uses RPM as physical telemetry only when hardware supplied a valid number", () => {
    expect(readActualRpm(900, "hardware")).toBe(900);
    expect(readActualRpm(900, "simulation")).toBeNull();
    expect(readActualRpm(Number.NaN, "hardware")).toBeNull();
  });
});
