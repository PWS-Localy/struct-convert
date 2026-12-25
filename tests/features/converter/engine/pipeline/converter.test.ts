import { describe, expect, it } from "vitest";
import { convertJsonToGo } from "../../../../../src/features/converter/engine/pipeline/converter";
import type { ConverterOptions } from "../../../../../src/features/converter/engine/pipeline/converter.types";

const convert = (value: unknown, options: ConverterOptions = {}) =>
  convertJsonToGo({ input: JSON.stringify(value) }, options);
const code = (value: unknown, options: ConverterOptions = {}) => convert(value, options).data?.code;

describe("convertJsonToGo", () => {
  it("generates nested structs", () => {
    expect(code({ id: 1, profile: { age: 25 } }, { structName: "User" })).toBe(
      'type User struct {\n\tID int64 `json:"id"`\n\tProfile UserProfile `json:"profile"`\n}\n\n' +
        'type UserProfile struct {\n\tAge int64 `json:"age"`\n}',
    );
  });

  it.each([
    ["never", "string", "string"],
    ["missing", "*string", "string"],
    ["nullable", "string", "*string"],
    ["both", "*string", "*string"],
  ] as const)("applies pointer strategy %s", (pointerStrategy, missing, nullable) => {
    const output = code([{ m: "x", n: "y" }, { n: null }], { pointerStrategy });
    expect(output).toContain(`M ${missing} `);
    expect(output).toContain(`N ${nullable} `);
  });

  it("handles union fields", () => {
    const input = [{ a: 1 }, { a: "x" }];
    expect(code(input)).toContain("A any ");
    expect(convert(input, { unionStrategy: "error" })).toMatchObject({
      success: false,
      error: { code: "GENERATION_ERROR" },
    });
  });

  it("maps Extended JSON to BSON types and adds imports", () => {
    const output = code(
      { _id: { $oid: "507f1f77bcf86cd799439011" }, at: { $date: "2026-01-01T00:00:00Z" } },
      { bsonTag: true },
    );
    expect(output).toContain('"go.mongodb.org/mongo-driver/v2/bson"');
    expect(output).toContain('"time"');
    expect(output).toContain('ID bson.ObjectID `json:"_id" bson:"_id"`');
    expect(output).toContain("At time.Time ");
  });

  it.each([
    ["", "INVALID_INPUT"],
    ["{bad}", "INVALID_JSON"],
  ])("returns an error for %j", (input, errorCode) => {
    expect(convertJsonToGo({ input })).toMatchObject({ success: false, error: { code: errorCode } });
  });

  it.each([
    [[1, 2], "type Example []int64"],
    [["a"], "type Example []string"],
    [[[1.5]], "type Example [][]float64"],
    [[1, "a"], "type Example []any"],
    [[], "type Example []any"],
  ])("declares a slice type for the root array %j", (input, expected) => {
    expect(code(input)).toBe(expected);
  });

  it("does not add a slice type when a struct is generated", () => {
    expect(code([{ a: 1 }])).not.toContain("[]");
  });
});