import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { getToken, rpc, SESSION_EXPIRED_EVENT, setToken } from '../services/api';
import { TRANSLATIONS, type Language } from '../i18n/translations';
import { DANTEWADA_GRAM_PANCHAYATS } from '../data/dantewadaMasterData';
import type {
  Block,
  GramPanchayat,
  MonitoringEvaluationParameter,
  Role,
  RoleId,
  Scheme,
  User,
} from '../types/portal';

interface BootstrapData {
  user: User;
  roles: Role[];
  schemes: Scheme[];
  blocks: Block[];
  gram_panchayats: GramPanchayat[];
  monitoring_parameters?: MonitoringEvaluationParameter[];
  settings: Record<string, string>;
}

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  lang: Language;
  setLang: (lang: Language) => void;
  t: (key: string) => string;
  roles: Role[];
  schemes: Scheme[];
  blocks: Block[];
  gramPanchayats: GramPanchayat[];
  monitoringParameters: MonitoringEvaluationParameter[];
  settings: Record<string, string>;
  sessionError: string;
  clearSessionError: () => void;
  login: (userId: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshBootstrap: () => Promise<void>;
  hasRole: (...allowed: RoleId[]) => boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);
const BOOTSTRAP_CACHE_KEY = 'zp_dantewada_bootstrap_cache';

function normalizeBlockId(raw: string): string {
  const s = String(raw || '').trim();
  if (!s) return '';
  if (s.startsWith('BLK-')) return s;
  const lower = s.toLowerCase();
  if (
    lower.includes('dantewada') ||
    s.includes('दंतेवाड़ा') ||
    s.includes('दन्तेवाड़ा') ||
    s.includes('दंतेवाडा') ||
    s.includes('दन्तेवाडा') ||
    lower === 'dtw'
  ) {
    return 'BLK-DTW';
  }
  if (lower.includes('geedam') || s.includes('गीदम') || lower === 'gdm') return 'BLK-GDM';
  if (lower.includes('katekalyan') || s.includes('कटेकल्याण') || lower === 'ktk') return 'BLK-KTK';
  if (
    lower.includes('kuakonda') ||
    s.includes('कुआकोंडा') ||
    s.includes('कुआकोण्डा') ||
    s.includes('कुआकोंड़ा') ||
    lower === 'kkd'
  ) {
    return 'BLK-KKD';
  }
  return s;
}

function readCachedBootstrap(): BootstrapData | null {
  try {
    const raw = localStorage.getItem(BOOTSTRAP_CACHE_KEY);
    return raw ? (JSON.parse(raw) as BootstrapData) : null;
  } catch {
    return null;
  }
}

function writeCachedBootstrap(data: BootstrapData | null) {
  try {
    if (data) {
      localStorage.setItem(BOOTSTRAP_CACHE_KEY, JSON.stringify(data));
    } else {
      localStorage.removeItem(BOOTSTRAP_CACHE_KEY);
    }
  } catch {
    // ignore storage quota errors
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [lang, setLang] = useState<Language>('en');
  const [roles, setRoles] = useState<Role[]>([]);
  const [schemes, setSchemes] = useState<Scheme[]>([]);
  const [blocks, setBlocks] = useState<Block[]>([]);
  const [gramPanchayats, setGramPanchayats] = useState<GramPanchayat[]>([]);
  const [monitoringParameters, setMonitoringParameters] = useState<MonitoringEvaluationParameter[]>([]);
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [sessionError, setSessionError] = useState('');

  const clearSessionError = useCallback(() => setSessionError(''), []);

  const clearAuthState = useCallback(() => {
    setToken(null);
    writeCachedBootstrap(null);
    try {
      sessionStorage.clear();
    } catch {
      // ignore
    }
    setUser(null);
  }, []);

  const applyBootstrap = useCallback((data: BootstrapData) => {
    const rawGps =
      data.gram_panchayats && data.gram_panchayats.length > 0
        ? data.gram_panchayats.map((g) => ({ ...g, block_id: normalizeBlockId(g.block_id) }))
        : DANTEWADA_GRAM_PANCHAYATS;
    const presentBlockIds = new Set(rawGps.map((g) => g.block_id));
    const missingMasterGps = DANTEWADA_GRAM_PANCHAYATS.filter((g) => !presentBlockIds.has(g.block_id));
    const resolvedGps = missingMasterGps.length > 0 ? [...rawGps, ...missingMasterGps] : rawGps;
    setUser(data.user);
    setRoles(data.roles || []);
    setSchemes(data.schemes || []);
    setBlocks(data.blocks || []);
    setGramPanchayats(resolvedGps);
    setMonitoringParameters(data.monitoring_parameters || []);
    setSettings(data.settings || {});
    writeCachedBootstrap({ ...data, gram_panchayats: resolvedGps });
  }, []);

  const refreshBootstrap = useCallback(async () => {
    const token = getToken();
    if (!token) {
      writeCachedBootstrap(null);
      setUser(null);
      setLoading(false);
      return;
    }
    const cached = readCachedBootstrap();
    if (cached?.user) {
      applyBootstrap(cached);
      setLoading(false);
    }
    try {
      const data = await rpc<BootstrapData>('getBootstrap');
      applyBootstrap(data);
    } catch {
      clearAuthState();
    } finally {
      setLoading(false);
    }
  }, [applyBootstrap, clearAuthState]);

  useEffect(() => {
    refreshBootstrap();
  }, [refreshBootstrap]);

  useEffect(() => {
    const handleSessionExpired = (event: Event) => {
      const detail = (event as CustomEvent<string>).detail;
      clearAuthState();
      setSessionError(detail || 'Session expired or invalid. Please log in again.');
      setLoading(false);
    };
    window.addEventListener(SESSION_EXPIRED_EVENT, handleSessionExpired);
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, handleSessionExpired);
  }, [clearAuthState]);

  const login = async (userId: string, password: string) => {
    setSessionError('');
    const data = await rpc<{ token: string; user: User; bootstrap?: BootstrapData }>('login', { user_id: userId, password });
    if (!data?.token) {
      throw new Error('Invalid response from Apps Script backend (missing session token).');
    }
    setToken(data.token);
    if (data.bootstrap) {
      applyBootstrap(data.bootstrap);
      setLoading(false);
    } else {
      setUser(data.user);
      await refreshBootstrap();
    }
  };

  const logout = async () => {
    try {
      await rpc('logout');
    } catch {
      // ignore
    }
    setSessionError('');
    clearAuthState();
  };

  const t = useCallback(
    (key: string) => TRANSLATIONS[lang][key] || TRANSLATIONS.en[key] || key,
    [lang]
  );

  const hasRole = useCallback(
    (...allowed: RoleId[]) => (user ? allowed.includes(user.role_id) : false),
    [user]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        lang,
        setLang,
        t,
        roles,
        schemes,
        blocks,
        gramPanchayats,
        monitoringParameters,
        settings,
        sessionError,
        clearSessionError,
        login,
        logout,
        refreshBootstrap,
        hasRole,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
