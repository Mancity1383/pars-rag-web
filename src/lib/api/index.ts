const DEFAULT_API_URL = "http://127.0.0.1:8000";

const configuredApiUrl =
  process.env.NEXT_PUBLIC_API_URL?.trim() || DEFAULT_API_URL;

export const API_BASE_URL = configuredApiUrl.replace(/\/+$/, "");

export interface ApiEnvelope<T> {
  message?: string;
  data: T;
}

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly detail?: unknown,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export function apiUrl(endpoint: string): string {
  const normalized = endpoint.startsWith("/") ? endpoint : `/${endpoint}`;
  return `${API_BASE_URL}${normalized}`;
}

export async function responseError(
  response: Response,
  defaultPrefix = "API request failed",
): Promise<ApiError> {
  let detail: unknown;
  try {
    const payload = (await response.json()) as {
      detail?: unknown;
      message?: unknown;
    };
    detail = payload.detail ?? payload.message;
  } catch {
    detail = undefined;
  }

  const detailText =
    typeof detail === "string"
      ? detail
      : detail == null
        ? ""
        : JSON.stringify(detail);
  const message = detailText
    ? `${defaultPrefix}: ${detailText}`
    : `${defaultPrefix} (${response.status} ${response.statusText})`;
  return new ApiError(message, response.status, detail);
}

function networkError(endpoint: string, reason: unknown): Error {
  if (reason instanceof ApiError) return reason;
  if (reason instanceof Error && reason.name === "AbortError") return reason;
  return new Error(
    `Backend server is unreachable at ${apiUrl(endpoint)}. ` +
      "Start the FastAPI service and verify NEXT_PUBLIC_API_URL.",
    { cause: reason },
  );
}

async function request<T>(
  method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE",
  endpoint: string,
  body?: unknown,
): Promise<ApiEnvelope<T>> {
  try {
    const response = await fetch(apiUrl(endpoint), {
      method,
      cache: "no-store",
      headers:
        body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (!response.ok) throw await responseError(response);
    if (response.status === 204) return { data: undefined as T };
    return (await response.json()) as ApiEnvelope<T>;
  } catch (reason) {
    throw networkError(endpoint, reason);
  }
}

async function requestRaw<T>(endpoint: string): Promise<T> {
  try {
    const response = await fetch(apiUrl(endpoint), {
      method: "GET",
      cache: "no-store",
    });
    if (!response.ok) throw await responseError(response);
    return (await response.json()) as T;
  } catch (reason) {
    throw networkError(endpoint, reason);
  }
}

export const apiClient = {
  get: <T>(endpoint: string) => request<T>("GET", endpoint),
  getRaw: <T>(endpoint: string) => requestRaw<T>(endpoint),
  post: <T>(endpoint: string, data: unknown) =>
    request<T>("POST", endpoint, data),
  put: <T>(endpoint: string, data: unknown) =>
    request<T>("PUT", endpoint, data),
  patch: <T>(endpoint: string, data: unknown) =>
    request<T>("PATCH", endpoint, data),
  delete: <T>(endpoint: string) => request<T>("DELETE", endpoint),

  async uploadFile<T>(endpoint: string, file: File): Promise<ApiEnvelope<T>> {
    const formData = new FormData();
    formData.append("file", file, file.name);
    try {
      const response = await fetch(apiUrl(endpoint), {
        method: "POST",
        body: formData,
      });
      if (!response.ok) throw await responseError(response, "Upload failed");
      return (await response.json()) as ApiEnvelope<T>;
    } catch (reason) {
      throw networkError(endpoint, reason);
    }
  },
};
