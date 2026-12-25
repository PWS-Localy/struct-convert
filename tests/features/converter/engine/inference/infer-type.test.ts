import { describe, expect, it } from "vitest";
import { parseJson } from "../../../../../src/features/converter/engine/parser/json-parser";

describe("parseJson", () => {
  it.each([
    ['{"a":1}', "object"],
    ["[1]", "array"],
    ['"x"', "string"],
    ["1", "number"],
    ["true", "boolean"],
    ["null", "null"],
  ])("detects the root kind of %s", (input, rootKind) => {
    expect(parseJson(input)).toMatchObject({ success: true, value: { rootKind } });
  });

  it.each(["", "  \n "])("rejects blank input", (input) => {
    expect(parseJson(input)).toMatchObject({
      success: false,
      error: { code: "INVALID_JSON", line: 1, column: 1, position: 0 },
    });
  });

  it.each(['{"a":}', '{"a":1,}', '{"a":1} x'])("rejects malformed input %s", (input) => {
    expect(parseJson(input)).toMatchObject({ success: false, error: { name: "JsonInputError" } });
  });
});
