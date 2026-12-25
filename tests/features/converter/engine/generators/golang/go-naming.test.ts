import { describe, expect, it } from "vitest";
import { toGoExportedName, uniqueGoName } from "../../../../../../src/features/converter/engine/generators/golang/go-naming";

describe("go naming", () => {
  it.each([
    ["user_id", "UserID"],
    ["apiUrl", "APIURL"],
    ["is-active", "IsActive"],
    ["_id", "ID"],
    ["1name", "Field1Name"],
    ["", "Field"],
  ])("converts %j to %s", (input, expected) => {
    expect(toGoExportedName(input)).toBe(expected);
  });

  it("adds a suffix to duplicate names", () => {
    const used = new Set<string>();
    expect([uniqueGoName("id", used), uniqueGoName("ID", used), uniqueGoName("Id", used)]).toEqual(["ID", "ID2", "ID3"]);
  });
});
