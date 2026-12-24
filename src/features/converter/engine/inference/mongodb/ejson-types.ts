export const EJSON_TYPES = [
  "objectId",
  "date",
  "numberInt",
  "numberLong",
  "numberDouble",
  "numberDecimal",
  "binary",
  "regularExpression",
  "timestamp",
  "minKey",
  "maxKey",
  "undefined",
  "symbol",
  "code",
  "dbPointer",
] as const;

export type EjsonType = (typeof EJSON_TYPES)[number];

export interface EjsonDetection {
  type: EjsonType;
  value: unknown;
}

export type EjsonDetector = (value: unknown) => EjsonDetection | null;

export function isEjsonType(value: unknown): value is EjsonType {
  return typeof value === "string" &&
    (EJSON_TYPES as readonly string[]).includes(value);
}