
import type {
  TypeSchema,
  FieldSchema,
} from "../../inference/schema";

import type {
  GoSchema,
  GoFieldSchema,
} from "./go-generator";

function convertField(field: FieldSchema): GoFieldSchema {
  return {
    type: toGoSchema(field.type),
    optional: field.optional,
    nullable: field.nullable,
  };
}

export function toGoSchema(schema: TypeSchema): GoSchema {
  switch (schema.kind) {
    case "string":
      return { type: "string" };

    case "number":
      return {
        type: "number",
        integer: schema.integer,
      };

    case "boolean":
      return { type: "boolean" };

    case "null":
      return { type: "null" };

    case "any":
      return { type: "any" };

    case "bson":
      return {
        type: "bson",
        bsonType: schema.bsonType,
      };

    case "array":
      return {
        type: "array",
        items: toGoSchema(schema.items),
      };

    case "object":
      return {
        type: "object",
        properties: Object.fromEntries(
          Object.entries(schema.properties).map(([key, field]) => [
            key,
            convertField(field),
          ]),
        ),
      };

    case "union":
      return {
        type: "union",
        variants: schema.variants.map(toGoSchema),
      };

    default: {
      const exhaustive: never = schema;
      return exhaustive;
    }
  }
}
