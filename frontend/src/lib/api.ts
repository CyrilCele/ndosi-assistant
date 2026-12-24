const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:9000/api";

export const ACCESS_TOKEN_KEY = "ndosi_access";
export const REFRESH_TOKEN_KEY = "ndosi_refresh";

type AuthResponse = {
  access: string;
  refresh: string;
  user?: {
    id: number;
    email: string;
    first_name: string;
    last_name: string;
  };
};

let refreshPromise: Promise<string> | null = null;

function firstErrorMessage(value: unknown): string | null {
  if (typeof value === "string" && value.trim()) {
    return value;
  }

  if (Array.isArray(value)) {
    for (const item of value) {
      const message = firstErrorMessage(item);
      if (message) return message;
    }
  }

  if (typeof value === "object" && value !== null) {
    for (const item of Object.values(value)) {
      const message = firstErrorMessage(item);
      if (message) return message;
    }
  }

  return null;
}

function getErrorMessage(data: unknown): string {
  const fallback = "Something went wrong. Please try again.";

  if (typeof data !== "object" || data === null) {
    return fallback;
  }

  const payload = data as Record<string, unknown>;

  return (
    firstErrorMessage(payload.detail) ??
    firstErrorMessage(payload.error) ??
    firstErrorMessage(payload.non_field_errors) ??
    firstErrorMessage(payload) ??
    fallback
  );
}

export function saveAuthTokens(data: AuthResponse) {
  localStorage.setItem(ACCESS_TOKEN_KEY, data.access);
  localStorage.setItem(REFRESH_TOKEN_KEY, data.refresh);
}

export function clearAuthTokens() {
  localStorage.removeItem(ACCESS_TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
}

async function refreshAccessToken(): Promise<string> {
  if (refreshPromise) {
    return refreshPromise;
  }

  refreshPromise = (async () => {
    try {
      const refresh = localStorage.getItem(REFRESH_TOKEN_KEY);

      if (!refresh) {
        throw new Error("Your session has expired. Please log in again.");
      }

      const response = await fetch(`${API_URL}/auth/refresh/`, {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ refresh }),
      });

      const data = await response.json().catch(() => null);

      if (!response.ok || !data?.access) {
        throw new Error(getErrorMessage(data));
      }

      localStorage.setItem(ACCESS_TOKEN_KEY, data.access);

      if (data.refresh) {
        localStorage.setItem(REFRESH_TOKEN_KEY, data.refresh);
      }

      return data.access as string;
    } catch (error) {
      clearAuthTokens();
      throw error;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  authenticated = true,
): Promise<T> {
  const makeRequest = async (token?: string) => {
    const headers = new Headers(options.headers);

    headers.set("Accept", "application/json");

    if (options.body && !(options.body instanceof FormData)) {
      headers.set("Content-Type", "application/json");
    }

    if (token) {
      headers.set("Authorization", `Bearer ${token}`);
    }

    return fetch(`${API_URL}${path}`, {
      ...options,
      headers,
    });
  };

  let token: string | undefined;

  if (authenticated && typeof window !== "undefined") {
    token = localStorage.getItem(ACCESS_TOKEN_KEY) ?? undefined;
  }

  let response = await makeRequest(token);

  if (
    response.status === 401 &&
    authenticated &&
    typeof window !== "undefined"
  ) {
    const newAccessToken = await refreshAccessToken();
    response = await makeRequest(newAccessToken);
  }

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(getErrorMessage(data));
  }

  return data as T;
}

export async function login(
  email: string,
  password: string,
): Promise<AuthResponse> {
  return request<AuthResponse>(
    "/auth/login/",
    {
      method: "POST",
      body: JSON.stringify({ email, password }),
    },
    false,
  );
}

export async function register(input: {
  email: string;
  first_name: string;
  last_name: string;
  password: string;
}): Promise<AuthResponse> {
  return request<AuthResponse>(
    "/auth/register/",
    {
      method: "POST",
      body: JSON.stringify(input),
    },
    false,
  );
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  return request<T>(path, options);
}

export async function restoreSession(): Promise<void> {
  await refreshAccessToken();
}

export async function revokeRefreshToken(): Promise<void> {
  const refresh = localStorage.getItem(REFRESH_TOKEN_KEY);

  if (!refresh) {
    return;
  }

  const response = await fetch(`${API_URL}/auth/logout/`, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ refresh }),
  });

  if (!response.ok) {
    const data = await response.json().catch(() => null);
    throw new Error(getErrorMessage(data));
  }
}
