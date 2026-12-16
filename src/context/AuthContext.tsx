import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { getToken, rpc, setToken } from '../services/api';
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
  login: (userId: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshBootstrap: () => Promise<void>;
  hasRole: (...allowed: RoleId[]) => boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [lang, setLang] = useState<Language>('en');
  const [roles, setRoles] = useState<Role[]>([]);
  const [schemes, setSchemes] = useState<Scheme[]>([]);
  const [blocks, setBlocks] = useState<Block[]>([]);
  const [gramPanchayats, setGramPanchayats] = useState<GramPanchayat[]>([]);
  const [settings, setSettings] = useState<Record<string, string>>({});

  const refreshBootstrap = useCallback(async () => {
    const token = getToken();
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const data = await rpc<BootstrapData>('getBootstrap');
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
    } catch {
      setToken(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshBootstrap();
  }, [refreshBootstrap]);

  const login = async (userId: string, password: string) => {
    const data = await rpc<{ token: string; user: User }>('login', { user_id: userId, password });
    if (!data?.token) {
      throw new Error('Invalid response from Apps Script backend (missing session token).');
    }
    setToken(data.token);
    await refreshBootstrap();
  };

  const logout = async () => {
    try {
      await rpc('logout');
    } catch {
      // ignore
    }
    setToken(null);
    setUser(null);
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
