import type { EjsonDetection, EjsonType } from "./ejson-types";

type UnknownRecord = Record<string, unknown>;

const UINT32_MAX = 4_294_967_295;
const INT32_MIN = -2_147_483_648;
const INT32_MAX = 2_147_483_647;
const INT64_MIN = -9_223_372_036_854_775_808n;
const INT64_MAX = 9_223_372_036_854_775_807n;

function isRecord(value: unknown): value is UnknownRecord {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }

  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function hasExactKeys(
  value: UnknownRecord,
  expected: readonly string[],
): boolean {
  const actual = Object.keys(value);
  return (
    actual.length === expected.length &&
    expected.every((key) => Object.prototype.hasOwnProperty.call(value, key))
  );
}

function isIntegerString(value: unknown): value is string {
  return typeof value === "string" && /^-?(?:0|[1-9]\d*)$/.test(value);
}

function isInt32String(value: unknown): value is string {
  if (!isIntegerString(value)) return false;
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed >= INT32_MIN && parsed <= INT32_MAX;
}

function isInt64String(value: unknown): value is string {
  if (!isIntegerString(value)) return false;

  try {
    const parsed = BigInt(value);
    return parsed >= INT64_MIN && parsed <= INT64_MAX;
  } catch {
    return false;
  }
}

function isSpecialNumber(value: string): boolean {
  return value === "NaN" || value === "Infinity" || value === "-Infinity";
}

function isNumberDouble(value: unknown): boolean {
  if (typeof value === "number") return Number.isFinite(value);
  if (typeof value !== "string") return false;
  if (isSpecialNumber(value)) return true;
  return /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(value) && Number.isFinite(Number(value));
}

function isNumberDecimal(value: unknown): value is string {
  if (typeof value !== "string") return false;
  if (isSpecialNumber(value)) return true;
  return /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(value);
}

function isObjectId(value: unknown): value is string {
  return typeof value === "string" && /^[\da-fA-F]{24}$/.test(value);
}

function isValidIsoDate(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.(\d{1,9}))?(Z|[+-]\d{2}:\d{2})$/.exec(value);
  if (!match) return false;

  const [, yearText, monthText, dayText, hourText, minuteText, secondText, , zone] = match;
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  const hour = Number(hourText);
  const minute = Number(minuteText);
  const second = Number(secondText);

  if (month < 1 || month > 12 || hour > 23 || minute > 59 || second > 59) {
    return false;
  }

  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  if (day < 1 || day > daysInMonth) return false;

  if (zone !== "Z") {
    const offsetHour = Number(zone.slice(1, 3));
    const offsetMinute = Number(zone.slice(4, 6));
    if (offsetHour > 23 || offsetMinute > 59) return false;
  }

  return !Number.isNaN(Date.parse(value));
}

function isDateValue(value: unknown): boolean {
  if (typeof value === "string") return isValidIsoDate(value);
  return isRecord(value) && hasExactKeys(value, ["$numberLong"]) && isInt64String(value.$numberLong);
}

function isBase64(value: string): boolean {
  if (value.length % 4 !== 0) return false;
  if (!/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(value)) {
    return false;
  }

  // Reject non-canonical padding bits as well as malformed padding.
  if (value.endsWith("==")) {
    const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    return (alphabet.indexOf(value[value.length - 3]) & 0x0f) === 0;
  }
  if (value.endsWith("=")) {
    const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    return (alphabet.indexOf(value[value.length - 2]) & 0x03) === 0;
  }
  return true;
}

function isBinary(value: unknown): boolean {
  return (
    isRecord(value) &&
    hasExactKeys(value, ["base64", "subType"]) &&
    typeof value.base64 === "string" &&
    isBase64(value.base64) &&
    typeof value.subType === "string" &&
    /^[\da-fA-F]{2}$/.test(value.subType)
  );
}

function isRegularExpression(value: unknown): boolean {
  if (!isRecord(value) || !hasExactKeys(value, ["pattern", "options"])) return false;
  if (typeof value.pattern !== "string" || typeof value.options !== "string") return false;

  // BSON uses PCRE syntax, which is not equivalent to JavaScript RegExp.
  // Validate only the BSON option alphabet and uniqueness here.
  return /^[imsux]*$/.test(value.options) && new Set(value.options).size === value.options.length;
}

function isUInt32(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= UINT32_MAX;
}

function isTimestamp(value: unknown): boolean {
  return isRecord(value) && hasExactKeys(value, ["t", "i"]) && isUInt32(value.t) && isUInt32(value.i);
}

function isDbPointer(value: unknown): boolean {
  if (!isRecord(value) || !hasExactKeys(value, ["$ref", "$id"])) return false;
  return (
    typeof value.$ref === "string" &&
    isRecord(value.$id) &&
    hasExactKeys(value.$id, ["$oid"]) &&
    isObjectId(value.$id.$oid)
  );
}

function detectSingleKeyType(key: string, value: unknown): EjsonType | null {
  switch (key) {
    case "$oid": return isObjectId(value) ? "objectId" : null;
    case "$date": return isDateValue(value) ? "date" : null;
    case "$numberInt": return isInt32String(value) ? "numberInt" : null;
    case "$numberLong": return isInt64String(value) ? "numberLong" : null;
    case "$numberDouble": return isNumberDouble(value) ? "numberDouble" : null;
    case "$numberDecimal": return isNumberDecimal(value) ? "numberDecimal" : null;
    case "$binary": return isBinary(value) ? "binary" : null;
    case "$regularExpression": return isRegularExpression(value) ? "regularExpression" : null;
    case "$timestamp": return isTimestamp(value) ? "timestamp" : null;
    case "$minKey": return value === 1 ? "minKey" : null;
    case "$maxKey": return value === 1 ? "maxKey" : null;
    case "$undefined": return value === true ? "undefined" : null;
    case "$symbol": return typeof value === "string" ? "symbol" : null;
    case "$code": return typeof value === "string" ? "code" : null;
    case "$dbPointer": return isDbPointer(value) ? "dbPointer" : null;
    default: return null;
  }
}

/** Detects a valid MongoDB Extended JSON wrapper without classifying ordinary objects. */
export function detectEjson(value: unknown): EjsonDetection | null {
  if (!isRecord(value)) return null;

  const keys = Object.keys(value);

  // Code with scope is the only supported EJSON representation with two
  // wrapper keys at the same level.
  if (hasExactKeys(value, ["$code", "$scope"])) {
    if (typeof value.$code === "string" && isRecord(value.$scope)) {
      return { type: "code", value: { $code: value.$code, $scope: value.$scope } };
    }
    return null;
  }

  if (keys.length !== 1) return null;
  const key = keys[0];
  const type = detectSingleKeyType(key, value[key]);
  return type ? { type, value: value[key] } : null;
}
