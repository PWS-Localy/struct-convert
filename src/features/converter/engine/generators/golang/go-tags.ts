
export interface GoTagOptions {
  optional?: boolean;
  jsonName?: string;
  bsonName?: string;

  json?: boolean;
  bson?: boolean;

  omitempty?: boolean;
}

function escapeTagValue(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
}

function buildTagValue(
  name: string,
  options: GoTagOptions,
): string {
  const parts = [escapeTagValue(name)];

  if (options.optional || options.omitempty) {
    parts.push("omitempty");
  }

  return parts.join(",");
}

export function buildGoTags(
  fieldName: string,
  options: GoTagOptions = {},
): string {
  const tags: string[] = [];

  if (options.json !== false) {
    tags.push(
      `json:"${buildTagValue(options.jsonName ?? fieldName, options)}"`,
    );
  }

  if (options.bson === true) {
    tags.push(
      `bson:"${buildTagValue(options.bsonName ?? fieldName, options)}"`,
    );
  }

  return tags.join(" ");
}

export function formatGoTag(
  fieldName: string,
  options: GoTagOptions = {},
): string {
  const tag = buildGoTags(fieldName, options);
  return tag ? `\`${tag}\`` : "";
}
