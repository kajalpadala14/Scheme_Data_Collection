import React, { useState } from 'react';
import {
  Building2,
  FileSpreadsheet,
  FolderKanban,
  Globe,
  Landmark,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  Settings,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export type NavRoute =
  | { page: 'dashboard'; schemeId?: string }
  | { page: 'schemes' }
  | { page: 'data-entry'; schemeId?: string; editId?: string }
  | { page: 'block-monitoring'; blockId?: string }
  | { page: 'gp-monitoring'; gpId?: string }
  | { page: 'work-progress'; schemeId?: string; statusFilter?: string }
  | { page: 'reports' }
  | { page: 'users' }
  | { page: 'settings' };

interface PortalLayoutProps {
  route: NavRoute;
  onNavigate: (r: NavRoute) => void;
  children: React.ReactNode;
}

export function PortalLayout({ route, onNavigate, children }: PortalLayoutProps) {
  const { user, roles, lang, setLang, t, logout, hasRole } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  if (!user) return null;
  const userRole = roles.find((r) => r.id === user.role_id);

  const navBtn = (label: string, icon: React.ReactNode, target: NavRoute) => {
    const active = route.page === target.page;
    return (
      <button
        type="button"
        onClick={() => {
          onNavigate(target);
          setMobileOpen(false);
        }}
        aria-current={active ? 'page' : undefined}
        className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer text-left ${
          active
            ? 'bg-blue-700 text-white shadow-sm'
            : 'text-slate-200 hover:bg-slate-800 hover:text-white'
        }`}
      >
        {icon}
        <span className="truncate">{label}</span>
      </button>
    );
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-slate-900 text-slate-100">
      <div className="p-4 border-b border-slate-800 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-lg bg-amber-500/20 border border-amber-400/40 flex items-center justify-center shrink-0">
            <Building2 className="w-5 h-5 text-amber-400" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-bold truncate">{t('portalTitle')}</div>
            <div className="text-[11px] text-slate-400 truncate">जिला पंचायत दंतेवाड़ा</div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          aria-label="Close navigation"
          className="lg:hidden p-1.5 rounded text-slate-400 hover:text-white"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav aria-label="Main Navigation" className="flex-1 overflow-y-auto p-3 space-y-1">
        {navBtn(t('dashboard'), <LayoutDashboard className="w-4 h-4 shrink-0" />, { page: 'dashboard' })}
        {navBtn(t('schemeManagement'), <FolderKanban className="w-4 h-4 shrink-0" />, { page: 'schemes' })}
        {hasRole('district_admin', 'block_user') &&
          navBtn(t('blockMonitoring'), <Landmark className="w-4 h-4 shrink-0" />, { page: 'block-monitoring' })}
        {navBtn(t('gpMonitoring'), <MapPin className="w-4 h-4 shrink-0" />, { page: 'gp-monitoring' })}
        {navBtn(t('workProgress'), <TrendingUp className="w-4 h-4 shrink-0" />, { page: 'work-progress' })}
        {navBtn(t('reports'), <FileSpreadsheet className="w-4 h-4 shrink-0" />, { page: 'reports' })}
        {hasRole('district_admin') && (
          <>
            <div className="pt-3 mt-3 border-t border-slate-800 space-y-1">
              {navBtn(t('userManagement'), <Users className="w-4 h-4 shrink-0" />, { page: 'users' })}
              {navBtn(t('settings'), <Settings className="w-4 h-4 shrink-0" />, { page: 'settings' })}
            </div>
          </>
        )}
      </nav>

      <div className="p-3 border-t border-slate-800 bg-slate-950/50">
        <div className="px-2 py-1.5 mb-2">
          <div className="text-xs font-semibold text-white truncate">{user.name}</div>
          <div className="text-[11px] text-amber-300 truncate">
            {lang === 'hi' ? userRole?.label_hi : userRole?.label_en}
          </div>
        </div>
        <button
          type="button"
          onClick={logout}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-slate-800 hover:bg-red-700/90 text-slate-200 hover:text-white text-sm font-medium transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          {t('logout')}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50">
      <aside className="hidden lg:block w-68 shrink-0 border-r border-slate-200 no-print">
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div className="fixed inset-0 bg-slate-900/60" onClick={() => setMobileOpen(false)} aria-hidden="true" />
          <aside className="relative w-72 max-w-[85vw] h-full z-10">{sidebarContent}</aside>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-4 sm:px-6 py-3 no-print">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                aria-label="Open navigation menu"
                className="lg:hidden p-2 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-slate-500 uppercase tracking-wide truncate">
                  {t('govHeader')}
                </p>
                <h1 className="text-base sm:text-lg font-bold text-slate-900 truncate">
                  {t('portalTitle')} – {t('portalSubtitle')}
                </h1>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setLang(lang === 'en' ? 'hi' : 'en')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                <Globe className="w-4 h-4 text-blue-700" aria-hidden="true" />
                {lang === 'en' ? 'हिन्दी' : 'English'}
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
