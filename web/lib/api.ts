import type { ApiErrorPayload } from "@/types/api";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
const API_PREFIX = "/api/v1";

let accessToken: string | null = null;

export function setAccessToken(token: string | null) {
  accessToken = token;
}

export function getAccessToken() {
  return accessToken;
}

export class ApiError extends Error {
  code: string;
  status: number;
  details?: unknown;

  constructor(status: number, payload: ApiErrorPayload) {
    super(payload.message || `Erreur API (${status})`);
    this.name = "ApiError";
    this.status = status;
    this.code = payload.error || "UNKNOWN_ERROR";
    this.details = payload.details;
  }
}

let refreshPromise: Promise<boolean> | null = null;

async function refreshAccessToken(): Promise<boolean> {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      try {
        const res = await fetch(`${API_URL}${API_PREFIX}/auth/refresh`, {
          method: "POST",
          credentials: "include",
        });

        if (!res.ok) {
          setAccessToken(null);
          return false;
        }

        const data = (await res.json()) as { accessToken?: string };
        if (data.accessToken) {
          setAccessToken(data.accessToken);
          return true;
        }
        return false;
      } catch {
        setAccessToken(null);
        return false;
      } finally {
        refreshPromise = null;
      }
    })();
  }
  return refreshPromise;
}

interface FetchOptions extends RequestInit {
  skipAuth?: boolean;
  skipRefresh?: boolean;
}

export async function apiFetch<T>(
  endpoint: string,
  options: FetchOptions = {},
): Promise<T> {
  const { skipAuth = false, skipRefresh = false, headers, ...rest } = options;

  const requestHeaders = new Headers(headers);
  if (rest.body && !requestHeaders.has("Content-Type")) {
    requestHeaders.set("Content-Type", "application/json");
  }
  if (!skipAuth && accessToken) {
    requestHeaders.set("Authorization", `Bearer ${accessToken}`);
  }

  const url = endpoint.startsWith("/health")
    ? `${API_URL}${endpoint}`
    : `${API_URL}${API_PREFIX}${endpoint}`;

  const res = await fetch(url, {
    ...rest,
    headers: requestHeaders,
    credentials: "include",
    cache: "no-store",
  });

  // Si 401 sur une route protégée, on tente un refresh du token une seule fois
  if (res.status === 401 && !skipRefresh && !skipAuth) {
    const refreshed = await refreshAccessToken();
    if (refreshed) {
      return apiFetch<T>(endpoint, { ...options, skipRefresh: true });
    }
  }

  if (!res.ok) {
    let payload: ApiErrorPayload = {
      error: "HTTP_ERROR",
      message: `Erreur HTTP ${res.status}`,
    };
    try {
      payload = (await res.json()) as ApiErrorPayload;
    } catch {
      // Réponse non-JSON
    }
    throw new ApiError(res.status, payload);
  }

  if (res.status === 204) {
    return undefined as T;
  }

  return (await res.json()) as T;
}
