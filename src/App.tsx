import { lazy, Suspense, useState } from 'react';
import { Building2, ShieldCheck } from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { isEnvConfigured } from './services/api';
import { LoginPage } from './components/LoginPage';
import { PortalLayout, type NavRoute } from './components/PortalLayout';
import { DashboardPage } from './components/DashboardPage';

const SchemeManagementPage = lazy(() =>
  import('./components/SchemeManagementPage').then((m) => ({ default: m.SchemeManagementPage }))
);
const DataEntryPage = lazy(() =>
  import('./components/DataEntryPage').then((m) => ({ default: m.DataEntryPage }))
);
const BlockMonitoringPage = lazy(() =>
  import('./components/BlockMonitoringPage').then((m) => ({ default: m.BlockMonitoringPage }))
);
const GpMonitoringPage = lazy(() =>
  import('./components/GpMonitoringPage').then((m) => ({ default: m.GpMonitoringPage }))
);
const WorkProgressPage = lazy(() =>
  import('./components/WorkProgressPage').then((m) => ({ default: m.WorkProgressPage }))
);
const ReportsPage = lazy(() =>
  import('./components/ReportsPage').then((m) => ({ default: m.ReportsPage }))
);
const UsersPage = lazy(() =>
  import('./components/UsersPage').then((m) => ({ default: m.UsersPage }))
);
const SettingsPage = lazy(() =>
  import('./components/SettingsPage').then((m) => ({ default: m.SettingsPage }))
);

function PortalShell() {
  const { user, loading } = useAuth();
  const [route, setRoute] = useState<NavRoute>({ page: 'dashboard' });

  if (!isEnvConfigured()) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-100 p-4">
        <div className="max-w-lg w-full bg-white rounded-2xl border border-red-200 shadow-lg p-6 space-y-4">
          <div className="inline-flex px-3 py-1 rounded-full bg-red-50 text-red-700 text-xs font-bold uppercase tracking-wider">
            .env Configuration Required
          </div>
          <h1 className="text-xl font-bold text-slate-900">
            Google Apps Script Backend Not Connected
          </h1>
          <p className="text-sm text-slate-600">
            This portal only runs when <code className="bg-slate-100 px-1.5 py-0.5 rounded font-mono text-xs">VITE_APPS_SCRIPT_URL</code> is configured in your <code className="bg-slate-100 px-1.5 py-0.5 rounded font-mono text-xs">.env</code> file.
          </p>
          <div className="bg-slate-900 text-slate-100 rounded-lg p-3.5 text-xs font-mono overflow-x-auto">
            VITE_APPS_SCRIPT_URL=https://script.google.com/macros/s/YOUR_DEPLOYMENT_ID/exec
          </div>
          <p className="text-xs text-slate-500">
            Create a <code>.env</code> file in the project root with your deployed <code>Code.gs</code> Web App URL and restart the dev server.
          </p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen portal-ambient-bg flex flex-col items-center justify-center p-4 sm:p-6">
        <div
          role="status"
          aria-live="polite"
          className="w-full max-w-md bg-white rounded-2xl shadow-xl shadow-slate-900/10 border border-slate-200/90 overflow-hidden"
        >
          <div className="bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 px-6 py-5 border-b-4 border-amber-500 text-white">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center shrink-0">
                <Building2 className="w-6 h-6 text-amber-400" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-widest text-amber-300">
                  Government of Chhattisgarh
                </p>
                <h1 className="text-lg font-bold leading-snug truncate">
                  Zila Panchayat Dantewada
                </h1>
                <p className="text-xs text-slate-300 truncate">
                  Data Collection &amp; Monitoring Portal
                </p>
              </div>
            </div>
          </div>

          <div className="px-6 py-8 flex flex-col items-center text-center space-y-5">
            <div className="p-3 rounded-full bg-blue-50/80 border border-blue-100">
              <progress
                aria-label="Loading Zila Panchayat Dantewada Portal"
                className="loading-spinner"
              />
            </div>

            <div className="space-y-1.5">
              <p className="text-base font-semibold text-slate-900">
                Loading Zila Panchayat Dantewada Portal...
              </p>
              <p className="text-xs text-slate-500">
                Initializing secure session &amp; syncing district data
              </p>
            </div>
          </div>

          <div className="px-6 py-3 bg-slate-50 border-t border-slate-100 flex items-center justify-center gap-2 text-xs text-slate-500 font-medium">
            <ShieldCheck className="w-4 h-4 text-emerald-600" aria-hidden="true" />
            <span>Role-Based Secure Portal</span>
          </div>
        </div>
      </div>
    );
  }

  if (!user) {
    return <LoginPage />;
  }

  const renderPage = () => {
    switch (route.page) {
      case 'dashboard':
        return <DashboardPage schemeId={route.schemeId} onNavigate={setRoute} />;
      case 'schemes':
        return <SchemeManagementPage onNavigate={setRoute} />;
      case 'data-entry':
        return (
          <DataEntryPage
            initialSchemeId={route.schemeId}
            onSaved={() => setRoute({ page: 'work-progress', schemeId: route.schemeId })}
          />
        );
      case 'block-monitoring':
        return <BlockMonitoringPage />;
      case 'gp-monitoring':
        return <GpMonitoringPage />;
      case 'work-progress':
        return (
          <WorkProgressPage
            key={`${route.schemeId || ''}-${route.gpId || ''}-${route.statusFilter || ''}`}
            initialSchemeId={route.schemeId}
            initialGpId={route.gpId}
            initialStatus={route.statusFilter}
          />
        );
      case 'reports':
        return <ReportsPage />;
      case 'users':
        return <UsersPage />;
      case 'settings':
        return <SettingsPage />;
      default:
        return <DashboardPage onNavigate={setRoute} />;
    }
  };

  return (
    <PortalLayout route={route} onNavigate={setRoute}>
      <Suspense
        fallback={
          <div
            role="status"
            aria-live="polite"
            className="p-10 bg-white rounded-2xl border border-slate-200 shadow-sm flex flex-col items-center justify-center gap-3 text-slate-600"
          >
            <progress aria-label="Loading module" className="loading-spinner" />
            <span className="text-sm font-medium">Loading module...</span>
          </div>
        }
      >
        {renderPage()}
      </Suspense>
    </PortalLayout>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <PortalShell />
    </AuthProvider>
  );
}
