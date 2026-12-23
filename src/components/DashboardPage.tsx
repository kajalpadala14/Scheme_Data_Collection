import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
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
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { MONITORING_EVALUATION_PARAMETERS } from '../data/dantewadaMasterData';
import { rpc } from '../services/api';
import type { ExtendedGramPanchayat } from '../data/dantewadaMasterData';
import type { DistrictDashboardStats, WorkItem } from '../types/portal';
import type { NavRoute } from './PortalLayout';

const WorkProgressPage = lazy(() =>
  import('./WorkProgressPage').then((m) => ({ default: m.WorkProgressPage }))
);

const STATUS_COLORS = ['#64748b', '#1d4ed8', '#15803d', '#b45309'];

interface DashboardPageProps {
  schemeId?: string;
  onNavigate: (r: NavRoute) => void;
}

export function DashboardPage({ schemeId, onNavigate }: DashboardPageProps) {
  const { schemes, blocks, gramPanchayats, lang } = useAuth();
  const [stats, setStats] = useState<DistrictDashboardStats | null>(null);
  const [schemeWorks, setSchemeWorks] = useState<WorkItem[]>([]);
  const [allWorks, setAllWorks] = useState<WorkItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [gpSearch, setGpSearch] = useState('');
  const [villageQuery, setVillageQuery] = useState('');

  useEffect(() => {
    let active = true;
    const cacheKey = `zp_dantewada_stats_v2_${schemeId || 'all'}`;
    let hasCached = false;
    try {
      const raw = sessionStorage.getItem(cacheKey);
      if (raw) {
        const parsed = JSON.parse(raw) as { stats: DistrictDashboardStats; works: WorkItem[]; allWorks?: WorkItem[] };
        if (parsed?.stats) {
          setStats(parsed.stats);
          setSchemeWorks(parsed.works || []);
          setAllWorks(parsed.allWorks || parsed.works || []);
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
      rpc<WorkItem[]>('listWorks', schemeId ? { scheme_id: schemeId } : {}),
    ])
      .then(([s, wList]) => {
        if (active) {
          let enrichedStats = s;
          if (wList.length > 0) {
            const notStartedWorks = wList.filter((w) => w.status === 'Not Started').length;
            const ongoingWorks = wList.filter((w) => w.status === 'Ongoing').length;
            const completedWorks = wList.filter((w) => w.status === 'Completed').length;
            const onHoldWorks = wList.filter((w) => w.status === 'On Hold').length;
            const totalWorks = wList.length;
            const overallProgress = Math.round(
              wList.reduce((sum, w) => sum + Number(w.progress_percent || 0), 0) / totalWorks
            );

            const byScheme = schemes.map((sch) => {
              const sw = wList.filter((w) => w.scheme_id === sch.id);
              const total = sw.length;
              const ongoing = sw.filter((w) => w.status === 'Ongoing').length;
              const completed = sw.filter((w) => w.status === 'Completed').length;
              const avgProgress = total
                ? Math.round(sw.reduce((sum, w) => sum + Number(w.progress_percent || 0), 0) / total)
                : 0;
              return { scheme_id: sch.id, name: sch.name, total, ongoing, completed, avgProgress };
            });

            const byBlock = blocks.map((blk) => {
              const bw = wList.filter((w) => w.block_id === blk.id);
              const total = bw.length;
              const ongoing = bw.filter((w) => w.status === 'Ongoing').length;
              const completed = bw.filter((w) => w.status === 'Completed').length;
              const avgProgress = total
                ? Math.round(bw.reduce((sum, w) => sum + Number(w.progress_percent || 0), 0) / total)
                : 0;
              return { block_id: blk.id, name_en: blk.name_en, total, ongoing, completed, avgProgress };
            });

            const gpStatsMap = new Map<string, { total: number; completed: number; sum: number; block_id: string }>();
            for (const w of wList) {
              if (!w.gram_panchayat_id) continue;
              const cur = gpStatsMap.get(w.gram_panchayat_id) || {
                total: 0,
                completed: 0,
                sum: 0,
                block_id: w.block_id,
              };
              cur.total += 1;
              if (w.status === 'Completed') cur.completed += 1;
              cur.sum += Number(w.progress_percent || 0);
              gpStatsMap.set(w.gram_panchayat_id, cur);
            }
            const byGP = Array.from(gpStatsMap.entries()).map(([gid, st]) => ({
              gram_panchayat_id: gid,
              name_en: gid,
              block_id: st.block_id,
              total: st.total,
              completed: st.completed,
              avgProgress: st.total ? Math.round(st.sum / st.total) : 0,
            }));

            enrichedStats = {
              ...s,
              totalWorks,
              notStartedWorks,
              ongoingWorks,
              completedWorks,
              onHoldWorks,
              overallProgress,
              byScheme,
              byBlock,
              byGP,
            };
          }
          const visibleWorks = schemeId ? wList : [];
          setStats(enrichedStats);
          setSchemeWorks(visibleWorks);
          setAllWorks(wList);
          try {
            sessionStorage.setItem(
              cacheKey,
              JSON.stringify({ stats: enrichedStats, works: visibleWorks, allWorks: wList })
            );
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

  const gpLookup = useMemo(
    () => new Map(gramPanchayats.map((g) => [g.id, g as ExtendedGramPanchayat])),
    [gramPanchayats]
  );
  const schemeLookup = useMemo(() => new Map(schemes.map((s) => [s.id, s])), [schemes]);
  const blockLookup = useMemo(() => new Map(blocks.map((b) => [b.id, b])), [blocks]);

  const villageSearchResults = useMemo(() => {
    const q = villageQuery.trim().toLowerCase();
    if (!q) return [];
    return allWorks.filter((w) => {
      const gp = gpLookup.get(w.gram_panchayat_id);
      const gpHit =
        gp &&
        (gp.name_hi.toLowerCase().includes(q) ||
          gp.name_en.toLowerCase().includes(q) ||
          (gp.villages || []).some((v) => v.name_hi.toLowerCase().includes(q)));
      const respVillage = String(w.responses?.village_name || '').toLowerCase();
      const respSite = String(w.responses?.work_site || '').toLowerCase();
      const title = (w.work_title || '').toLowerCase();
      return Boolean(gpHit) || respVillage.includes(q) || respSite.includes(q) || title.includes(q);
    });
  }, [villageQuery, allWorks, gpLookup]);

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
    const fallbackWorks = !match ? allWorks.filter((w) => w.scheme_id === sch.id) : [];
    return {
      scheme_id: sch.id,
      code: sch.code,
      name: sch.name,
      color: sch.color,
      completed: match ? match.completed : fallbackWorks.filter((w) => w.status === 'Completed').length,
      total: match ? match.total : fallbackWorks.length,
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

      {/* Quick Village / GP Work Search (Field Visit Mode) */}
      <div className="bg-white p-3.5 sm:p-4 rounded-xl border-2 border-blue-200 shadow-xs space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-blue-700 shrink-0" />
            <h3 className="text-sm font-bold text-slate-900">
              {lang === 'hi'
                ? 'गाँव / ग्राम पंचायत के कार्य खोजें'
                : 'Quick Village / Gram Panchayat Work Search'}
            </h3>
          </div>
          {villageQuery.trim() && (
            <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-800 shrink-0">
              {villageSearchResults.length} {villageSearchResults.length === 1 ? 'Work' : 'Works'}
            </span>
          )}
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={villageQuery}
            onChange={(e) => setVillageQuery(e.target.value)}
            placeholder={
              lang === 'hi'
                ? 'गाँव या ग्राम पंचायत का नाम लिखें (जैसे: हिरोली, पालनार, धुरली)...'
                : 'Type village or Gram Panchayat name (e.g. हिरोली, पालनार, धुरली)...'
            }
            className="portal-input !pl-9 !pr-9 text-sm"
          />
          {villageQuery && (
            <button
              type="button"
              onClick={() => setVillageQuery('')}
              aria-label="Clear village search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {villageQuery.trim() && (
          <div className="space-y-2.5">
            <div className="flex flex-wrap gap-2 text-xs">
              <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-800 font-semibold">
                कुल कार्य: {villageSearchResults.length}
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-800 font-semibold">
                प्रगतिरत (Ongoing): {villageSearchResults.filter((w) => w.status === 'Ongoing').length}
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800 font-semibold">
                पूर्ण (Completed): {villageSearchResults.filter((w) => w.status === 'Completed').length}
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-800 font-semibold">
                अप्रारंभ/रुके: {villageSearchResults.filter((w) => w.status === 'Not Started' || w.status === 'On Hold').length}
              </span>
            </div>

            {villageSearchResults.length === 0 ? (
              <p className="text-xs text-slate-500 py-2">
                "{villageQuery}" के लिए कोई कार्य नहीं मिला।
              </p>
            ) : (
              <div className="max-h-80 overflow-y-auto space-y-2 pr-1">
                {villageSearchResults.map((w) => {
                  const sch = schemeLookup.get(w.scheme_id);
                  const blk = blockLookup.get(w.block_id);
                  const gp = gpLookup.get(w.gram_panchayat_id);
                  const statusCls =
                    w.status === 'Completed'
                      ? 'bg-emerald-100 text-emerald-800'
                      : w.status === 'Ongoing'
                      ? 'bg-blue-100 text-blue-800'
                      : w.status === 'On Hold'
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-slate-100 text-slate-700';
                  return (
                    <div
                      key={w.id}
                      className="p-3 rounded-lg border border-slate-200 bg-slate-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-700">
                            {sch?.name || w.scheme_id}
                          </span>
                          <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${statusCls}`}>
                            {w.status} ({w.progress_percent}%)
                          </span>
                        </div>
                        <p className="text-sm font-bold text-slate-900 break-words">
                          {w.work_title}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {blk?.name_en || w.block_id} • {gp?.name_hi || w.gram_panchayat_id}
                          {w.responses?.admin_sanction_no
                            ? ` • स्वीकृति क्र.: ${String(w.responses.admin_sanction_no)}`
                            : ''}
                          {(w.responses?.admin_sanction_date || w.responses?.admin_sanction_no_date)
                            ? ` • स्वीकृति दि.: ${String(w.responses?.admin_sanction_date || w.responses?.admin_sanction_no_date)}`
                            : ''}
                        </p>
                        {MONITORING_EVALUATION_PARAMETERS.some((p) => String(w.responses?.[p.key] ?? '').trim()) && (
                          <div className="flex flex-wrap gap-1.5 pt-0.5">
                            {MONITORING_EVALUATION_PARAMETERS.map((p) => {
                              const val = String(w.responses?.[p.key] ?? '').trim();
                              if (!val) return null;
                              return (
                                <span
                                  key={p.key}
                                  className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-700"
                                >
                                  <span className="font-semibold">{p.label_hi}:</span> {val}
                                </span>
                              );
                            })}
                          </div>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          onNavigate({
                            page: 'work-progress',
                            schemeId: w.scheme_id,
                            gpId: w.gram_panchayat_id,
                          })
                        }
                        className="shrink-0 self-start sm:self-center px-3 py-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold cursor-pointer"
                      >
                        View / Edit →
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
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
            <Suspense
              fallback={
                <div className="p-6 text-center text-sm text-slate-500">
                  Loading works...
                </div>
              }
            >
              <WorkProgressPage key={schemeId} initialSchemeId={schemeId} embedded />
            </Suspense>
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
              <button
                key={gp.gram_panchayat_id}
                type="button"
                onClick={() =>
                  onNavigate({
                    page: 'work-progress',
                    schemeId,
                    gpId: gp.gram_panchayat_id,
                  })
                }
                className="w-full py-2.5 px-2 rounded-lg flex items-center justify-between gap-3 text-sm text-left hover:bg-blue-50/70 transition-colors cursor-pointer"
              >
                <span className="font-semibold text-slate-800 truncate">{gp.name}</span>
                <span className="text-xs font-semibold text-blue-700 shrink-0">
                  {gp.total} works →
                </span>
              </button>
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
              {stats!.recentUpdates.slice(0, 5).map((u) => (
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
