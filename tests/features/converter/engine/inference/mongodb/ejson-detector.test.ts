import { describe, expect, it } from "vitest";
import { detectEjson } from "../../../../../../src/features/converter/engine/inference/mongodb/ejson-detector";

describe("detectEjson", () => {
  it.each([
    [{ $oid: "507f1f77bcf86cd799439011" }, "objectId"],
    [{ $date: "2026-01-01T00:00:00Z" }, "date"],
    [{ $date: { $numberLong: "0" } }, "date"],
    [{ $numberInt: "5" }, "numberInt"],
    [{ $numberLong: "5" }, "numberLong"],
    [{ $numberDouble: "Infinity" }, "numberDouble"],
    [{ $numberDecimal: "9.99" }, "numberDecimal"],
    [{ $binary: { base64: "aGk=", subType: "00" } }, "binary"],
    [{ $timestamp: { t: 1, i: 1 } }, "timestamp"],
  ])("detects %j", (input, type) => {
    expect(detectEjson(input)?.type).toBe(type);
  });

  it.each([
    { $oid: "123" },
    { $date: "2026-02-30T00:00:00Z" },
    { $numberInt: "2147483648" },
    { $oid: "507f1f77bcf86cd799439011", extra: 1 },
    { name: "plain" },
  ])("ignores %j", (input) => {
    expect(detectEjson(input)).toBeNull();
  });
});

describe("detectEjson edge cases", () => {
  const oid = { $oid: "507f1f77bcf86cd799439011" };

  it.each([
    [{ $regularExpression: { pattern: "a", options: "im" } }, "regularExpression"],
    [{ $minKey: 1 }, "minKey"],
    [{ $maxKey: 1 }, "maxKey"],
    [{ $undefined: true }, "undefined"],
    [{ $symbol: "a" }, "symbol"],
    [{ $code: "f()" }, "code"],
    [{ $code: "f()", $scope: {} }, "code"],
    [{ $dbPointer: { $ref: "c", $id: oid } }, "dbPointer"],
    [{ $numberDouble: 1.5 }, "numberDouble"],
    [{ $numberDecimal: "NaN" }, "numberDecimal"],
    [{ $binary: { base64: "YQ==", subType: "00" } }, "binary"],
    [{ $date: "2026-01-01T00:00:00+07:00" }, "date"],
  ])("detects %j", (input, type) => {
    expect(detectEjson(input)?.type).toBe(type);
  });

  it.each([
    "text",
    { $code: 1, $scope: {} },
    { $numberDouble: true },
    { $numberDecimal: 1 },
    { $numberLong: "9223372036854775808" },
    { $date: "yesterday" },
    { $date: "2026-13-01T00:00:00Z" },
    { $date: "2026-01-01T00:00:00+24:00" },
    { $binary: { base64: "a", subType: "00" } },
    { $binary: { base64: "!!!!", subType: "00" } },
    { $regularExpression: { pattern: "a", options: "ii" } },
    { $regularExpression: { pattern: 1, options: "" } },
    { $regularExpression: {} },
    { $dbPointer: {} },
    { $unknown: 1 },
  ])("ignores %j", (input) => {
    expect(detectEjson(input)).toBeNull();
  });
});
