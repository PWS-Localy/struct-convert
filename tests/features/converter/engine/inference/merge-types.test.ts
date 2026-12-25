import { describe, expect, it } from "vitest";
import { mergeTypes, type MergeContext } from "../../../../../src/features/converter/engine/inference/merge-types";
import { inferType } from "../../../../../src/features/converter/engine/inference/infer-type";
import type { TypeSchema } from "../../../../../src/features/converter/engine/inference/schema";

const context = (strategy: MergeContext["strategy"] = "union"): MergeContext => ({ strategy, warnings: [] });
const of = (value: unknown) => inferType(value).schema;
const merge = (a: unknown, b: unknown) => mergeTypes(of(a), of(b), context());
const oid: TypeSchema = { kind: "bson", bsonType: "objectId" };

describe("mergeTypes", () => {
  it.each(["x", true, null, 1])("keeps the same kind for %j", (value) => {
    expect(merge(value, value)).toEqual(of(value));
  });

  it("returns any when either side is any", () => {
    expect(mergeTypes({ kind: "any" }, of(1), context())).toEqual({ kind: "any" });
  });

  it("merges objects and tracks optional and nullable fields", () => {
    expect(merge({ a: 1, b: null, c: "x" }, { a: null, b: 2 })).toMatchObject({
      sampleCount: 2,
      properties: {
        a: { nullable: true, optional: false, type: { kind: "number" } },
        b: { nullable: true, optional: false, type: { kind: "number" } },
        c: { nullable: false, optional: true },
      },
    });
  });

  it.each([
    [[], [1]],
    [[1], []],
  ])("keeps item type when merging %j with %j", (a, b) => {
    expect(merge(a, b)).toMatchObject({ items: { kind: "number" }, minLength: 0, maxLength: 1, empty: false });
  });

  it("merges two non-empty arrays", () => {
    expect(merge([1], [1.5, 2])).toMatchObject({ items: { integer: false }, minLength: 1, maxLength: 2 });
  });

  it("keeps matching BSON types and unions different ones", () => {
    expect(mergeTypes(oid, oid, context())).toEqual(oid);
    expect(mergeTypes(oid, { kind: "bson", bsonType: "numberInt" }, context())).toMatchObject({ kind: "union" });
  });

  it("extends an existing union", () => {
    const union = merge(1, "x");
    const ctx = context();
    const result = mergeTypes(union, of(true), ctx) as Extract<TypeSchema, { kind: "union" }>;
    expect(result.variants).toHaveLength(3);
    expect(ctx.warnings[0]?.code).toBe("TYPE_CONFLICT");
    expect(mergeTypes(union, of(2.5), context())).toMatchObject({ kind: "union" });
  });

  it("applies the strategy when extending a union", () => {
    const union = merge(1, "x");
    expect(mergeTypes(union, of(true), context("any"))).toEqual({ kind: "any" });
    expect(() => mergeTypes(union, of(true), context("strict"))).toThrow(/Type conflict/);
  });
});
