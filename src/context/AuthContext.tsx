import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { getToken, rpc, SESSION_EXPIRED_EVENT, setToken } from '../services/api';
import { TRANSLATIONS, type Language } from '../i18n/translations';
import { DANTEWADA_BLOCKS, DANTEWADA_GRAM_PANCHAYATS, DANTEWADA_SCHEMES } from '../data/dantewadaMasterData';
import type { Block, GramPanchayat, Role, RoleId, Scheme, User } from '../types/portal';

interface BootstrapData {
  user: User;
  roles: Role[];
  schemes: Scheme[];
  blocks: Block[];
  gram_panchayats: GramPanchayat[];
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
    setUser(data.user);
    setRoles(data.roles || []);
    const backendSchemes = data.schemes || [];
    setSchemes(
      DANTEWADA_SCHEMES.map((ds) => {
        const match = backendSchemes.find((bs) => bs.id === ds.id);
        return match && !match.name.includes('To Be Added')
          ? { ...ds, ...match, fields: match.fields?.length ? match.fields : ds.fields }
          : ds;
      })
    );
    setBlocks(DANTEWADA_BLOCKS);
    const existingIds = new Set(DANTEWADA_GRAM_PANCHAYATS.map((g) => g.id));
    const extraGps = (data.gram_panchayats || []).filter(
      (g) => !existingIds.has(g.id) && !g.id.startsWith('GP-DTW-0') && !g.id.startsWith('GP-GDM-0') && !g.id.startsWith('GP-KTK-0') && !g.id.startsWith('GP-KKD-0')
    );
    setGramPanchayats([...DANTEWADA_GRAM_PANCHAYATS, ...extraGps]);
    setSettings(data.settings || {});
    writeCachedBootstrap(data);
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
      applyBootstrap({
        user: data.user,
        roles: [
          { id: 'district_admin', label_en: 'District Administrator', label_hi: 'जिला प्रशासक' },
          { id: 'block_user', label_en: 'Block-level User', label_hi: 'विकासखंड स्तरीय उपयोगकर्ता' },
          { id: 'gp_user', label_en: 'Gram Panchayat-level User', label_hi: 'ग्राम पंचायत स्तरीय उपयोगकर्ता' },
        ],
        schemes: DANTEWADA_SCHEMES,
        blocks: DANTEWADA_BLOCKS,
        gram_panchayats: DANTEWADA_GRAM_PANCHAYATS,
        settings: {},
      });
      setLoading(false);
      void refreshBootstrap();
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
