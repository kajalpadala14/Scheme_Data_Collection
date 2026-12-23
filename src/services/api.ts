import localSchemesFallback from '../data/localSchemesFallback.json';
import type { DistrictDashboardStats, WorkItem } from '../types/portal';

const TOKEN_KEY = 'zp_dantewada_token';
const LOCAL_TOKEN_KEY = 'zp_dantewada_local_token';
export const SESSION_EXPIRED_EVENT = 'zp:session-expired';

const LOCAL_SCHEMES = new Set(['SCH-04', 'SCH-07']);

function isLocalhostEnv(): boolean {
  if (typeof window === 'undefined') return false;
  const host = window.location.hostname;
  return host === 'localhost' || host === '127.0.0.1';
}

function getFallbackWorks(payload: Record<string, unknown> = {}): WorkItem[] {
  let list = (localSchemesFallback as unknown as WorkItem[]).map((w) => ({
    ...w,
    attachments: w.attachments || [],
    progress_logs: w.progress_logs || [],
  }));
  const schemeId = String(payload.scheme_id || '');
  const blockId = String(payload.block_id || '');
  const gpId = String(payload.gram_panchayat_id || '');
  const status = String(payload.status || '');
  const search = String(payload.search || '').trim().toLowerCase();

  if (schemeId) list = list.filter((w) => w.scheme_id === schemeId);
  if (blockId) list = list.filter((w) => w.block_id === blockId);
  if (gpId) list = list.filter((w) => w.gram_panchayat_id === gpId);
  if (status) list = list.filter((w) => w.status === status);
  if (search) {
    list = list.filter(
      (w) =>
        w.id.toLowerCase().includes(search) ||
        w.work_title.toLowerCase().includes(search) ||
        (w.work_code || '').toLowerCase().includes(search)
    );
  }
  return list;
}

function computeFallbackStats(schemeId = ''): DistrictDashboardStats {
  const list = getFallbackWorks(schemeId ? { scheme_id: schemeId } : {});
  const totalWorks = list.length;
  const notStartedWorks = list.filter((w) => w.status === 'Not Started').length;
  const ongoingWorks = list.filter((w) => w.status === 'Ongoing').length;
  const completedWorks = list.filter((w) => w.status === 'Completed').length;
  const onHoldWorks = list.filter((w) => w.status === 'On Hold').length;
  const overallProgress = totalWorks
    ? Math.round(list.reduce((s, w) => s + Number(w.progress_percent || 0), 0) / totalWorks)
    : 0;

  const schemeIds = ['SCH-04', 'SCH-07'];
  const byScheme = schemeIds.map((sid) => {
    const sw = list.filter((w) => w.scheme_id === sid);
    const total = sw.length;
    return {
      scheme_id: sid,
      name: sid === 'SCH-04' ? 'मुख्यमंत्री समग्र ग्रामीण विकास योजना' : 'बस्तर विकास प्राधिकरण',
      total,
      ongoing: sw.filter((w) => w.status === 'Ongoing').length,
      completed: sw.filter((w) => w.status === 'Completed').length,
      avgProgress: total
        ? Math.round(sw.reduce((s, w) => s + Number(w.progress_percent || 0), 0) / total)
        : 0,
    };
  });

  return {
    totalSchemes: 8,
    totalBlocks: 4,
    totalGramPanchayats: 170,
    totalWorks,
    notStartedWorks,
    ongoingWorks,
    completedWorks,
    onHoldWorks,
    overallProgress,
    byScheme,
    byBlock: [],
    byGP: [],
    recentUpdates: [],
    latestPhotos: [],
  };
}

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
  const useLocalBackend = isLocalhostEnv();

  if (!appsScriptUrl) {
    if (!useLocalBackend) {
      if (action === 'listWorks') return getFallbackWorks(payload) as T;
      if (action === 'getDashboardStats') return computeFallbackStats(String(payload.scheme_id || '')) as T;
    }
    return rawRpc<T>('/api/rpc', 'application/json', getToken(), action, payload);
  }

  const remoteCall = <R = T>(act = action, pl = payload, handleExpiry = true) =>
    rawRpc<R>(appsScriptUrl, 'text/plain;charset=utf-8', getToken(), act, pl, handleExpiry);
  const localCall = <R = T>(act = action, pl = payload, handleExpiry = false) =>
    rawRpc<R>('/api/rpc', 'application/json', getLocalToken(), act, pl, handleExpiry);

  if (action === 'login') {
    const [remoteRes, localRes] = await Promise.all([
      remoteCall<{ token: string; user: unknown; bootstrap: unknown }>(),
      useLocalBackend ? localCall<{ token: string }>('login', payload, false).catch(() => null) : Promise.resolve(null),
    ]);
    if (localRes?.token) {
      setLocalToken(localRes.token);
    }
    return remoteRes as T;
  }

  if (action === 'logout') {
    await Promise.allSettled(useLocalBackend ? [remoteCall(), localCall()] : [remoteCall()]);
    setToken(null);
    return undefined as T;
  }

  if (
    useLocalBackend &&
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
      if (useLocalBackend) {
        return localCall<T>(action, payload, true);
      }
      return getFallbackWorks(payload) as T;
    }
    if (schemeId) {
      return remoteCall<T>();
    }
    const [remoteWorks, localWorks] = await Promise.all([
      remoteCall<WorkItem[]>(),
      useLocalBackend
        ? localCall<WorkItem[]>('listWorks', payload, true)
        : Promise.resolve(getFallbackWorks(payload)),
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
      if (useLocalBackend) {
        return localCall<T>(action, payload, true);
      }
      return computeFallbackStats(schemeId) as T;
    }
    if (schemeId) {
      return remoteCall<T>();
    }
    const [remoteStats, localStats] = await Promise.all([
      remoteCall<DistrictDashboardStats>(),
      useLocalBackend
        ? localCall<DistrictDashboardStats>('getDashboardStats', payload, true)
        : Promise.resolve(computeFallbackStats()),
    ]);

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
