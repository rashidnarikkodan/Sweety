import axios, { type InternalAxiosRequestConfig } from "axios";
import { env } from "../../config/env";

interface RetryableRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

const AUTH_SKIP_REFRESH_PATHS = [
  "/auth/login",
  "/auth/register",
  "/auth/refresh",
  "/auth/logout",
];

export const httpClient = axios.create({
  baseURL: env.API_URL,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

let activeRefreshPromise: Promise<void> | null = null;

function shouldAttemptRefresh(config?: RetryableRequestConfig): boolean {
  if (!config || config._retry) {
    return false;
  }

  const url = config.url ?? "";
  return !AUTH_SKIP_REFRESH_PATHS.some((path) => url.includes(path));
}

httpClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config as RetryableRequestConfig | undefined;

    if (
      axios.isAxiosError(error) &&
      error.response?.status === 401 &&
      shouldAttemptRefresh(originalRequest)
    ) {
      originalRequest!._retry = true;

      try {
        if (!activeRefreshPromise) {
          activeRefreshPromise = httpClient
            .post("/auth/refresh")
            .then(() => undefined)
            .finally(() => {
              activeRefreshPromise = null;
            });
        }

        await activeRefreshPromise;
        return httpClient(originalRequest!);
      } catch (refreshError) {
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  },
);
