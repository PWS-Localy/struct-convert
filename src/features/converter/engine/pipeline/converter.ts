
import { parseJson } from "../parser/json-parser";
import { inferSchema } from "../inference/infer-schema";
import { generateGo } from "../generators/golang/go-generator";
import { toGoSchema } from "../generators/golang/go-schema-adapter";

import type {
  ConverterInput,
  ConverterOptions,
  ConverterResult,
  NormalizedConverterOptions,
} from "./converter.types";

function normalizeOptions(options: ConverterOptions = {},): NormalizedConverterOptions {
  return {
    language: options.language ?? "golang",
    structName: options.structName ?? "Example",
    jsonTag: options.jsonTag ?? true,
    bsonTag: options.bsonTag ?? false,
    omitempty: options.omitempty ?? false,
    unionStrategy: options.unionStrategy ?? "any",
    pointerStrategy: options.pointerStrategy ?? "both",
    includeVariable: options.includeVariable ?? false,
  };
}

export function convertJsonToGo(
  input: ConverterInput,
  options: ConverterOptions = {},
): ConverterResult {
  if (!input || typeof input.input !== "string") {
    return {
      success: false,
      data: null,
      error: {
        code: "INVALID_INPUT",
        message: "Input must be a valid JSON string.",
      },
    };
  }

  if (!input.input.trim()) {
    return {
      success: false,
      data: null,
      error: {
        code: "INVALID_INPUT",
        message: "JSON input cannot be empty.",
      },
    };
  }

  const normalized = normalizeOptions(options);

  if (normalized.language !== "golang") {
    return {
      success: false,
      data: null,
      error: {
        code: "UNSUPPORTED_LANGUAGE",
        message: "Unsupported output language.",
      },
    };
  }

  try {
   const parsed = parseJson(input.input);

    if (!parsed.success) {
      return {
        success: false,
        data: null,
        error: {
          code: "INVALID_JSON",
          message: parsed.error.message,
        },
      };
    }

    // ส่งเฉพาะ JSON Data เข้า Type Inference
    const inference = inferSchema(parsed.value.data);

    const goSchema = toGoSchema(inference.schema);

    const code = generateGo(goSchema, {
      rootName: normalized.structName,
      jsonTags: normalized.jsonTag,
      bsonTags: normalized.bsonTag,
      omitempty: normalized.omitempty,
      pointerStrategy: normalized.pointerStrategy,
      unionStrategy: normalized.unionStrategy,
      includeVariable: normalized.includeVariable,
    });

    return {
      success: true,
      data: {
        code,
        schema: inference.schema,
        warnings: inference.warnings,
      },
      error: null,
    };
  } catch (error) {
    return {
      success: false,
      data: null,
      error: {
        code: "GENERATION_ERROR",
        message:
          error instanceof Error
            ? error.message
            : "Unexpected conversion error.",
      },
    };
  }
}
