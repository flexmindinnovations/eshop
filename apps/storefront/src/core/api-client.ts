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
    /** The API's own explanation, which can be shown to the shopper. */
    readonly detail: string | null = null,
  ) {
    super(`The API answered ${status} for ${path}`);
    this.name = 'ApiError';
  }
}

async function readDetail(response: Response): Promise<string | null> {
  try {
    const body = (await response.json()) as { detail?: unknown };
    return typeof body.detail === 'string' ? body.detail : null;
  } catch {
    return null;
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

export type ApiMethod = 'GET' | 'POST' | 'PUT' | 'DELETE';

interface ApiRequest {
  method: ApiMethod;
  body?: unknown;
  accessToken?: string;
  /** Sends and accepts the sign-in cookie. Only the /auth addresses use it. */
  withCookie?: boolean;
}

/** Sends a request from the browser. The answer is undefined when the API returns no content. */
export async function sendRequest<ResponseBody>(
  path: string,
  { method, body, accessToken, withCookie = false }: ApiRequest,
): Promise<ResponseBody> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (accessToken !== undefined) {
    headers['Authorization'] = `Bearer ${accessToken}`;
  }

  const response = await fetch(`${API_URL}${path}`, {
    method,
    cache: 'no-store',
    credentials: withCookie ? 'include' : 'omit',
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });

  if (!response.ok) {
    throw new ApiError(response.status, path, await readDetail(response));
  }
  if (response.status === 204) {
    return undefined as ResponseBody;
  }
  return (await response.json()) as ResponseBody;
}

/** Turns a failed request into a sentence for the shopper. */
export function getErrorMessage(error: unknown): string {
  if (error instanceof ApiError && error.status < 500) {
    return (
      error.detail ??
      'Some of the details are not valid. Check them and try again.'
    );
  }
  return 'We could not reach eShop. Check your connection and try again.';
}
