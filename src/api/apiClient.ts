import NetInfo from '@react-native-community/netinfo';
import setting from '../config/setting';
import { getAccessToken, notifyUnauthorized } from './tokenStore';

// This is the one place in the app that talks to the backend.
// Every screen and every API file calls into it, so things like the address,
// the login token and the error handling only ever get written once here.

// The address of our Supabase project, taken from .env. Any trailing slash
// is trimmed so paths like "/rest/v1/orders" join onto it cleanly.
const BASE_URL = String(setting.SUPABASE_URL || '').replace(/\/+$/, '');

// An error that carries a little more than a message, so the screen that
// catches it can decide what to do. `status` is the HTTP code (the cart
// checks for 409 when something was added twice), `code` is Supabase's own
// error code, and `isOffline` means the phone simply has no connection.
export type ApiError = Error & {
  isOffline?: boolean;
  status?: number;
  code?: string;
  details?: unknown;
};

// Used by the retry logic in queryClient: an offline error is worth retrying
// once the network comes back, a real server error is not.
export const isOfflineError = (error: unknown): boolean =>
  !!error && (error as ApiError).isOffline === true;

type QueryValue = string | number | boolean | null | undefined;

// What a caller can ask for. Everything is optional except the path itself,
// so the common case is just `apiClient.get('/rest/v1/products')`.
export type RequestOptions = {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  body?: unknown;
  /** Filters and sorting, e.g. { user_id: 'eq.12', order: 'created_at.desc' }. */
  query?: Record<string, QueryValue>;
  /** Rare extra headers, e.g. { Prefer: 'return=representation' }. */
  headers?: Record<string, string>;
  /** false means "this call happens without a signed-in user" — the Stripe
   *  payment intent, the email function and the password reset lookup. */
  auth?: boolean;
  /** Ask PostgREST for a row total without sending the rows themselves. */
  count?: boolean;
};

/** What `count: true` returns: the rows, plus how many matched in total. */
export type CountedResponse<T> = { data: T; count: number };

// Turns a plain message plus a few extra fields into an Error object.
const createError = (
  message: string,
  extra: Partial<ApiError> = {},
): ApiError => Object.assign(new Error(message), extra);

// Sticks the Supabase address onto the short path a caller gave us, then
// turns the query object into the "?a=b&c=d" part of the URL. Empty values
// are skipped so callers never have to build the string by hand.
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
  // Check the connection first. A dead network gives a friendlier message
  // this way, and it stops us from waiting on a request that cannot work.
  const online = await NetInfo.fetch();
  if (!online) {
    throw createError('No internet connection', {
      isOffline: true,
      code: 'offline',
    });
  }

  // The login token sits in memory from the moment you sign in. Calls that
  // deliberately run without a user skip it and fall back to the anon key.
  const token = options.auth === false ? null : getAccessToken();

  const headers: Record<string, string> = {
    // Supabase turns away any request that does not carry this key.
    apikey: String(setting.SUPABASE_KEY || ''),
    // After login this is your JWT, which is what lets RLS see your rows.
    // Before login (or for the calls above) there is no JWT, so the anon key
    // goes here instead — that is what keeps public reads and the password
    // reset working while nobody is signed in.
    Authorization: `Bearer ${token || setting.SUPABASE_KEY}`,
    // Only needed when we are sending data; a plain GET has no body.
    ...(options.body !== undefined
      ? { 'Content-Type': 'application/json' }
      : {}),
    // Asks PostgREST to report how many rows matched in the Content-Range
    // header, without shipping the rows themselves. The badge counts use it.
    ...(options.count ? { Prefer: 'count=exact' } : {}),
    // Anything extra the caller asked for, passed straight through.
    ...(options.headers || {}),
  };

  // The actual request. If the network drops mid-flight, fetch throws, and
  // we turn that into an error the screens already know how to read.
  let response: Response;
  try {
    response = await fetch(buildUrl(path, options.query), {
      method: options.method ?? 'GET',
      headers,
      body:
        options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });
  } catch {
    throw createError('Network request failed. Check your connection.', {
      code: 'network',
    });
  }

  // 204 is "done, nothing to send back" — a delete or a patch with no
  // return representation. There is no body to read, so hand back nothing.
  if (response.status === 204) {
    return undefined as T;
  }

  // Read whatever came back. It is usually JSON, but on some failures it is
  // plain text, so we fall back to the raw string rather than crashing.
  const text = await response.text();
  let body: any = null;
  if (text) {
    try {
      body = JSON.parse(text);
    } catch {
      body = text;
    }
  }

  // Not a 2xx — build an error from whatever message Supabase sent, so the
  // screen can show the real reason instead of a generic "something failed".
  if (!response.ok) {
    // 401 means our token is no longer accepted (expired or revoked). Only a
    // request that actually carried the user's JWT counts — anon-key and
    // `auth: false` calls (Stripe, email) must never sign anyone out. The
    // first kick nulls the token, so concurrent 401s cannot fire twice.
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

  // The count the caller asked for arrives in a header that looks like
  // "0-9/42" — the part after the slash is how many rows matched in total.
  if (options.count) {
    const range = response.headers.get('content-range');
    const total = range && range.includes('/')
      ? Number(range.split('/').pop())
      : Number.NaN;
    return { data: body, count: Number.isFinite(total) ? total : 0 } as unknown as T;
  }

  return body as T;
}

// The four verbs the rest of the app uses. They exist so screens can read
// like `apiClient.get('/rest/v1/orders', { query: {...} })` and never touch
// fetch, headers or error parsing themselves.
export const apiClient = {
  get: <T>(path: string, options?: Omit<RequestOptions, 'method' | 'body'>) =>
    apiRequest<T>(path, { ...options, method: 'GET' }),

  /** Same as get, but also reports the total row count — used for badges. */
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
