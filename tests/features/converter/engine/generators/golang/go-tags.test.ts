import { describe, expect, it } from "vitest";
import { formatGoTag } from "../../../../../../src/features/converter/engine/generators/golang/go-tags";

describe("formatGoTag", () => {
  it("creates a json tag by default", () => {
    expect(formatGoTag("name")).toBe('`json:"name"`');
  });

  it("supports bson and omitempty", () => {
    expect(formatGoTag("name", { bson: true, omitempty: true })).toBe(
      '`json:"name,omitempty" bson:"name,omitempty"`',
    );
  });

  it("returns an empty string when all tags are off", () => {
    expect(formatGoTag("name", { json: false })).toBe("");
  });
});
