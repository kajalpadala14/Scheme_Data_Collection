import type { DistrictDashboardStats, WorkItem } from '../types/portal';

const TOKEN_KEY = 'zp_dantewada_token';
const LOCAL_TOKEN_KEY = 'zp_dantewada_local_token';
export const SESSION_EXPIRED_EVENT = 'zp:session-expired';

const LOCAL_SCHEMES = new Set(['SCH-04', 'SCH-07']);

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
    localStorage.removeItem(LOCAL_TOKEN_KEY);
  }
}

function getLocalToken(): string | null {
  return localStorage.getItem(LOCAL_TOKEN_KEY);
}

function setLocalToken(token: string | null) {
  if (token) {
    localStorage.setItem(LOCAL_TOKEN_KEY, token);
  } else {
    localStorage.removeItem(LOCAL_TOKEN_KEY);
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

  const json = await res.json();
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

function isLocalSchemePayload(payload: Record<string, unknown>): boolean {
  const schemeId = String(payload.scheme_id || '');
  if (LOCAL_SCHEMES.has(schemeId)) return true;
  const workId = String(payload.id || payload.work_id || '');
  return workId.includes('SCH04') || workId.includes('SCH07');
}

export async function rpc<T = unknown>(
  action: string,
  payload: Record<string, unknown> = {}
): Promise<T> {
  const appsScriptUrl = getAppsScriptUrl();
  if (!appsScriptUrl) {
    return rawRpc<T>('/api/rpc', 'application/json', getToken(), action, payload);
  }

  const remoteCall = <R = T>(act = action, pl = payload, handleExpiry = true) =>
    rawRpc<R>(appsScriptUrl, 'text/plain;charset=utf-8', getToken(), act, pl, handleExpiry);
  const localCall = <R = T>(act = action, pl = payload, handleExpiry = false) =>
    rawRpc<R>('/api/rpc', 'application/json', getLocalToken(), act, pl, handleExpiry);

  if (action === 'login') {
    const [remoteRes, localRes] = await Promise.all([
      remoteCall<{ token: string; user: unknown; bootstrap: unknown }>(),
      localCall<{ token: string }>('login', payload, false).catch(() => null),
    ]);
    if (localRes?.token) {
      setLocalToken(localRes.token);
    }
    return remoteRes as T;
  }

  if (action === 'logout') {
    await Promise.allSettled([remoteCall(), localCall()]);
    setToken(null);
    return undefined as T;
  }

  // Route Scheme 04 and Scheme 07 mutations/queries to local Express backend (server/db.json)
  if (
    (action === 'saveWork' ||
      action === 'updateWorkProgress' ||
      action === 'uploadAttachment' ||
      action === 'deleteWork') &&
    isLocalSchemePayload(payload)
  ) {
    return localCall<T>(action, payload, true);
  }

  if (action === 'listWorks') {
    const schemeId = String(payload.scheme_id || '');
    if (LOCAL_SCHEMES.has(schemeId)) {
      return localCall<T>(action, payload, false);
    }
    if (schemeId) {
      return remoteCall<T>();
    }
    const [remoteWorks, localWorks] = await Promise.all([
      remoteCall<WorkItem[]>(),
      localCall<WorkItem[]>('listWorks', payload, false).catch(() => [] as WorkItem[]),
    ]);
    const merged = [
      ...remoteWorks.filter((w) => !LOCAL_SCHEMES.has(w.scheme_id)),
      ...localWorks.filter((w) => LOCAL_SCHEMES.has(w.scheme_id)),
    ];
    return merged as T;
  }

  if (action === 'getDashboardStats') {
    const schemeId = String(payload.scheme_id || '');
    if (LOCAL_SCHEMES.has(schemeId)) {
      return localCall<T>(action, payload, false);
    }
    if (schemeId) {
      return remoteCall<T>();
    }
    const [remoteStats, localStats] = await Promise.all([
      remoteCall<DistrictDashboardStats>(),
      localCall<DistrictDashboardStats>('getDashboardStats', payload, false).catch(() => null),
    ]);
    if (!localStats) {
      return remoteStats as T;
    }

    const localSchemeMap = new Map(localStats.byScheme.map((s) => [s.scheme_id, s]));
    const byScheme = remoteStats.byScheme.map((s) =>
      LOCAL_SCHEMES.has(s.scheme_id) ? localSchemeMap.get(s.scheme_id) || s : s
    );

    const totalWorks = byScheme.reduce((sum, s) => sum + s.total, 0);
    const ongoingWorks = byScheme.reduce((sum, s) => sum + s.ongoing, 0);
    const completedWorks = byScheme.reduce((sum, s) => sum + s.completed, 0);
    const weightedProgress = byScheme.reduce((sum, s) => sum + s.avgProgress * s.total, 0);
    const overallProgress = totalWorks > 0 ? Math.round(weightedProgress / totalWorks) : 0;

    return {
      ...remoteStats,
      totalWorks,
      ongoingWorks,
      completedWorks,
      overallProgress,
      byScheme,
    } as T;
  }

  return remoteCall<T>();
}
