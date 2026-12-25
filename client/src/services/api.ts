/** Общий HTTP-клиент: базовый URL, JWT и единый ApiError. */

const TOKEN_KEY = 'token';

const configuredBaseUrl = (import.meta.env.VITE_API_URL as string | undefined)?.trim();
export const API_BASE_URL = (configuredBaseUrl || '/api').replace(/\/+$/, '');

/** Домен для относительных путей загрузок вида `/uploads/cover.png`. */
const API_ORIGIN = /^https?:\/\//i.test(API_BASE_URL)
  ? new URL(API_BASE_URL).origin
  : '';

export class ApiError extends Error {
  readonly status: number;
  readonly code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

export const tokenStorage = {
  get(): string | null {
    return localStorage.getItem(TOKEN_KEY);
  },
  set(token: string): void {
    localStorage.setItem(TOKEN_KEY, token);
  },
  clear(): void {
    localStorage.removeItem(TOKEN_KEY);
  },
};

type UnauthorizedHandler = () => void;
let unauthorizedHandler: UnauthorizedHandler | null = null;

/** Ставит AuthContext: отклонённый токен сбрасывает сессию один раз. */
export function setUnauthorizedHandler(handler: UnauthorizedHandler | null): void {
  unauthorizedHandler = handler;
}

export interface ApiRequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  headers?: Record<string, string>;
  /** false — для публичных запросов: вход, регистрация, каталог. */
  auth?: boolean;
  signal?: AbortSignal;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

async function parseResponseBody(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) return null;

  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

function getErrorMessage(payload: unknown, status: number): string {
  if (isRecord(payload)) {
    if (typeof payload.error === 'string' && payload.error) return payload.error;
    if (typeof payload.message === 'string' && payload.message) return payload.message;
  }
  if (typeof payload === 'string' && payload) return payload;
  return `Request failed with status ${status}`;
}

function getErrorCode(payload: unknown): string | undefined {
  if (isRecord(payload) && typeof payload.code === 'string') {
    return payload.code;
  }
  return undefined;
}

export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  const { method = 'GET', body, headers = {}, auth = true, signal } = options;

  const finalHeaders = new Headers(headers);
  let payload: BodyInit | undefined;

  if (body instanceof FormData) {
    payload = body;
  } else if (body !== undefined) {
    finalHeaders.set('Content-Type', 'application/json');
    payload = JSON.stringify(body);
  }

  const token = tokenStorage.get();
  if (auth && token) {
    finalHeaders.set('Authorization', `Bearer ${token}`);
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers: finalHeaders,
      body: payload,
      signal,
    });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new ApiError('Network error', 0, 'NETWORK_ERROR');
  }

  const data = await parseResponseBody(response);

  if (!response.ok) {
    const code = getErrorCode(data);

  // Токен отклонён или аккаунт заблокирован — сбрасываем сессию.
    if (token && (response.status === 401 || code === 'BANNED')) {
      tokenStorage.clear();
      unauthorizedHandler?.();
    }

    throw new ApiError(
      getErrorMessage(data, response.status),
      response.status,
      code,
    );
  }

  return data as T;
}

/** Превращает сохранённый путь в URL, который грузит браузер. */
export function resolveAssetUrl(path?: string | null): string | undefined {
  if (!path) return undefined;
  if (/^(?:[a-z]+:)?\/\//i.test(path) || path.startsWith('data:') || path.startsWith('blob:')) {
    return path;
  }
  if (path.startsWith('/')) return `${API_ORIGIN}${path}`;
  return path;
}
