type QueryValue = string | number | boolean | null | undefined;

// Wire marker mirrored by src/lib/server/auth.ts; do not import server auth here.
const CONSOLE_UNAUTHENTICATED_CODE = "CONSOLE_UNAUTHENTICATED";

export type ApiFetchOptions = Omit<RequestInit, "body"> & {
  params?: Record<string, QueryValue>;
  body?: BodyInit | Record<string, unknown> | null;
};

export type ApiResponseMeta<T> = {
  data: T;
  etag: string | null;
  headers: Headers;
  status: number;
};

export class ApiError extends Error {
  readonly status: number;
  readonly payload: unknown;
  readonly code: string | null;

  constructor(status: number, payload: unknown, message?: string) {
    super(message ?? `请求失败，状态码 ${status}`);
    this.name = "ApiError";
    this.status = status;
    this.payload = payload;
    this.code = extractErrorCode(payload);
  }
}

export async function apiFetch<T>(path: string, options: ApiFetchOptions = {}) {
  const { params } = options;

  return requestJson<T>(buildProxyUrl(path, params), options);
}

export async function apiFetchWithMeta<T>(
  path: string,
  options: ApiFetchOptions = {},
): Promise<ApiResponseMeta<T>> {
  const { params } = options;

  return requestJsonWithMeta<T>(buildProxyUrl(path, params), options);
}

/**
 * Call a console API route. Shares no-store, error, and session-expiry
 * handling with apiFetch while targeting /api/console instead of the upstream
 * proxy.
 */
export async function consoleFetch<T>(
  path: string,
  options: ApiFetchOptions = {},
) {
  const { params } = options;

  return requestJson<T>(buildConsoleUrl(path, params), options);
}

export function isSessionExpiredError(error: unknown): boolean {
  return (
    error instanceof ApiError &&
    error.status === 401 &&
    isConsoleUnauthenticated(error.payload)
  );
}

export function isRevisionConflictError(error: unknown): boolean {
  if (!(error instanceof ApiError) || error.status !== 409) {
    return false;
  }

  return error.code === null || error.code === "revision_conflict";
}

export function isUnknownOutcomeError(error: unknown): boolean {
  if (isSessionExpiredError(error)) {
    return false;
  }

  if (!(error instanceof ApiError)) {
    return true;
  }

  return error.status === 408 || error.status === 502 || error.status === 504;
}

export function formatStrongEtag(revisionOrEtag: number | string): string {
  const raw = String(revisionOrEtag).trim();
  const stripped =
    raw.startsWith('"') && raw.endsWith('"') && raw.length >= 2
      ? raw.slice(1, -1)
      : raw;
  return `"${stripped}"`;
}

async function requestJson<T>(url: string, options: ApiFetchOptions) {
  const result = await requestJsonWithMeta<T>(url, options);
  return result.data;
}

async function requestJsonWithMeta<T>(
  url: string,
  options: ApiFetchOptions,
): Promise<ApiResponseMeta<T>> {
  const { body, headers, ...init } = options;
  const requestHeaders = new Headers(headers);
  const requestBody = normalizeBody(body, requestHeaders);
  const response = await fetch(url, {
    ...init,
    headers: requestHeaders,
    body: requestBody,
    cache: "no-store",
  });
  const payload = await parseResponseBody(response);

  if (response.status === 401 && isConsoleUnauthenticated(payload)) {
    redirectToLogin();
  }

  if (!response.ok) {
    throw new ApiError(
      response.status,
      payload,
      resolveErrorMessage(payload, response.status),
    );
  }

  return {
    data: payload as T,
    etag: response.headers.get("etag"),
    headers: response.headers,
    status: response.status,
  };
}

function extractErrorCode(payload: unknown): string | null {
  if (!payload || typeof payload !== "object") {
    return null;
  }

  const directCode = Reflect.get(payload, "code");
  if (typeof directCode === "string" && directCode.trim()) {
    return directCode;
  }

  const detail = Reflect.get(payload, "detail");
  if (detail && typeof detail === "object" && !Array.isArray(detail)) {
    const detailCode = Reflect.get(detail, "code");
    if (typeof detailCode === "string" && detailCode.trim()) {
      return detailCode;
    }
  }

  return null;
}

function isConsoleUnauthenticated(payload: unknown) {
  return (
    !!payload &&
    typeof payload === "object" &&
    Reflect.get(payload, "code") === CONSOLE_UNAUTHENTICATED_CODE
  );
}

function redirectToLogin() {
  if (typeof window === "undefined" || window.location.pathname === "/login") {
    return;
  }

  window.location.replace("/login");
}

function buildProxyUrl(path: string, params?: Record<string, QueryValue>) {
  const query = new URLSearchParams();

  if (params) {
    for (const [key, value] of Object.entries(params)) {
      if (value === null || value === undefined || value === "") {
        continue;
      }

      query.set(key, String(value));
    }
  }

  return appendQuery(`/api/proxy${path}`, query);
}

function buildConsoleUrl(path: string, params?: Record<string, QueryValue>) {
  const query = new URLSearchParams();

  if (params) {
    for (const [key, value] of Object.entries(params)) {
      if (value === null || value === undefined || value === "") {
        continue;
      }

      query.set(key, String(value));
    }
  }

  return appendQuery(`/api/console${path}`, query);
}

function appendQuery(pathname: string, query: URLSearchParams) {
  const queryString = query.toString();
  return `${pathname}${queryString ? `?${queryString}` : ""}`;
}

function normalizeBody(
  body: ApiFetchOptions["body"],
  headers: Headers,
): BodyInit | undefined {
  if (body === null || body === undefined) {
    return undefined;
  }

  if (
    typeof body === "string" ||
    body instanceof Blob ||
    body instanceof FormData ||
    body instanceof URLSearchParams ||
    body instanceof ArrayBuffer
  ) {
    return body;
  }

  headers.set("content-type", "application/json");
  return JSON.stringify(body);
}

async function parseResponseBody(response: Response) {
  const contentType = response.headers.get("content-type") ?? "";

  if (contentType.includes("application/json")) {
    return response.json();
  }

  if (!response.body) {
    return null;
  }

  return response.text();
}

function resolveErrorMessage(payload: unknown, status: number) {
  if (payload && typeof payload === "object") {
    const detail = Reflect.get(payload, "detail");

    if (typeof detail === "string" && detail.trim()) {
      return detail;
    }

    if (Array.isArray(detail)) {
      const itemMessage = getObjectMessage(detail[0], "msg");
      return itemMessage ?? JSON.stringify(detail);
    }

    if (detail && typeof detail === "object") {
      const detailMessage = getObjectMessage(detail, "message");
      return detailMessage ?? JSON.stringify(detail);
    }

    const message = Reflect.get(payload, "message");
    if (typeof message === "string" && message.trim()) {
      return message;
    }
  }

  return `请求失败，状态码 ${status}`;
}

function getObjectMessage(
  value: unknown,
  preferredKey: "message" | "msg",
): string | null {
  if (!value || typeof value !== "object") {
    return null;
  }

  const fallbackKey = preferredKey === "message" ? "msg" : "message";
  for (const key of [preferredKey, fallbackKey]) {
    const message = Reflect.get(value, key);
    if (typeof message === "string" && message.trim()) {
      return message;
    }
  }

  return null;
}
