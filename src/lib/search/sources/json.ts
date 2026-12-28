export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function readRecord(value: unknown): Record<string, unknown> | null {
  return isRecord(value) ? value : null;
}

export function readString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

export function readArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

export function readNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

export function readFirstString(value: unknown): string {
  if (typeof value === "string") {
    return value.trim();
  }
  for (const item of readArray(value)) {
    if (typeof item === "string" && item.trim().length > 0) {
      return item.trim();
    }
  }
  return "";
}

export function safeHttpUrl(value: string): string | null {
  if (value.trim().length === 0) {
    return null;
  }
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:"
      ? url.toString()
      : null;
  } catch {
    return null;
  }
}

export function extractYearFromText(value: string): number | null {
  const match = value.match(/\b(1[5-9]\d{2}|20\d{2})\b/);
  if (!match?.[1]) {
    return null;
  }
  return validYear(Number.parseInt(match[1], 10));
}

export function validYear(value: number | null): number | null {
  if (value === null || !Number.isInteger(value)) {
    return null;
  }
  const maxYear = new Date().getFullYear() + 1;
  return value >= 1500 && value <= maxYear ? value : null;
}
