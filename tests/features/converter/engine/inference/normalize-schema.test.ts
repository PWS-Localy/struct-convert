import { describe, expect, it } from "vitest";
import { normalizeSchema, validateSchema } from "../../../../../src/features/converter/engine/inference/normalize-schema";
import { inferType } from "../../../../../src/features/converter/engine/inference/infer-type";
import type { TypeSchema } from "../../../../../src/features/converter/engine/inference/schema";

const of = (value: unknown) => inferType(value).schema;
const union = (...variants: TypeSchema[]): TypeSchema => ({ kind: "union", variants });

describe("normalizeSchema", () => {
  it("flattens, deduplicates and sorts unions", () => {
    expect(normalizeSchema(union(of("x"), union(of(1), of("y"))))).toEqual(
      union({ kind: "number", integer: true }, { kind: "string" }),
    );
  });

  it("collapses a union containing any", () => {
    expect(normalizeSchema(union(of(1), { kind: "any" }))).toEqual({ kind: "any" });
  });

  it("merges object variants", () => {
    const result = normalizeSchema(union(of({ a: 1, b: null, c: [1] }), of({ a: null, b: "x", c: [] })));
    expect(result).toMatchObject({
      kind: "object",
      sampleCount: 2,
      properties: { a: { nullable: true }, b: { nullable: true }, c: { type: { items: { kind: "number" } } } },
    });
  });

  it.each([
    [[1], ["x"], { kind: "union" }],
    [[], ["x"], { kind: "string" }],
    [[true], [false], { kind: "boolean" }],
  ])("merges array variants %j and %j", (a, b, items) => {
    expect(normalizeSchema(union(of(a), of(b)))).toMatchObject({ kind: "array", items });
  });

  it("moves null out of a field union into nullable", () => {
    const schema = of({ a: 1 }) as Extract<TypeSchema, { kind: "object" }>;
    schema.properties.a.type = union({ kind: "null" }, of(1), of("x"));
    expect(normalizeSchema(schema)).toMatchObject({
      properties: { a: { nullable: true, type: { kind: "union", variants: [{ kind: "number" }, { kind: "string" }] } } },
    });
  });
});

describe("validateSchema", () => {
  const field = { type: { kind: "string" }, optional: false, nullable: false, presentCount: 1, totalCount: 1 };
  const object = (patch: object) => ({ kind: "object", sampleCount: 1, properties: { a: { ...field, ...patch } } });
  const array = (patch: object) => ({
    kind: "array", items: { kind: "string" }, minLength: 1, maxLength: 1, sampleCount: 1, empty: false, ...patch,
  });

  it.each([
    null,
    { kind: "string", integer: true },
    { kind: "number", integer: "yes" },
    { kind: "bson", bsonType: "nope" },
    { kind: "union", variants: [] },
    { kind: "object", sampleCount: 0, properties: {} },
    { kind: "object", sampleCount: 1, properties: null },
    { kind: "object", sampleCount: 1, properties: { a: null } },
    object({ optional: 1 }),
    object({ nullable: 1 }),
    object({ presentCount: 0 }),
    object({ totalCount: 0 }),
    object({ totalCount: 2 }),
    object({ presentCount: 2 }),
    object({ optional: true }),
    array({ sampleCount: 0 }),
    array({ minLength: -1 }),
    array({ minLength: 2 }),
    array({ empty: "no" }),
    array({ empty: true }),
    array({ empty: true, minLength: 0, maxLength: 0 }),
  ])("rejects %j", (schema) => {
    expect(() => validateSchema(schema)).toThrow();
  });

  it("detects cycles and bad options", () => {
    const cyclic: any = { kind: "union", variants: [] };
    cyclic.variants.push(cyclic);
    expect(() => validateSchema(cyclic)).toThrow(/Circular/);
    expect(() => validateSchema({ kind: "string" }, { maxDepth: 0 })).toThrow(TypeError);
  });
});
