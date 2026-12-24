export const SESSION_EXPIRED_EVENT = 'zp:session-expired';

const TOKEN_KEY = 'zp_dantewada_token';

export function isSessionExpiredError(message: string): boolean {
  const lower = message.toLowerCase();
  return lower.includes('session expired') || lower.includes('session invalid');
}

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string | null) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

export function getAppsScriptUrl(): string {
  return (import.meta.env.VITE_APPS_SCRIPT_URL || '').trim();
}

export function isEnvConfigured(): boolean {
  return true;
}

async function rawRpc<T = unknown>(
  endpoint: string,
  contentType: string,
  token: string | null,
  action: string,
  payload: Record<string, unknown>,
  handleSessionExpiry = true
): Promise<T> {
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': contentType },
    body: JSON.stringify({ action, token, payload }),
  });

  const text = await res.text();
  let json: { ok?: boolean; data?: T; error?: string };
  try {
    json = JSON.parse(text) as { ok?: boolean; data?: T; error?: string };
  } catch {
    throw new Error(`Invalid server response (${res.status}) for ${action}`);
  }

  if (!json.ok) {
    const errorMessage = json.error || `Request failed (${action})`;
    if (
      handleSessionExpiry &&
      action !== 'login' &&
      action !== 'logout' &&
      action !== 'getBootstrap' &&
      (res.status === 401 || isSessionExpiredError(errorMessage))
    ) {
      setToken(null);
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent(SESSION_EXPIRED_EVENT, { detail: errorMessage }));
      }
    }
    throw new Error(errorMessage);
  }
  return json.data as T;
}

export async function rpc<T = unknown>(
  action: string,
  payload: Record<string, unknown> = {}
): Promise<T> {
  const appsScriptUrl = getAppsScriptUrl();
  const endpoint = appsScriptUrl || '/api/rpc';
  const contentType = appsScriptUrl ? 'text/plain;charset=utf-8' : 'application/json';

  if (action === 'logout') {
    try {
      await rawRpc(endpoint, contentType, getToken(), action, payload, false);
    } finally {
      setToken(null);
    }
    return undefined as T;
  }

  return rawRpc<T>(endpoint, contentType, getToken(), action, payload, true);
}
