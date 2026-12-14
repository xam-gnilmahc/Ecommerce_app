// Holds the current access token in memory, so the API client never has to
// await AsyncStorage on every request. AuthContext is the only writer.
let accessToken: string | null = null;

export const setAccessToken = (token: string | null) => {
  accessToken = token;
};

export const getAccessToken = (): string | null => accessToken;

// Called by the API client when the server rejects our token (401). The API
// client lives outside React, so it cannot clear the session itself — this
// callback is the wire back to AuthContext, which registers it on mount.
let onUnauthorized: (() => void) | null = null;

export const setOnUnauthorized = (cb: (() => void) | null) => {
  onUnauthorized = cb;
};

export const notifyUnauthorized = () => {
  onUnauthorized?.();
};
