import { useEffect, useMemo, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import {
  CheckCircle2,
  ClipboardPlus,
  Clock,
  FolderKanban,
  Landmark,
  MapPin,
  PauseCircle,
  Search,
  TrendingUp,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { rpc } from '../services/api';
import type { DistrictDashboardStats, WorkItem } from '../types/portal';
import type { NavRoute } from './PortalLayout';

const STATUS_COLORS = ['#64748b', '#1d4ed8', '#15803d', '#b45309'];

interface DashboardPageProps {
  schemeId?: string;
  onNavigate: (r: NavRoute) => void;
}

export function DashboardPage({ schemeId, onNavigate }: DashboardPageProps) {
  const { schemes, blocks, gramPanchayats, lang } = useAuth();
  const [stats, setStats] = useState<DistrictDashboardStats | null>(null);
  const [schemeWorks, setSchemeWorks] = useState<WorkItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [gpSearch, setGpSearch] = useState('');

  useEffect(() => {
    let active = true;
    const cacheKey = `zp_dantewada_stats_${schemeId || 'all'}`;
    let hasCached = false;
    try {
      const raw = sessionStorage.getItem(cacheKey);
      if (raw) {
        const parsed = JSON.parse(raw) as { stats: DistrictDashboardStats; works: WorkItem[] };
        if (parsed?.stats) {
          setStats(parsed.stats);
          setSchemeWorks(parsed.works || []);
          setLoading(false);
          hasCached = true;
        }
      }
    } catch {
      // ignore cache errors
    }

    if (!hasCached) setLoading(true);
    setError('');
    Promise.all([
      rpc<DistrictDashboardStats>('getDashboardStats', { scheme_id: schemeId || null }),
      schemeId ? rpc<WorkItem[]>('listWorks', { scheme_id: schemeId }) : Promise.resolve([]),
    ])
      .then(([s, wList]) => {
        if (active) {
          setStats(s);
          setSchemeWorks(wList);
          try {
            sessionStorage.setItem(cacheKey, JSON.stringify({ stats: s, works: wList }));
          } catch {
            // ignore quota
          }
        }
      })
      .catch((err) => {
        if (active && !hasCached) setError(err instanceof Error ? err.message : 'Failed to load dashboard');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [schemeId]);

  const activeScheme = schemeId ? schemes.find((s) => s.id === schemeId) : null;

  const gpProgressList = useMemo(() => {
    const q = gpSearch.trim().toLowerCase();
    return gramPanchayats
      .map((gp) => {
        const match = stats?.byGP?.find((g) => g.gram_panchayat_id === gp.id);
        return {
          gram_panchayat_id: gp.id,
          name: gp.name_hi || gp.name_en,
          total: match?.total ?? 0,
          avgProgress: match?.avgProgress ?? 0,
        };
      })
      .filter((gp) => !q || gp.name.toLowerCase().includes(q));
  }, [gramPanchayats, stats, gpSearch]);

  if (loading) {
    return (
      <div className="p-8 bg-white rounded-xl border border-slate-200 text-center text-slate-600">
        {lang === 'hi' ? 'डैशबोर्ड लोड हो रहा है...' : 'Loading dashboard statistics...'}
      </div>
    );
  }

  if (error) {
    return (
      <div role="alert" className="p-4 rounded-xl bg-red-50 border border-red-300 text-red-800">
        {error}
      </div>
    );
  }

  const pendingWorks = (stats?.notStartedWorks ?? 0) + (stats?.onHoldWorks ?? 0);
  const statusPieData = stats
    ? [
        { name: 'Not Started', value: stats.notStartedWorks },
        { name: 'Ongoing', value: stats.ongoingWorks },
        { name: 'Completed', value: stats.completedWorks },
        { name: 'On Hold', value: stats.onHoldWorks },
      ].filter((d) => d.value > 0)
    : [];

  const schemeList = schemes.map((sch) => {
    const match = stats?.byScheme?.find((s) => s.scheme_id === sch.id);
    return {
      scheme_id: sch.id,
      code: sch.code,
      name: sch.name,
      color: sch.color,
      completed: match?.completed ?? 0,
      total: match?.total ?? 0,
    };
  });

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Clean Header Banner */}
      <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-3 sm:gap-4 bg-white p-3.5 sm:p-5 rounded-xl border border-slate-200 shadow-xs">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            {activeScheme ? `${activeScheme.code}: ${activeScheme.name}` : lang === 'hi' ? 'जिला डैशबोर्ड' : 'District Dashboard'}
          </h2>
          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 mt-1.5">
            <button
              type="button"
              onClick={() => onNavigate({ page: 'schemes' })}
              className="inline-flex items-center gap-1 hover:text-blue-700 font-medium cursor-pointer"
            >
              <FolderKanban className="w-3.5 h-3.5 text-blue-700" />
              {schemes.length} Schemes
            </button>
            <span>•</span>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'block-monitoring' })}
              className="inline-flex items-center gap-1 hover:text-teal-700 font-medium cursor-pointer"
            >
              <Landmark className="w-3.5 h-3.5 text-teal-700" />
              {blocks.length} Blocks
            </button>
            <span>•</span>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'gp-monitoring' })}
              className="inline-flex items-center gap-1 hover:text-purple-700 font-medium cursor-pointer"
            >
              <MapPin className="w-3.5 h-3.5 text-purple-700" />
              {gramPanchayats.length} Gram Panchayats
            </button>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 w-full sm:w-auto">
          <select
            aria-label="Filter dashboard by scheme"
            value={schemeId || ''}
            onChange={(e) => onNavigate({ page: 'dashboard', schemeId: e.target.value || undefined })}
            className="portal-select w-full sm:!w-auto sm:min-w-[200px] text-sm"
          >
            <option value="">All Schemes (सभी योजनाएं)</option>
            {schemes.map((s) => (
              <option key={s.id} value={s.id}>
                {s.code}: {s.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => onNavigate({ page: 'data-entry', schemeId })}
            className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer"
          >
            <ClipboardPlus className="w-4 h-4" />
            {lang === 'hi' ? 'नया कार्य दर्ज करें' : 'Register New Work'}
          </button>
        </div>
      </div>

      {/* 5 Clean KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 sm:gap-4">
        <button
          type="button"
          onClick={() => onNavigate({ page: 'schemes' })}
          className="text-left bg-white p-4 rounded-xl border border-indigo-200 shadow-xs hover:border-indigo-500 transition-all cursor-pointer"
        >
          <div className="flex items-center justify-between text-indigo-700 text-xs font-semibold uppercase">
            <span>Total Schemes</span>
            <FolderKanban className="w-4 h-4" />
          </div>
          <div className="text-2xl font-bold text-indigo-950 mt-1.5">{schemes.length}</div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate({ page: 'work-progress', schemeId })}
          className="text-left bg-white p-4 rounded-xl border border-slate-200 shadow-xs hover:border-slate-400 transition-all cursor-pointer"
        >
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase">
            <span>Total Works</span>
            <TrendingUp className="w-4 h-4 text-slate-700" />
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-1.5">{stats?.totalWorks ?? 0}</div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate({ page: 'work-progress', schemeId, statusFilter: 'Ongoing' })}
          className="text-left bg-white p-4 rounded-xl border border-blue-200 shadow-xs hover:border-blue-500 transition-all cursor-pointer"
        >
          <div className="flex items-center justify-between text-blue-700 text-xs font-semibold uppercase">
            <span>Ongoing</span>
            <Clock className="w-4 h-4" />
          </div>
          <div className="text-2xl font-bold text-blue-900 mt-1.5">{stats?.ongoingWorks ?? 0}</div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate({ page: 'work-progress', schemeId, statusFilter: 'Completed' })}
          className="text-left bg-white p-4 rounded-xl border border-emerald-200 shadow-xs hover:border-emerald-500 transition-all cursor-pointer"
        >
          <div className="flex items-center justify-between text-emerald-700 text-xs font-semibold uppercase">
            <span>Completed</span>
            <CheckCircle2 className="w-4 h-4" />
          </div>
          <div className="text-2xl font-bold text-emerald-900 mt-1.5">{stats?.completedWorks ?? 0}</div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate({ page: 'work-progress', schemeId, statusFilter: 'Not Started' })}
          className="col-span-2 sm:col-span-1 text-left bg-white p-4 rounded-xl border border-amber-200 shadow-xs hover:border-amber-500 transition-all cursor-pointer"
        >
          <div className="flex items-center justify-between text-amber-700 text-xs font-semibold uppercase">
            <span>Pending</span>
            <PauseCircle className="w-4 h-4" />
          </div>
          <div className="text-2xl font-bold text-amber-900 mt-1.5">{pendingWorks}</div>
        </button>
      </div>

      {/* Selected Scheme Works Data Table */}
      {schemeId && activeScheme && (
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                {activeScheme.code}: {activeScheme.name} — Registered Works ({schemeWorks.length})
              </h3>
              <p className="text-xs text-slate-500">
                Showing all works and progress data for the selected scheme.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'work-progress', schemeId })}
              className="text-xs font-semibold text-blue-700 hover:underline cursor-pointer"
            >
              Manage / Update Progress →
            </button>
          </div>

          {schemeWorks.length === 0 ? (
            <div className="p-6 rounded-lg bg-slate-50 border border-slate-200 text-center space-y-2">
              <p className="text-sm text-slate-600">
                No works registered under <strong>{activeScheme.name}</strong> yet.
              </p>
              <button
                type="button"
                onClick={() => onNavigate({ page: 'data-entry', schemeId })}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold cursor-pointer"
              >
                <ClipboardPlus className="w-4 h-4" />
                Register First Work in {activeScheme.code}
              </button>
            </div>
          ) : (
            <div tabIndex={0} role="region" aria-label="Selected Scheme Works" className="table-wrapper">
              <table className="portal-table stack-mobile">
                <thead>
                  <tr>
                    <th>Work ID</th>
                    <th>Block</th>
                    <th>Gram Panchayat</th>
                    <th>Work Title</th>
                    <th>Status</th>
                    <th>Photos</th>
                    <th>Updated</th>
                  </tr>
                </thead>
                <tbody>
                  {schemeWorks.map((w) => {
                    const bName = blocks.find((b) => b.id === w.block_id)?.name_en || w.block_id;
                    const gpName =
                      gramPanchayats.find((g) => g.id === w.gram_panchayat_id)?.name_hi ||
                      w.gram_panchayat_id;
                    const photos = (w.attachments || []).filter((a) =>
                      a.file_type.startsWith('image/')
                    );
                    return (
                      <tr key={w.id}>
                        <th>{w.id}</th>
                        <td data-label="Block">{bName}</td>
                        <td data-label="Gram Panchayat">{gpName}</td>
                        <td data-label="Work Title">{w.work_title}</td>
                        <td data-label="Status">{w.status}</td>
                        <td data-label="Photos">
                          {photos.length === 0 ? (
                            <span className="text-xs text-slate-400">No photos</span>
                          ) : (
                            <div className="flex items-center gap-1.5">
                              {photos.slice(0, 3).map((p) => (
                                <a
                                  key={p.id}
                                  href={p.url}
                                  target="_blank"
                                  rel="noreferrer"
                                  title={`${p.file_name} (${p.uploaded_at.slice(0, 10)})`}
                                >
                                  <img
                                    src={p.url}
                                    alt={p.file_name}
                                    className="w-10 h-10 object-cover rounded border border-slate-200 hover:border-blue-500"
                                  />
                                </a>
                              ))}
                              {photos.length > 3 && (
                                <span className="text-xs font-semibold text-slate-600">
                                  +{photos.length - 3}
                                </span>
                              )}
                            </div>
                          )}
                        </td>
                        <td data-label="Updated">{w.updated_at.slice(0, 10)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Main Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
          <h3 className="text-base font-bold text-slate-800 mb-4">Block-wise Progress</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats?.byBlock || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name_en" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Legend />
                <Bar dataKey="completed" name="Completed" fill="#15803d" radius={[4, 4, 0, 0]} />
                <Bar dataKey="ongoing" name="Ongoing" fill="#1d4ed8" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
          <h3 className="text-base font-bold text-slate-800 mb-4">Work Status Distribution</h3>
          {statusPieData.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-sm text-slate-400 text-center px-4">
              No works registered yet. Register a work under Data Entry to see status distribution.
            </div>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={statusPieData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={82} label>
                    {statusPieData.map((entry, idx) => (
                      <Cell key={entry.name} fill={STATUS_COLORS[idx % STATUS_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Scheme Progress (when All Schemes) & GP Progress */}
      <div className={`grid grid-cols-1 ${!schemeId ? 'lg:grid-cols-2' : ''} gap-5`}>
        {!schemeId && (
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
            <h3 className="text-base font-bold text-slate-800 mb-4">Scheme-wise Summary</h3>
            <div className="space-y-2.5">
              {schemeList.map((sch) => (
                <button
                  key={sch.scheme_id}
                  type="button"
                  onClick={() => onNavigate({ page: 'dashboard', schemeId: sch.scheme_id })}
                  className="w-full text-left p-3 rounded-lg hover:bg-slate-50 border border-slate-200 transition-colors cursor-pointer flex items-center justify-between gap-2"
                >
                  <span className="font-semibold text-sm text-slate-800 truncate">
                    {sch.code}: {sch.name}
                  </span>
                  <span className="text-xs font-semibold text-slate-600 shrink-0">
                    {sch.total} works ({sch.completed} completed)
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h3 className="text-base font-bold text-slate-800">Gram Panchayat-wise Works</h3>
            <div className="relative w-48">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={gpSearch}
                onChange={(e) => setGpSearch(e.target.value)}
                placeholder="Search GP..."
                className="portal-input !pl-8 !py-1.5 text-xs"
              />
            </div>
          </div>
          <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 pr-1">
            {gpProgressList.map((gp) => (
              <div key={gp.gram_panchayat_id} className="py-2.5 flex items-center justify-between gap-3 text-sm">
                <span className="font-semibold text-slate-800 truncate">{gp.name}</span>
                <span className="text-xs font-semibold text-slate-600 shrink-0">
                  {gp.total} works
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Data Updates & Latest Uploaded Photographs */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-base font-bold text-slate-800">Recent Data Updates</h3>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'work-progress', schemeId })}
              className="text-xs font-semibold text-blue-700 hover:underline cursor-pointer"
            >
              View All Works →
            </button>
          </div>
          {(stats?.recentUpdates || []).length === 0 ? (
            <p className="text-sm text-slate-400 py-6 text-center">No progress updates yet.</p>
          ) : (
            <ul className="space-y-2.5">
              {stats!.recentUpdates.map((u) => (
                <li key={u.id} className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs">
                  <div className="flex justify-between font-semibold text-slate-800">
                    <span>{u.work_id} • {u.status}</span>
                    <span className="text-slate-400">{u.created_at.slice(0, 10)}</span>
                  </div>
                  <p className="text-slate-600 mt-1">{u.remarks}</p>
                  <p className="text-slate-400 mt-0.5">Updated by {u.updated_by}</p>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
          <h3 className="text-base font-bold text-slate-800 mb-3">Latest Uploaded Photographs</h3>
          {(stats?.latestPhotos || []).length === 0 ? (
            <p className="text-sm text-slate-400 py-6 text-center">No work photographs uploaded yet.</p>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {stats!.latestPhotos.map((p) => (
                <a
                  key={p.id}
                  href={p.url}
                  target="_blank"
                  rel="noreferrer"
                  className="border border-slate-200 rounded-lg p-1.5 hover:border-blue-400 block"
                >
                  <img src={p.url} alt={p.file_name} className="w-full h-24 object-cover rounded" />
                  <div className="text-[11px] font-semibold text-slate-700 truncate mt-1">
                    {p.work_title}
                  </div>
                  <div className="text-[10px] text-slate-400 truncate">
                    {p.uploaded_at.slice(0, 10)} • {p.uploaded_by}
                  </div>
                </a>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
