import { describe, expect, it } from "vitest";
import { generateGo, type GoSchema } from "../../../../../../src/features/converter/engine/generators/golang/go-generator";
import { toGoSchema } from "../../../../../../src/features/converter/engine/generators/golang/go-schema-adapter";
import { mapGoType, mapGoFieldType } from "../../../../../../src/features/converter/engine/generators/golang/go-type-mapper";
import { inferType } from "../../../../../../src/features/converter/engine/inference/infer-type";
import { EJSON_TYPES } from "../../../../../../src/features/converter/engine/inference/mongodb/ejson-types";
import type { FieldSchema, TypeSchema } from "../../../../../../src/features/converter/engine/inference/schema";

const root = (schema: GoSchema, options = {}) => generateGo(schema, { rootName: "User", ...options });

describe("generateGo", () => {
  it.each(EJSON_TYPES)("renders the BSON type %s", (bsonType) => {
    const output = root({ type: "bson", bsonType });
    expect(output).toContain(`type User ${mapGoType({ kind: "bson", bsonType })}`);
  });

  it.each([
    [{ type: "string" }, "type User string"],
    [{ type: "boolean" }, "type User bool"],
    [{ type: "number" }, "type User float64"],
    [{ type: "null" }, "type User any"],
    [{ type: "object", properties: {} }, "type User struct {\n\n}"],
  ] as [GoSchema, string][])("renders root %j", (schema, expected) => {
    expect(root(schema)).toBe(expected);
  });

  it("renders empty nested objects as maps", () => {
    expect(root({ type: "object", properties: { meta: { type: { type: "object", properties: {} } } } })).toContain(
      "Meta map[string]any",
    );
  });

  it("declares a variable for root arrays", () => {
    const schema: GoSchema = { type: "array", items: { type: "string" } };
    expect(root(schema, { includeVariable: true })).toBe("var users []string");
    expect(root(schema, { includeVariable: true, variableName: "list" })).toBe("var list []string");
  });
});

describe("toGoSchema", () => {
  it.each([null, true, [1], [1, "x"], { a: 1 }, { $numberInt: "1" }])("adapts %j", (value) => {
    expect(toGoSchema(inferType(value).schema)).toHaveProperty("type");
  });

  it("adapts any", () => {
    expect(toGoSchema({ kind: "any" })).toEqual({ type: "any" });
  });
});

describe("mapGoType", () => {
  it.each([
    [{ kind: "string" }, "string"],
    [{ kind: "number", integer: true }, "int64"],
    [{ kind: "number" }, "float64"],
    [{ kind: "boolean" }, "bool"],
    [{ kind: "any" }, "any"],
    [{ kind: "union", variants: [] }, "any"],
  ] as [TypeSchema, string][])("maps %j", (schema, expected) => {
    expect(mapGoType(schema)).toBe(expected);
  });

  it("maps arrays and objects", () => {
    const object = inferType({ a: 1 }).schema;
    expect(mapGoType(object)).toBe("map[string]any");
    expect(mapGoType(object, { resolveObjectTypeName: () => "User" })).toBe("User");
    expect(mapGoType(inferType(["x"]).schema)).toBe("[]string");
    expect(mapGoType(inferType({}).schema)).toBe("map[string]any");
  });

  it("can reject unions", () => {
    expect(() => mapGoType({ kind: "union", variants: [] }, {}, { unionStrategy: "error" })).toThrow();
  });

  it("uses pointers for optional fields", () => {
    const field: FieldSchema = { type: { kind: "string" }, optional: true, nullable: false, presentCount: 1, totalCount: 2 };
    expect(mapGoFieldType(field)).toBe("*string");
    expect(mapGoFieldType({ ...field, optional: false })).toBe("string");
  });
});
