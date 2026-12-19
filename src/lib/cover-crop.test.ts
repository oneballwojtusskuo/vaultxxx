import { describe, expect, it } from "vitest";
import { coverOutputSize } from "./cover-crop";

describe("cover crop output", () => {
  it("preserves portrait proportions without enlarging the source", () => {
    expect(coverOutputSize(800, 1200)).toEqual({ width: 800, height: 1200 });
  });
  it("preserves landscape proportions while limiting export size", () => {
    expect(coverOutputSize(4000, 3000)).toEqual({ width: 2000, height: 1500 });
  });
  it("preserves square crops", () => {
    expect(coverOutputSize(3000, 3000)).toEqual({ width: 2000, height: 2000 });
  });
  it("rejects empty or non-finite crops", () => {
    for (const value of [0, -1, Infinity, NaN]) expect(() => coverOutputSize(value, 100)).toThrow();
  });
});
