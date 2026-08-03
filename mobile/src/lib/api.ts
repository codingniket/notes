import { getStoredToken } from "@/lib/storage";

const configuredApiUrl = process.env.EXPO_PUBLIC_API_URL?.trim();
export const API_URL = configuredApiUrl?.replace(/\/$/, "") ?? "";

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public code?: string
  ) {
    super(message);
  }
}

export async function apiFetch<T>(
  path: string,
  init: RequestInit = {},
  authenticated = true
): Promise<T> {
  if (!API_URL) {
    throw new ApiError(
      "Mobile API is not configured. Set EXPO_PUBLIC_API_URL to the HTTPS Vercel application URL and rebuild the app.",
      0,
      "API_NOT_CONFIGURED"
    );
  }
  if (!API_URL.startsWith("https://")) {
    throw new ApiError(
      "EXPO_PUBLIC_API_URL must be the HTTPS origin of the deployed Vercel application.",
      0,
      "INVALID_API_URL"
    );
  }
  const token = authenticated ? await getStoredToken() : null;
  const headers = new Headers(init.headers);
  headers.set("Accept", "application/json");
  headers.set("X-Client-Platform", "mobile");
  if (init.body) headers.set("Content-Type", "application/json");
  if (token) headers.set("Authorization", `Bearer ${token}`);

  const response = await fetch(`${API_URL}${path}`, { ...init, headers });
  const result = await response.json().catch(() => ({}));
  if (!response.ok)
    throw new ApiError(
      result.error?.message ?? "The request could not be completed.",
      response.status,
      result.error?.code
    );
  return result as T;
}
