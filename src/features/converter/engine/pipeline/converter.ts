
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

function normalizeOptions(
  options: ConverterOptions = {},
): NormalizedConverterOptions {
  return {
    language: options.language ?? "golang",
    structName: options.structName ?? "Root",
    jsonTag: options.jsonTag ?? true,
    omitempty: options.omitempty ?? false,
    pointerForNullable: options.pointerForNullable ?? true,
    unionStrategy: options.unionStrategy ?? "any",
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

    const inference = inferSchema(parsed.value);
    const goSchema = toGoSchema(inference.schema);

    const code = generateGo(goSchema, {
      rootName: normalized.structName,
      jsonTags: normalized.jsonTag,
      omitempty: normalized.omitempty,
      pointerStrategy: normalized.pointerForNullable
        ? "both"
        : "never",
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
