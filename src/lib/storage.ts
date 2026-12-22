const ACCESS_TOKEN_KEY = "snidel_access_token";
const REFRESH_TOKEN_KEY = "snidel_refresh_token";

function safeGet(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSet(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // storage may be unavailable (private mode / quota) — ignore silently
  }
}

function safeRemove(key: string): void {
  try {
    window.localStorage.removeItem(key);
  } catch {
    // ignore
  }
}

export const storage = {
  getAccessToken(): string | null {
    return safeGet(ACCESS_TOKEN_KEY);
  },
  setAccessToken(token: string): void {
    safeSet(ACCESS_TOKEN_KEY, token);
  },
  getRefreshToken(): string | null {
    return safeGet(REFRESH_TOKEN_KEY);
  },
  setRefreshToken(token: string): void {
    safeSet(REFRESH_TOKEN_KEY, token);
  },
  clearTokens(): void {
    safeRemove(ACCESS_TOKEN_KEY);
    safeRemove(REFRESH_TOKEN_KEY);
  },
  getItem(key: string): string | null {
    return safeGet(key);
  },
  setItem(key: string, value: string): void {
    safeSet(key, value);
  },
  removeItem(key: string): void {
    safeRemove(key);
  },
};
