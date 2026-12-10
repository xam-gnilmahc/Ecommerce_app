import NetInfo from '@react-native-community/netinfo';
import setting from '../config/setting';
import { getAccessToken } from './tokenStore';

export type ApiError = Error & {
  isOffline?: boolean;
  status?: number;
  code?: string;
  details?: unknown;
};

export const isOfflineError = (error: unknown): boolean =>
  !!error && (error as ApiError).isOffline === true;

const createError = (
  message: string,
  extra: Partial<ApiError> = {},
): ApiError => Object.assign(new Error(message), extra);

// AuthContext registers a refresher. The client uses it on a 401 and retries
// the request once with the new token. When it returns null the session is
// already cleared, so the request fails cleanly.
let sessionRefresher: (() => Promise<string | null>) | null = null;

export const setSessionRefresher = (
  refresher: (() => Promise<string | null>) | null,
) => {
  sessionRefresher = refresher;
};

const BASE_URL = String(setting.SUPABASE_URL || '').replace(/\/+$/, '');

type QueryValue = string | number | boolean | null | undefined;

export type RequestOptions = {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  body?: unknown;
  query?: Record<string, QueryValue>;
  headers?: Record<string, string>;
  auth?: boolean;
};

const buildUrl = (path: string, query?: Record<string, QueryValue>): string => {
  const url = path.startsWith('http') ? path : `${BASE_URL}${path}`;
  if (!query) return url;

  const params = new URLSearchParams();
  Object.entries(query).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') return;
    params.append(key, String(value));
  });

  const qs = params.toString();
  return qs ? `${url}?${qs}` : url;
};

const isOnline = async (): Promise<boolean> => {
  const state = await NetInfo.fetch();
  return Boolean(state.isConnected) && state.isInternetReachable !== false;
};

const readBody = async (response: Response): Promise<any> => {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
};

/**
 * The single HTTP client for the app. Every backend call goes through here.
 */
export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  // Request interceptor: fail fast while offline.
  const online = await isOnline();
  if (!online) {
    throw createError('No internet connection', {
      isOffline: true,
      code: 'offline',
    });
  }

  const useAuth = options.auth !== false;
  let token = useAuth ? getAccessToken() : null;

  const send = (bearer: string | null) => {
    const headers: Record<string, string> = {
      apikey: String(setting.SUPABASE_KEY || ''),
      Accept: 'application/json',
      ...(options.body !== undefined
        ? { 'Content-Type': 'application/json' }
        : {}),
      ...options.headers,
    };
    // Always send an Authorization header: the user token when there is one,
    // the anon key otherwise, so public reads still pass RLS.
    headers.Authorization = `Bearer ${bearer || setting.SUPABASE_KEY}`;

    return fetch(buildUrl(path, options.query), {
      method: options.method ?? 'GET',
      headers,
      body:
        options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });
  };

  let response: Response;
  try {
    response = await send(token);
  } catch {
    throw createError('Network request failed. Check your connection.', {
      code: 'network',
    });
  }

  // Response interceptor: on 401 ask the auth layer to refresh the session,
  // then retry this one request with the new token.
  if (response.status === 401 && useAuth && token && sessionRefresher) {
    const nextToken = await sessionRefresher().catch(() => null);
    if (nextToken) {
      token = nextToken;
      try {
        response = await send(nextToken);
      } catch {
        throw createError('Network request failed. Check your connection.', {
          code: 'network',
        });
      }
    }
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const body = await readBody(response);

  if (!response.ok) {
    const message =
      (body && (body.message || body.error_description || body.hint)) ||
      `Request failed (${response.status})`;
    throw createError(String(message), {
      status: response.status,
      code: body && typeof body === 'object' ? body.code : undefined,
      details: body,
    });
  }

  return body as T;
}

export const apiClient = {
  get: <T>(path: string, options?: Omit<RequestOptions, 'method' | 'body'>) =>
    apiRequest<T>(path, { ...options, method: 'GET' }),

  post: <T>(
    path: string,
    body?: unknown,
    options?: Omit<RequestOptions, 'method' | 'body'>,
  ) => apiRequest<T>(path, { ...options, method: 'POST', body }),

  patch: <T>(
    path: string,
    body?: unknown,
    options?: Omit<RequestOptions, 'method' | 'body'>,
  ) => apiRequest<T>(path, { ...options, method: 'PATCH', body }),

  delete: <T>(
    path: string,
    options?: Omit<RequestOptions, 'method' | 'body'>,
  ) => apiRequest<T>(path, { ...options, method: 'DELETE' }),
};
