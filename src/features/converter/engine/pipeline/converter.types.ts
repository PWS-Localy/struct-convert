
import type { TypeSchema, InferenceWarning } from "../inference/schema";

export type ConverterLanguage = "golang";

export interface ConverterInput {
  input: string;
}

export interface ConverterOptions {
  language?: ConverterLanguage;
  structName?: string;
  jsonTag?: boolean;
  bsonTag?: boolean;
  omitempty?: boolean;
  unionStrategy?: "any" | "error";
  pointerStrategy?: "never" | "missing" | "nullable" | "both";
  includeVariable?: boolean;
}

export interface NormalizedConverterOptions {
  language: ConverterLanguage;
  structName: string;
  jsonTag: boolean;
  bsonTag: boolean;
  omitempty: boolean;
  unionStrategy: "any" | "error";
  pointerStrategy: "never" | "missing" | "nullable" | "both";
  includeVariable: boolean;
}

export interface ConverterSuccessData {
  code: string;
  schema: TypeSchema;
  warnings: InferenceWarning[];
}

export interface ConverterError {
  code: ConverterErrorCode;
  message: string;
}

export type ConverterErrorCode =
  | "INVALID_JSON"
  | "INVALID_INPUT"
  | "INFERENCE_ERROR"
  | "GENERATION_ERROR"
  | "UNSUPPORTED_LANGUAGE";

export type ConverterResult =
  | {
      success: true;
      data: ConverterSuccessData;
      error: null;
    }
  | {
      success: false;
      data: null;
      error: ConverterError;
    };