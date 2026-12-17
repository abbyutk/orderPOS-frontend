import axios, { AxiosError, InternalAxiosRequestConfig } from "axios";
import { clearToken, getToken } from "@/lib/auth-storage";
import type { ApiEnvelope } from "@/lib/types";

export class ApiError extends Error {
  status?: number;
  errorList?: string[];

  constructor(message: string, status?: number, errorList?: string[]) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.errorList = errorList;
  }
}

export const api = axios.create({
  baseURL: "/api/pos",
  timeout: 30000,
});

api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  config.headers["ngrok-skip-browser-warning"] = "true";
  const token = getToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  if (config.data instanceof FormData) {
    delete config.headers["Content-Type"];
  }
  return config;
});

api.interceptors.response.use(
  (response) => {
    const payload = response.data as ApiEnvelope<unknown> | unknown;
    if (
      payload &&
      typeof payload === "object" &&
      "success" in payload &&
      "data" in payload
    ) {
      const envelope = payload as ApiEnvelope<unknown>;
      if (!envelope.success) {
        const list =
          envelope.data &&
          typeof envelope.data === "object" &&
          "errorList" in envelope.data
            ? (envelope.data as { errorList?: string[] }).errorList
            : undefined;
        throw new ApiError(
          envelope.message || "Request failed",
          response.status,
          list
        );
      }
      response.data = envelope.data;
    }
    return response;
  },
  (error: AxiosError<ApiEnvelope<{ errorList?: string[] }> | { error?: string }>) => {
    const status = error.response?.status;
    if (status === 401 && typeof window !== "undefined") {
      clearToken();
      if (!window.location.pathname.startsWith("/login")) {
        window.location.href = "/login";
      }
    }

    const data = error.response?.data;
    let message = error.message || "Network error";
    let errorList: string[] | undefined;

    if (data && typeof data === "object") {
      if ("message" in data && data.message) {
        message = String(data.message);
      } else if ("error" in data && data.error) {
        message = String(data.error);
      }
      if (
        "data" in data &&
        data.data &&
        typeof data.data === "object" &&
        "errorList" in data.data
      ) {
        errorList = data.data.errorList;
      }
    }

    return Promise.reject(new ApiError(message, status, errorList));
  }
);
