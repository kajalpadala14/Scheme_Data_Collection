import { ClipboardEdit, FolderKanban, LayoutDashboard } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { NavRoute } from './PortalLayout';

interface SchemeManagementPageProps {
  onNavigate: (r: NavRoute) => void;
}

export function SchemeManagementPage({ onNavigate }: SchemeManagementPageProps) {
  const { schemes } = useAuth();

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900">Scheme Management</h2>
        <p className="text-sm text-slate-500">
          Open scheme dashboards or jump directly to data entry for any scheme.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {schemes.map((sch) => (
          <div
            key={sch.id}
            className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden flex flex-col justify-between"
          >
            <div>
              <div className="h-2" style={{ backgroundColor: sch.color }} />
              <div className="p-5">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-xs font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">
                    {sch.code}
                  </span>
                </div>
                <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <FolderKanban className="w-5 h-5 shrink-0" style={{ color: sch.color }} />
                  <span>{sch.name}</span>
                </h3>
                <p className="text-sm text-slate-600 mt-2">{sch.description}</p>
              </div>
            </div>

            <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onNavigate({ page: 'dashboard', schemeId: sch.id })}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                <LayoutDashboard className="w-3.5 h-3.5" />
                Dashboard
              </button>
              <button
                type="button"
                onClick={() => onNavigate({ page: 'data-entry', schemeId: sch.id })}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-xs font-semibold text-white cursor-pointer"
              >
                <ClipboardEdit className="w-3.5 h-3.5" />
                Data Entry
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
