const PUBLIC_API_URL =
  process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000';

// In Docker the storefront's server reaches the API at a different address than the browser does.
// API_INTERNAL_URL is read when the server starts. It never reaches the browser.
const API_URL =
  typeof window === 'undefined'
    ? (process.env.API_INTERNAL_URL ?? PUBLIC_API_URL)
    : PUBLIC_API_URL;

const REQUEST_TIMEOUT_MS = 10_000;

/** The API answered with an error status. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    path: string,
  ) {
    super(`The API answered ${status} for ${path}`);
    this.name = 'ApiError';
  }
}

/**
 * Reads JSON from the API. Works on the server and in the browser.
 * Responses are not cached, because they carry prices and stock.
 */
export async function getJson<ResponseBody>(
  path: string,
  signal?: AbortSignal,
): Promise<ResponseBody> {
  const response = await fetch(`${API_URL}${path}`, {
    cache: 'no-store',
    headers: { Accept: 'application/json' },
    signal: signal ?? AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });

  if (!response.ok) {
    throw new ApiError(response.status, path);
  }

  return (await response.json()) as ResponseBody;
}
