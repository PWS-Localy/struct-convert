
import { toGoTypeName, uniqueGoName } from "./go-naming";
import { formatGoTag } from "./go-tags";
import type { EjsonType } from "../../inference/mongodb/ejson-types";

const BSON_IMPORT = "go.mongodb.org/mongo-driver/v2/bson";

export type GoSchema =
  | { type: "string" | "boolean" | "null" | "any" }
  | { type: "number"; integer?: boolean }
  | { type: "bson"; bsonType: EjsonType }
  | { type: "object"; properties: Record<string, GoFieldSchema> }
  | { type: "array"; items: GoSchema }
  | { type: "union"; variants: GoSchema[] };

export interface GoFieldSchema {
  type: GoSchema;
  optional?: boolean;
  nullable?: boolean;
}

export interface GoGeneratorOptions {
  packageName?: string;
  rootName?: string;
  jsonTags?: boolean;
  bsonTags?: boolean;
  omitempty?: boolean;
  pointerStrategy?: "never" | "missing" | "nullable" | "both";
  unionStrategy?: "any" | "error";
  variableName?: string;
  includeVariable?: boolean;
}

interface RenderContext {
  declarations: string[];
  usedTypeNames: Set<string>;
  imports: Set<string>;
  options: Required<
    Pick<
      GoGeneratorOptions,
      | "jsonTags"
      | "bsonTags"
      | "omitempty"
      | "pointerStrategy"
      | "unionStrategy"
    >
  >;
}

function goBsonType(bsonType: EjsonType,ctx: RenderContext): string {
  switch (bsonType) {
    case "objectId":
      ctx.imports.add(BSON_IMPORT);
      return "bson.ObjectID";

    case "date":
      ctx.imports.add("time");
      return "time.Time";

    case "numberInt":
      return "int32";

    case "numberLong":
      return "int64";

    case "numberDouble":
      return "float64";

    case "numberDecimal":
      ctx.imports.add(BSON_IMPORT);
      return "bson.Decimal128";

    case "binary":
      ctx.imports.add(BSON_IMPORT);
      return "bson.Binary";

    case "regularExpression":
      ctx.imports.add(BSON_IMPORT);
      return "bson.Regex";

    case "timestamp":
      ctx.imports.add(BSON_IMPORT);
      return "bson.Timestamp";

    case "minKey":
      ctx.imports.add(BSON_IMPORT);
      return "bson.MinKey";

    case "maxKey":
      ctx.imports.add(BSON_IMPORT);
      return "bson.MaxKey";

    case "undefined":
      ctx.imports.add(BSON_IMPORT);
      return "bson.Undefined";

    case "symbol":
      ctx.imports.add(BSON_IMPORT);
      return "bson.Symbol";

    case "code":
      ctx.imports.add(BSON_IMPORT);
      return "bson.JavaScript";

    case "dbPointer":
      ctx.imports.add(BSON_IMPORT);
      return "bson.DBPointer";
  }
}

function goBaseType(schema: GoSchema,suggestedName: string,ctx: RenderContext): string {
  switch (schema.type) {
    case "string":
      return "string";

    case "boolean":
      return "bool";

    case "number":
      return schema.integer ? "int64" : "float64";

    case "bson":
      return goBsonType(schema.bsonType, ctx);

    case "null":
    case "any":
      return "any";

    case "union":
      if (ctx.options.unionStrategy === "error") {
        throw new Error(
          `Union type is not supported for Go at ${suggestedName}`,
        );
      }
      return "any";

    case "array":
      return `[]${goBaseType(
        schema.items,
        `${suggestedName}Item`,
        ctx,
      )}`;

    case "object":
      if (Object.keys(schema.properties ?? {}).length === 0) {
        return "map[string]any";
      }
      return renderObject(schema, suggestedName, ctx);

    default: {
      const exhaustive: never = schema;
      return exhaustive;
    }
  }
}

function renderObject(schema: Extract<GoSchema, { type: "object" }>,suggestedName: string,ctx: RenderContext): string {
  const typeName = uniqueGoName(
    toGoTypeName(suggestedName),
    ctx.usedTypeNames,
  );

  const declarationIndex = ctx.declarations.length;
  ctx.declarations.push("");

  const lines: string[] = [];
  const usedFieldNames = new Set<string>();

  for (const [sourceName, field] of Object.entries(
    schema.properties ?? {},
  )) {
    const fieldName = uniqueGoName(sourceName, usedFieldNames);

    let fieldType = goBaseType(
      field.type,
      `${typeName}${fieldName}`,
      ctx,
    );

    const usePointer =
      (ctx.options.pointerStrategy === "both" &&
        (field.optional || field.nullable)) ||
      (ctx.options.pointerStrategy === "missing" &&
        field.optional) ||
      (ctx.options.pointerStrategy === "nullable" &&
        field.nullable);

    if (
      usePointer &&
      fieldType !== "any" &&
      !fieldType.startsWith("*")
    ) {
      fieldType = `*${fieldType}`;
    }

    const tag = formatGoTag(sourceName, {
      json: ctx.options.jsonTags,
      bson: ctx.options.bsonTags,
      jsonName: sourceName,
      bsonName: sourceName,
      omitempty: ctx.options.omitempty,
      optional: field.optional,
    });

    lines.push(
      `\t${fieldName} ${fieldType}${tag ? ` ${tag}` : ""}`,
    );
  }

  ctx.declarations[declarationIndex] =
    `type ${typeName} struct {\n${lines.join("\n")}\n}`;

  return typeName;
}

function renderImports(imports: Set<string>): string {
  if (imports.size === 0) return "";

  const sorted = [...imports].sort();

  if (sorted.length === 1) {
    return `import "${sorted[0]}"`;
  }

  return `import (\n${sorted
    .map((item) => `\t"${item}"`)
    .join("\n")}\n)`;
}


export function generateGo(
  schema: GoSchema,
  options: GoGeneratorOptions = {},
): string {
  const ctx: RenderContext = {
    declarations: [],
    usedTypeNames: new Set<string>(),
    imports: new Set<string>(),
    options: {
      jsonTags: options.jsonTags ?? true,
      bsonTags: options.bsonTags ?? false,
      omitempty: options.omitempty ?? false,
      pointerStrategy: options.pointerStrategy ?? "both",
      unionStrategy: options.unionStrategy ?? "any",
    },
  };

  const rootName = toGoTypeName(options.rootName ?? "Root");
  let rootDeclaration = "";

  if (schema.type === "object") {
    renderObject(schema, rootName, ctx);
  } else if (schema.type === "array") {
    const itemType = goBaseType(schema.items, rootName, ctx);

    if (options.includeVariable) {
      const defaultVariableName =
        `${rootName[0].toLowerCase()}${rootName.slice(1)}s`;

      rootDeclaration =
        `var ${options.variableName ?? defaultVariableName} []${itemType}`;
    } else if (ctx.declarations.length === 0) {
      // No struct declared 
      rootDeclaration = `type ${rootName} []${itemType}`;
    }
  } else {
    rootDeclaration = `type ${rootName} ${goBaseType(
      schema,
      rootName,
      ctx,
    )}`;
  }

  const body = [
    ...ctx.declarations,
    rootDeclaration,
  ].filter(Boolean).join("\n\n");

  const imports = renderImports(ctx.imports);

  return [imports, body].filter(Boolean).join("\n\n");
}

