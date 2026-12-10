// Holds the current access token in memory, so the API client never has to
// await AsyncStorage on every request. AuthContext is the only writer.
let accessToken: string | null = null;

export const setAccessToken = (token: string | null) => {
  accessToken = token;
};

export const getAccessToken = (): string | null => accessToken;
