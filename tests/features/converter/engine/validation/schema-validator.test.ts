import { describe, expect, it } from "vitest";
import { inferType } from "../../../../../src/features/converter/engine/inference/infer-type";
import { validateSchemaConstraints } from "../../../../../src/features/converter/engine/validation/schema-validator";

const codes = (input: unknown, constraints = {}) =>
  validateSchemaConstraints(inferType(input).schema, constraints).issues.map((issue) => issue.code);

describe("validateSchemaConstraints", () => {
  it("accepts an inferred schema", () => {
    expect(validateSchemaConstraints(inferType({ a: [{ b: 1 }] }).schema)).toEqual({ valid: true, issues: [] });
  });

  it("rejects an unknown kind", () => {
    expect(validateSchemaConstraints({ kind: "nope" })).toMatchObject({
      valid: false,
      issues: [{ code: "UNKNOWN_KIND" }],
    });
  });

  it("reports constraint violations", () => {
    expect(codes({ a: 1, b: 2 }, { maxObjectProperties: 1 })).toContain("MAX_PROPERTIES_EXCEEDED");
    expect(codes([1, "x"], { allowUnion: false })).toContain("UNION_NOT_ALLOWED");
    expect(codes({ a: null }, { allowNullable: false })).toContain("NULLABLE_NOT_ALLOWED");
    expect(codes({ a: { b: { c: 1 } } }, { maxDepth: 1 })).toContain("MAX_DEPTH_EXCEEDED");
  });

  it("throws on an invalid configuration", () => {
    expect(() => validateSchemaConstraints({ kind: "string" }, { maxDepth: 0 })).toThrow(TypeError);
  });
});
