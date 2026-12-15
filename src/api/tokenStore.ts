// Access token held in memory so the API client skips AsyncStorage on every
// request. AuthContext is the only writer.
let accessToken: string | null = null;

export const setAccessToken = (token: string | null) => {
  accessToken = token;
};

export const getAccessToken = (): string | null => accessToken;

// Called by the API client on 401. It lives outside React, so this callback
// is how it reaches AuthContext (registered on mount) to clear the session.
let onUnauthorized: (() => void) | null = null;

export const setOnUnauthorized = (cb: (() => void) | null) => {
  onUnauthorized = cb;
};

export const notifyUnauthorized = () => {
  onUnauthorized?.();
};
