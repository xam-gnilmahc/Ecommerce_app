import NetInfo from '@react-native-community/netinfo';
import setting from '../config/setting';
import { getAccessToken, notifyUnauthorized } from './tokenStore';

// single place in the app that talks to the backend; screens and api files
// all go through it, so base url, token and errors are handled in one spot

// Supabase url from .env, trailing slashes trimmed so paths join cleanly
const BASE_URL = String(setting.SUPABASE_URL || '').replace(/\/+$/, '');

// Error with extra context: `status` is the HTTP code (cart checks 409 on a
// double add), `code` is Supabase's error code, `isOffline` means no connection.
export type ApiError = Error & {
  isOffline?: boolean;
  status?: number;
  code?: string;
  details?: unknown;
};

// used by queryClient's retry logic: offline errors retry when the network
// comes back, real server errors don't
export const isOfflineError = (error: unknown): boolean =>
  !!error && (error as ApiError).isOffline === true;

type QueryValue = string | number | boolean | null | undefined;

// everything optional except the path; common case is just
// `apiClient.get('/rest/v1/products')`
export type RequestOptions = {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  body?: unknown;
  /** Filters/sorting, e.g. { user_id: 'eq.12', order: 'created_at.desc' }. */
  query?: Record<string, QueryValue>;
  /** Extra headers, e.g. { Prefer: 'return=representation' }. */
  headers?: Record<string, string>;
  /** false = call runs without a signed-in user: the Stripe payment intent,
   *  the email function and the password reset lookup. */
  auth?: boolean;
  /** Ask PostgREST for the row total without sending the rows. */
  count?: boolean;
};

/** What `count: true` returns: the rows plus the total matched. */
export type CountedResponse<T> = { data: T; count: number };

// wraps a plain message plus a few extra fields into an Error object
const createError = (
  message: string,
  extra: Partial<ApiError> = {},
): ApiError => Object.assign(new Error(message), extra);

// joins BASE_URL onto the short path, then turns the query object into the
// "?a=b" part; empty values are skipped so callers never build it by hand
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

export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  // check the connection first so we fail fast with a clear message
  // instead of waiting on a request that cannot work
  const online = await NetInfo.fetch();
  if (!online) {
    throw createError('No internet connection', {
      isOffline: true,
      code: 'offline',
    });
  }

  // token is in memory after sign-in; auth:false calls skip it and use the anon key
  const token = options.auth === false ? null : getAccessToken();

  // file uploads send FormData; fetch sets the multipart boundary itself, so
  // we must not add a Content-Type header and must not JSON.stringify it
  const isFormData =
    typeof FormData !== 'undefined' && options.body instanceof FormData;

  const headers: Record<string, string> = {
    // Supabase turns away any request that does not carry this key.
    apikey: String(setting.SUPABASE_KEY || ''),
    // your JWT after login, which is what lets RLS see your rows. No JWT yet
    // (or auth:false), so the anon key goes here instead, which keeps public
    // reads and the password reset working while nobody is signed in.
    Authorization: `Bearer ${token || setting.SUPABASE_KEY}`,
    // only when sending data; a plain GET has no body
    ...(options.body !== undefined && !isFormData
      ? { 'Content-Type': 'application/json' }
      : {}),
    // PostgREST reports how many rows matched in the Content-Range header,
    // without shipping the rows. The badge counts use it.
    ...(options.count ? { Prefer: 'count=exact' } : {}),
    // anything extra the caller asked for, passed straight through
    ...(options.headers || {}),
  };

  // the actual request. If the network drops mid-flight, fetch throws and
  // we turn it into an error the screens already know how to read
  let response: Response;
  try {
    response = await fetch(buildUrl(path, options.query), {
      method: options.method ?? 'GET',
      headers,
      body:
        options.body === undefined
          ? undefined
          : isFormData
          ? (options.body as FormData)
          : JSON.stringify(options.body),
    });
  } catch {
    throw createError('Network request failed. Check your connection.', {
      code: 'network',
    });
  }

  // 204 means done with nothing to send back (a delete, or a patch with no
  // return representation), so there is no body to read
  if (response.status === 204) {
    return undefined as T;
  }

  // usually JSON, but some failures come back as plain text, so fall back to
  // the raw string rather than crashing
  const text = await response.text();
  let body: any = null;
  if (text) {
    try {
      body = JSON.parse(text);
    } catch {
      body = text;
    }
  }

  // not a 2xx: build the error from whatever message Supabase sent, so the
  // screen shows the real reason instead of a generic "something failed"
  if (!response.ok) {
    // 401 means our token is no longer accepted (expired or revoked). Only a
    // request that carried the user's JWT counts: anon-key and `auth: false`
    // calls (Stripe, email) must never sign anyone out. The first kick nulls
    // the token, so concurrent 401s cannot fire twice.
    if (response.status === 401 && token && options.auth !== false) {
      notifyUnauthorized();
    }
    const message =
      (body && (body.message || body.error_description || body.hint)) ||
      `Request failed (${response.status})`;
    throw createError(String(message), {
      status: response.status,
      code: body && typeof body === 'object' ? body.code : undefined,
      details: body,
    });
  }

  // the count arrives in a Content-Range header like "0-9/42"; the part
  // after the slash is how many rows matched in total
  if (options.count) {
    const range = response.headers.get('content-range');
    const total = range && range.includes('/')
      ? Number(range.split('/').pop())
      : Number.NaN;
    return { data: body, count: Number.isFinite(total) ? total : 0 } as unknown as T;
  }

  return body as T;
}

// the four verbs the rest of the app uses, so screens can read like
// `apiClient.get('/rest/v1/orders', { query: {...} })` and never touch
// fetch, headers or error parsing themselves
export const apiClient = {
  get: <T>(path: string, options?: Omit<RequestOptions, 'method' | 'body'>) =>
    apiRequest<T>(path, { ...options, method: 'GET' }),

  /** Same as get, but also reports the total row count (used for badges). */
  getWithCount: <T>(
    path: string,
    options?: Omit<RequestOptions, 'method' | 'body' | 'count'>,
  ) =>
    apiRequest<CountedResponse<T>>(path, {
      ...options,
      method: 'GET',
      count: true,
    }),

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
