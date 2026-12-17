import { describe, expect, it } from "vitest";

import {
  classifyReadingSource,
  hardwareReadingsOnly,
  readActualRpm,
} from "../lib/machine-data";

describe("machine telemetry labels", () => {
  it("recognizes the supplied backend's hardware source values", () => {
    expect(classifyReadingSource("http")).toBe("hardware");
    expect(classifyReadingSource("mqtt")).toBe("hardware");
  });

  it("keeps simulator data separate from hardware telemetry", () => {
    expect(classifyReadingSource("simulation")).toBe("simulation");
    expect(classifyReadingSource(undefined)).toBe("unknown");
  });

  it("only allows explicitly hardware-sourced readings into sensor displays", () => {
    const readings = [
      { id: 1, source: "mqtt" },
      { id: 2, source: "simulation" },
      { id: 3 },
    ];

    expect(hardwareReadingsOnly(readings)).toEqual([{ id: 1, source: "mqtt" }]);
  });

  it("uses RPM as physical telemetry only when hardware supplied a valid number", () => {
    expect(readActualRpm(900, "hardware")).toBe(900);
    expect(readActualRpm(900, "simulation")).toBeNull();
    expect(readActualRpm(Number.NaN, "hardware")).toBeNull();
  });
});
