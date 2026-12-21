import axios, { AxiosError, CanceledError, type AxiosResponse, type InternalAxiosRequestConfig } from 'axios';
import { config } from '@/config/env';
import { clearCustomer, getCustomer } from '@/features/auth/customerStore';
import { logger } from '@/lib/logger';
import type { ApiEnvelope, ValidationErrorData } from '@/types/api';
import { ApiError, NetworkError, UnexpectedResponseError } from './errors';

declare module 'axios' {
  interface InternalAxiosRequestConfig {
    metadata?: { startedAt: number };
  }
}

const log = logger.child('http');

const DEFAULT_TIMEOUT_MS = 15_000;

type Primitive = string | number | boolean;
export type QueryParams = Record<string, Primitive | null | undefined>;
export type FormFields = Record<string, Primitive | Blob | null | undefined>;

export interface RequestOptions {
  query?: QueryParams;
  form?: FormFields;
  signal?: AbortSignal;
  timeoutMs?: number;
}

export interface ApiResult<T> {
  data: T;
  message: string;
}

export function buildFormData(fields: FormFields): FormData {
  const form = new FormData();
  for (const [key, value] of Object.entries(fields)) {
    if (value === null || value === undefined) continue;
    form.append(key, value instanceof Blob ? value : String(value));
  }
  return form;
}

export function cleanParams(query: QueryParams | undefined): Record<string, Primitive> | undefined {
  if (!query) return undefined;
  const entries = Object.entries(query).filter((entry): entry is [string, Primitive] => {
    const value = entry[1];
    return value !== null && value !== undefined && value !== '';
  });
  return entries.length > 0 ? Object.fromEntries(entries) : undefined;
}

function isEnvelope(value: unknown): value is ApiEnvelope<unknown> {
  return (
    typeof value === 'object' &&
    value !== null &&
    'success' in value &&
    typeof (value as { success: unknown }).success === 'boolean'
  );
}

function extractDetails(data: unknown): string[] {
  const list = (data as ValidationErrorData | null)?.errorList;
  return Array.isArray(list) ? list.filter((item): item is string => typeof item === 'string') : [];
}

function describe(req: InternalAxiosRequestConfig | undefined) {
  return {
    method: req?.method?.toUpperCase(),
    path: req?.url ?? '',
    durationMs: req?.metadata ? Date.now() - req.metadata.startedAt : undefined,
  };
}

export const apiClient = axios.create({
  baseURL: config.apiBasePath,
  timeout: DEFAULT_TIMEOUT_MS,
  headers: { Accept: 'application/json' },
  transitional: { clarifyTimeoutError: true },
});

apiClient.interceptors.request.use((req) => {
  // ngrok free tier serves an HTML warning page instead of the API without this.
  req.headers.set('ngrok-skip-browser-warning', 'true');
  if (req.data instanceof FormData) req.headers.delete('Content-Type');
  const token = getCustomer()?.token;
  if (token) req.headers.set('Authorization', `Bearer ${token}`);
  req.metadata = { startedAt: Date.now() };
  return req;
});

function rejectEnvelope(response: AxiosResponse): never {
  const info = { ...describe(response.config), status: response.status };
  const body: unknown = response.data;

  if (!isEnvelope(body)) {
    const level = response.status >= 500 ? 'error' : 'warn';
    log[level]('Response did not match the API envelope', { ...info, contentType: response.headers['content-type'] });
    throw new UnexpectedResponseError('Response did not match the API envelope', response.status, info.path);
  }

  const details = extractDetails(body.data);
  log[response.status >= 500 ? 'error' : 'warn']('API request failed', { ...info, message: body.message, details });
  throw new ApiError(body.message || 'Request failed', response.status, info.path, details);
}

apiClient.interceptors.response.use(
  (response) => {
    const body: unknown = response.data;
    if (!isEnvelope(body) || !body.success) rejectEnvelope(response);
    if (body.data === null || body.data === undefined) {
      const info = { ...describe(response.config), status: response.status };
      log.error('API returned success without data', info);
      throw new UnexpectedResponseError('API returned success without data', response.status, info.path);
    }
    log.debug('API request succeeded', { ...describe(response.config), status: response.status });
    return response;
  },
  (error: unknown) => {
    if (error instanceof CanceledError || axios.isCancel(error)) {
      throw new DOMException('Request aborted', 'AbortError');
    }
    if (!(error instanceof AxiosError)) throw error;

    if (error.response?.status === 401 && error.config?.headers?.has('Authorization')) {
      log.warn('Customer token rejected; signing out', describe(error.config));
      clearCustomer();
    }
    if (error.response) rejectEnvelope(error.response);

    const info = describe(error.config);
    const timedOut = error.code === AxiosError.ETIMEDOUT || error.code === AxiosError.ECONNABORTED;
    log.warn(timedOut ? 'Request timed out' : 'Network request failed', { ...info, code: error.code }, error);
    throw new NetworkError(timedOut ? 'Request timed out' : 'Network request failed', info.path, timedOut, { cause: error });
  },
);

async function request<T>(method: 'GET' | 'POST', path: string, options: RequestOptions = {}): Promise<ApiResult<T>> {
  const response = await apiClient.request<ApiEnvelope<T>>({
    method,
    url: path,
    params: cleanParams(options.query),
    data: options.form ? buildFormData(options.form) : undefined,
    signal: options.signal,
    timeout: options.timeoutMs,
  });
  const body = response.data;
  return { data: body.data as T, message: body.message };
}

export const http = {
  get: <T>(path: string, options?: Omit<RequestOptions, 'form'>) => request<T>('GET', path, options),
  post: <T>(path: string, options?: RequestOptions) => request<T>('POST', path, options),
};
