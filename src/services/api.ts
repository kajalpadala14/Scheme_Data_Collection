const TOKEN_KEY = 'zp_dantewada_token';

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
  return Boolean(getAppsScriptUrl());
}

export async function rpc<T = unknown>(
  action: string,
  payload: Record<string, unknown> = {}
): Promise<T> {
  const appsScriptUrl = getAppsScriptUrl();
  if (!appsScriptUrl) {
    throw new Error(
      'VITE_APPS_SCRIPT_URL is not configured in .env. Please add your Google Apps Script Web App URL to .env and restart the server.'
    );
  }

  const token = getToken();
  const body = JSON.stringify({ action, token, payload });

  const res = await fetch(appsScriptUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body,
  });

  const json = await res.json();
  if (!json.ok) {
    throw new Error(json.error || `Request failed (${action})`);
  }
  return json.data as T;
}
