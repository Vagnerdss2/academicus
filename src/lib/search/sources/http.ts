export const USER_AGENT = "AcademicusMVP/0.1 (agregador de metadados academicos)";
export const BROWSER_USER_AGENT =
  "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36";
export const DEFAULT_TIMEOUT_MS = 9000;

async function fetchResponse(
  fetchImpl: typeof fetch,
  url: string,
  init: RequestInit = {},
  timeoutMs = DEFAULT_TIMEOUT_MS,
): Promise<Response> {
  const response = await fetchImpl(url, {
    cache: "no-store",
    ...init,
    signal: AbortSignal.timeout(timeoutMs),
  });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }

  return response;
}

export async function fetchJson(
  fetchImpl: typeof fetch,
  url: string,
  init: RequestInit = {},
  timeoutMs = DEFAULT_TIMEOUT_MS,
): Promise<unknown> {
  const response = await fetchResponse(fetchImpl, url, init, timeoutMs);
  return (await response.json()) as unknown;
}

export async function fetchText(
  fetchImpl: typeof fetch,
  url: string,
  init: RequestInit = {},
  timeoutMs = DEFAULT_TIMEOUT_MS,
): Promise<string> {
  const response = await fetchResponse(fetchImpl, url, init, timeoutMs);
  return response.text();
}
