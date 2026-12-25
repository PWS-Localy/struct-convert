import { describe, expect, it } from "vitest";
import { inferValue } from "../../../../../src/features/converter/engine/inference/infer-value";
import { inferObject } from "../../../../../src/features/converter/engine/inference/infer-object";
import type { InferenceWarning } from "../../../../../src/features/converter/engine/inference/schema";

describe("inferValue with non-JSON values", () => {
  it.each([NaN, undefined, new Date(), () => 1])("falls back to any for %s", (value) => {
    const warnings: InferenceWarning[] = [];
    expect(inferValue(value, { warnings, strategy: "union" }, warnings)).toEqual({ kind: "any" });
    expect(warnings[0]?.code).toBe("UNKNOWN_TYPE");
  });
});

describe("inferObject", () => {
  it("throws without samples", () => {
    expect(() => inferObject([], { warnings: [], strategy: "union" }, [])).toThrow(/zero samples/);
  });
});
