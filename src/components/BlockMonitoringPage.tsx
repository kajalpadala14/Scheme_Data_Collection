import { useEffect, useMemo, useState } from 'react';
import { FileSpreadsheet, FileText, Landmark, Search } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { rpc } from '../services/api';
import { exportBlockMonitoringToExcel, exportBlockMonitoringToPdf } from '../utils/exportUtils';
import { normalizeScheme07Work } from '../utils/scheme07Utils';
import type { GramPanchayat, WorkItem } from '../types/portal';

function workMatchesGp(w: WorkItem, gp: GramPanchayat): boolean {
  if (w.gram_panchayat_id === gp.id) return true;
  const candidates = [
    w.gram_panchayat_id,
    String(w.responses?.gp_name || ''),
    String(w.responses?.gram_panchayat_name || ''),
  ]
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  if (candidates.length === 0) return false;
  const gpHi = gp.name_hi.trim().toLowerCase();
  const gpEn = gp.name_en.trim().toLowerCase();
  return candidates.some((c) => c === gpHi || c === gpEn);
}

export function BlockMonitoringPage() {
  const { user, schemes, blocks, gramPanchayats } = useAuth();
  const visibleBlocks =
    user?.role_id === 'block_user' && user.block_id
      ? blocks.filter((b) => b.id === user.block_id)
      : blocks;

  const [selectedBlockId, setSelectedBlockId] = useState(visibleBlocks[0]?.id || '');
  const [works, setWorks] = useState<WorkItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [gpSearch, setGpSearch] = useState('');
  const [exportingPdf, setExportingPdf] = useState(false);

  useEffect(() => {
    if (visibleBlocks.length > 0 && !visibleBlocks.some((b) => b.id === selectedBlockId)) {
      setSelectedBlockId(visibleBlocks[0].id);
    }
  }, [visibleBlocks, selectedBlockId]);

  useEffect(() => {
    if (!selectedBlockId) {
      setWorks([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    rpc<WorkItem[]>('listWorks', { block_id: selectedBlockId })
      .then((list) => setWorks(list.map((w) => normalizeScheme07Work(w, gramPanchayats))))
      .finally(() => setLoading(false));
  }, [selectedBlockId, gramPanchayats]);

  const blockGPs = useMemo(() => {
    const q = gpSearch.trim().toLowerCase();
    return gramPanchayats.filter(
      (g) =>
        g.block_id === selectedBlockId &&
        (!q || g.name_en.toLowerCase().includes(q) || g.name_hi.toLowerCase().includes(q))
    );
  }, [gramPanchayats, selectedBlockId, gpSearch]);

  const selectedBlock = blocks.find((b) => b.id === selectedBlockId);
  const ongoingCount = works.filter((w) => w.status === 'Ongoing').length;
  const completedCount = works.filter((w) => w.status === 'Completed').length;
  const pendingCount = works.filter((w) => w.status === 'Not Started' || w.status === 'On Hold').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Block-wise Monitoring</h2>
          <p className="text-sm text-slate-500">
            Select a development block to monitor Gram Panchayats, scheme-wise works, and completion percentages.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={loading || !selectedBlock || blockGPs.length === 0}
            onClick={() => {
              if (!selectedBlock) return;
              exportBlockMonitoringToExcel(
                selectedBlock,
                blockGPs,
                works,
                schemes,
                blocks,
                gramPanchayats,
                `Block_${selectedBlock.name_en}_Report.xlsx`
              );
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4" /> Export Block Excel
          </button>
          <button
            type="button"
            disabled={loading || exportingPdf || !selectedBlock || blockGPs.length === 0}
            onClick={async () => {
              if (!selectedBlock) return;
              setExportingPdf(true);
              try {
                await exportBlockMonitoringToPdf(
                  selectedBlock,
                  blockGPs,
                  works,
                  `Block_${selectedBlock.name_en}_Report.pdf`
                );
              } finally {
                setExportingPdf(false);
              }
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
          >
            <FileText className="w-4 h-4" /> {exportingPdf ? 'Exporting PDF...' : 'Export Block PDF'}
          </button>
        </div>
      </div>

      {/* Block Selector Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {visibleBlocks.map((b) => (
          <button
            key={b.id}
            type="button"
            onClick={() => setSelectedBlockId(b.id)}
            className={`p-4 rounded-xl border text-left transition-colors cursor-pointer ${
              selectedBlockId === b.id
                ? 'bg-blue-700 text-white border-blue-700 shadow-sm'
                : 'bg-white text-slate-800 border-slate-200 hover:bg-slate-50'
            }`}
          >
            <div className="flex items-center gap-2 font-bold">
              <Landmark className="w-4 h-4" />
              <span>{b.name_en}</span>
            </div>
            <div
              className={`text-xs mt-1 ${
                selectedBlockId === b.id ? 'text-blue-100' : 'text-slate-500'
              }`}
            >
              {b.name_hi} • {gramPanchayats.filter((g) => g.block_id === b.id).length} GPs
            </div>
          </button>
        ))}
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200">
          <div className="text-xs font-semibold text-slate-500 uppercase">Total Works</div>
          <div className="text-2xl font-bold text-slate-900 mt-1">{works.length}</div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-blue-200">
          <div className="text-xs font-semibold text-blue-700 uppercase">Ongoing</div>
          <div className="text-2xl font-bold text-blue-900 mt-1">{ongoingCount}</div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-emerald-200">
          <div className="text-xs font-semibold text-emerald-700 uppercase">Completed</div>
          <div className="text-2xl font-bold text-emerald-900 mt-1">{completedCount}</div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-amber-200">
          <div className="text-xs font-semibold text-amber-700 uppercase">Pending / On Hold</div>
          <div className="text-2xl font-bold text-amber-900 mt-1">{pendingCount}</div>
        </div>
      </div>

      {/* GP Breakdown Table */}
      <div className="bg-white p-5 rounded-xl border border-slate-200">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
          <h3 className="text-base font-bold text-slate-800">
            Gram Panchayats under {selectedBlock?.name_en} ({blockGPs.length})
          </h3>
          <div className="relative w-56">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={gpSearch}
              onChange={(e) => setGpSearch(e.target.value)}
              placeholder="Search Gram Panchayat..."
              className="portal-input !pl-9 !py-1.5 text-xs"
            />
          </div>
        </div>
        {loading ? (
          <p className="text-sm text-slate-500">Loading block data...</p>
        ) : (
          <div tabIndex={0} role="region" aria-label="Block Gram Panchayats" className="table-wrapper">
            <table className="portal-table stack-mobile">
              <thead>
                <tr>
                  <th>Gram Panchayat</th>
                  <th>Total Works</th>
                  <th>Ongoing</th>
                  <th>Completed</th>
                  <th>Photos</th>
                </tr>
              </thead>
              <tbody>
                {blockGPs.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="text-center text-sm text-slate-500 py-6">
                      No Gram Panchayats found for {selectedBlock?.name_en || 'this block'}.
                    </td>
                  </tr>
                ) : (
                  blockGPs.map((gp) => {
                    const gw = works.filter((w) => workMatchesGp(w, gp));
                  const gpLabel = gp.name_en === gp.name_hi ? gp.name_hi : `${gp.name_en} (${gp.name_hi})`;
                  const gpPhotos = gw.flatMap((w) =>
                    (w.attachments || [])
                      .filter((a) => a.file_type?.startsWith('image/'))
                      .map((a) => ({ ...a, workTitle: w.work_title }))
                  );
                  return (
                    <tr key={gp.id}>
                      <th>{gpLabel}</th>
                      <td data-label="Total Works">{gw.length}</td>
                      <td data-label="Ongoing">{gw.filter((w) => w.status === 'Ongoing').length}</td>
                      <td data-label="Completed">{gw.filter((w) => w.status === 'Completed').length}</td>
                      <td data-label="Photos">
                        {gpPhotos.length === 0 ? (
                          <span className="text-xs text-slate-400">No photos</span>
                        ) : (
                          <div className="flex items-center gap-1.5">
                            {gpPhotos.slice(0, 3).map((p) => (
                              <a
                                key={p.id}
                                href={p.url}
                                target="_blank"
                                rel="noreferrer"
                                title={`${p.workTitle} – ${p.file_name} (${(p.uploaded_at || '').slice(0, 10)})`}
                              >
                                <img
                                  src={p.url}
                                  alt={p.file_name}
                                  className="w-10 h-10 object-cover rounded border border-slate-200 hover:border-blue-500"
                                />
                              </a>
                            ))}
                            {gpPhotos.length > 3 && (
                              <span className="text-xs font-semibold text-slate-600">
                                +{gpPhotos.length - 3}
                              </span>
                            )}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
