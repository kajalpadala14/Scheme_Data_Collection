import { lazy, Suspense, useState } from 'react';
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
      <div className="min-h-screen flex items-center justify-center bg-slate-100 text-slate-600 font-medium">
        Loading Zila Panchayat Dantewada Portal...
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
            initialSchemeId={route.schemeId}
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
          <div className="p-8 bg-white rounded-xl border border-slate-200 text-center text-slate-600">
            Loading module...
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
