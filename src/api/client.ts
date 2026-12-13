import { env, isBackendConfigured } from "../config/env";

const ACCESS_TOKEN_KEY = "nctb_kids_access_token";

export const tokenStorage = {
  async getToken() {
    return window.localStorage.getItem(ACCESS_TOKEN_KEY);
  },
  async setToken(token: string) {
    window.localStorage.setItem(ACCESS_TOKEN_KEY, token);
  },
  async removeToken() {
    window.localStorage.removeItem(ACCESS_TOKEN_KEY);
  },
};

export type ApiMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

export type ApiRequestOptions = {
  method?: ApiMethod;
  body?: unknown;
  auth?: boolean;
  query?: Record<string, string | number | boolean | undefined>;
};

export class ApiError extends Error {
  status?: number;
  data?: unknown;

  constructor(message: string, status?: number, data?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.data = data;
  }
}

function buildUrl(
  route: string,
  query?: ApiRequestOptions["query"],
) {
  if (!env.API_BASE_URL) {
    throw new ApiError("API base URL is missing.");
  }

  const url = new URL(
    `${env.API_BASE_URL.replace(/\/$/, "")}/${route.replace(/^\//, "")}`,
  );

  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value === undefined) continue;
      url.searchParams.set(key, String(value));
    }
  }

  return url.toString();
}

export async function apiRequest<T>(
  route: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  if (options.auth) {
    const token = await tokenStorage.getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(buildUrl(route, options.query), {
    method: options.method ?? "GET",
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  });

  const isJson = response.headers
    .get("content-type")
    ?.includes("application/json");
  const data = isJson ? await response.json() : await response.text();

  if (!response.ok) {
    const message =
      typeof data === "object" && data && "message" in data
        ? String((data as { message: unknown }).message)
        : "Request failed";
    throw new ApiError(message, response.status, data);
  }

  return data as T;
}

export const apiGet = <T,>(
  route: string,
  auth = true,
  query?: ApiRequestOptions["query"],
) => apiRequest<T>(route, { method: "GET", auth, query });

export const apiPost = <T,>(route: string, body?: unknown, auth = true) =>
  apiRequest<T>(route, { method: "POST", body, auth });

export const apiPut = <T,>(route: string, body?: unknown, auth = true) =>
  apiRequest<T>(route, { method: "PUT", body, auth });

export const apiPatch = <T,>(route: string, body?: unknown, auth = true) =>
  apiRequest<T>(route, { method: "PATCH", body, auth });

export const apiDelete = <T,>(route: string, auth = true) =>
  apiRequest<T>(route, { method: "DELETE", auth });

export async function callEndpoint<T>(
  route: string,
  fallback: () => Promise<T>,
  options: ApiRequestOptions = {},
): Promise<T> {
  if (isBackendConfigured) {
    return apiRequest<T>(route, options);
  }
  return fallback();
}
