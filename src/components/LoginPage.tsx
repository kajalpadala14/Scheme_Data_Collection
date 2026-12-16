import React, { useState } from 'react';
import { Building2, Eye, EyeOff, Globe, Lock, ShieldCheck, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const QUICK_ACCOUNTS = [
  { label: 'District Admin', userId: 'admin', pass: 'Admin@123' },
  { label: 'Dantewada Block', userId: 'block_dantewada', pass: 'Dantewada@123' },
  { label: 'Geedam Block', userId: 'block_geedam', pass: 'Geedam@123' },
  { label: 'Katekalyan Block', userId: 'block_katekalyan', pass: 'Katekalyan@123' },
  { label: 'Kuakonda Block', userId: 'block_kuakonda', pass: 'Kuakonda@123' },
];

export function LoginPage() {
  const { login, lang, setLang, t } = useAuth();
  const [userId, setUserId] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login(userId, password);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-100">
      <header className="bg-slate-900 text-white border-b-4 border-amber-500 px-4 py-3">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-amber-500/20 border border-amber-400/40 flex items-center justify-center">
              <Building2 className="w-6 h-6 text-amber-400" aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs text-slate-300 tracking-wide uppercase">{t('govHeader')}</p>
              <h1 className="text-base sm:text-lg font-bold leading-tight">
                {t('portalTitle')} – {t('portalSubtitle')}
              </h1>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setLang(lang === 'en' ? 'hi' : 'en')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-xs font-medium border border-slate-700 cursor-pointer"
          >
            <Globe className="w-4 h-4" aria-hidden="true" />
            {lang === 'en' ? 'हिन्दी' : 'English'}
          </button>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center p-4 sm:p-8">
        <div className="w-full max-w-md bg-white rounded-2xl shadow-lg border border-slate-200 overflow-hidden">
          <div className="bg-gradient-to-r from-blue-900 to-slate-900 px-6 py-5 text-white">
            <div className="flex items-center gap-2 text-amber-300 text-xs font-semibold uppercase tracking-wider mb-1">
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              Role-Based Secure Access
            </div>
            <h2 className="text-xl font-bold">{t('loginTitle')}</h2>
            <p className="text-sm text-slate-300 mt-0.5">{t('loginSubtitle')}</p>
          </div>

          <form onSubmit={handleSubmit} method="POST" className="p-6 space-y-5">
            {error && (
              <div role="alert" className="p-3 rounded-lg bg-red-50 border border-red-300 text-red-800 text-sm font-medium">
                {error}
              </div>
            )}

            <div>
              <label htmlFor="login-userid" className="block text-sm font-semibold text-slate-700 mb-1.5">
                {t('userId')} <span aria-hidden="true" className="text-red-600">*</span>
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                <input
                  id="login-userid"
                  name="user_id"
                  type="text"
                  required
                  autoComplete="username"
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  value={userId}
                  onChange={(e) => setUserId(e.target.value)}
                  placeholder="admin / block_dantewada"
                  className="portal-input !pl-10"
                />
              </div>
            </div>

            <div>
              <label htmlFor="login-password" className="block text-sm font-semibold text-slate-700 mb-1.5">
                {t('password')} <span aria-hidden="true" className="text-red-600">*</span>
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                <input
                  id="login-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="portal-input !pl-10 !pr-11"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-pressed={showPassword}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-slate-500 hover:text-slate-800 rounded cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[44px] py-2.5 px-4 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white font-semibold shadow-sm transition-colors cursor-pointer"
            >
              {submitting ? 'Signing in...' : t('signIn')}
            </button>

            <div className="pt-4 border-t border-slate-200">
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                Quick-Fill (1 Admin &amp; 4 Block IDs)
              </p>
              <div className="flex flex-wrap gap-1.5">
                {QUICK_ACCOUNTS.map((acc) => (
                  <button
                    key={acc.userId}
                    type="button"
                    onClick={() => {
                      setUserId(acc.userId);
                      setPassword(acc.pass);
                    }}
                    className="text-xs px-2.5 py-1 rounded-md bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-800 border border-slate-200 transition-colors cursor-pointer"
                  >
                    {acc.label}
                  </button>
                ))}
              </div>
            </div>

          </form>
        </div>
      </main>
    </div>
  );
}
