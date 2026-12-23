import { useEffect, useMemo, useState } from 'react';
import { FileSpreadsheet, FileText } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { MONITORING_EVALUATION_PARAMETERS } from '../data/dantewadaMasterData';
import { rpc } from '../services/api';
import { exportWorksToExcel, exportWorksToPdf } from '../utils/exportUtils';
import { normalizeScheme07Work } from '../utils/scheme07Utils';
import type { WorkItem } from '../types/portal';

export function GpMonitoringPage() {
  const { user, schemes, blocks, gramPanchayats } = useAuth();
  const lockedBlock = user?.role_id !== 'district_admin' ? user?.block_id || '' : '';
  const lockedGp = user?.role_id === 'gp_user' ? user?.gram_panchayat_id || '' : '';

  const [blockId, setBlockId] = useState(lockedBlock || blocks[0]?.id || '');
  const blockGPs = useMemo(
    () => gramPanchayats.filter((g) => g.block_id === blockId),
    [gramPanchayats, blockId]
  );
  const [gpId, setGpId] = useState(lockedGp || blockGPs[0]?.id || '');
  const [works, setWorks] = useState<WorkItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [exportingPdf, setExportingPdf] = useState(false);

  useEffect(() => {
    if (!lockedGp && (!gpId || !blockGPs.some((g) => g.id === gpId))) {
      setGpId(blockGPs[0]?.id || '');
    }
  }, [blockGPs, gpId, lockedGp]);

  useEffect(() => {
    if (!gpId) {
      setWorks([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    rpc<WorkItem[]>('listWorks', blockId ? { block_id: blockId } : {})
      .then((list) =>
        list
          .map((w) => normalizeScheme07Work(w, gramPanchayats))
          .filter((w) => w.gram_panchayat_id === gpId)
      )
      .then(setWorks)
      .finally(() => setLoading(false));
  }, [gpId, blockId, gramPanchayats]);

  const selectedGp = gramPanchayats.find((g) => g.id === gpId);
  const schemeMap = new Map(schemes.map((s) => [s.id, s]));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Gram Panchayat-wise Monitoring</h2>
          <p className="text-sm text-slate-500">
            View all registered works, completion percentages, photographs, and progress history for a Gram Panchayat.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={works.length === 0}
            onClick={() =>
              exportWorksToExcel(
                works,
                schemes,
                blocks,
                gramPanchayats,
                `GP_${selectedGp?.name_en || 'Report'}.xlsx`
              )
            }
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-700 text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4" /> Export GP Excel
          </button>
          <button
            type="button"
            disabled={exportingPdf || works.length === 0}
            onClick={async () => {
              setExportingPdf(true);
              try {
                await exportWorksToPdf(
                  works,
                  schemes,
                  blocks,
                  gramPanchayats,
                  `Gram Panchayat Report – ${selectedGp?.name_en}`,
                  `GP_${selectedGp?.name_en || 'Report'}.pdf`
                );
              } catch (err) {
                console.error('GP PDF export failed:', err);
                alert(err instanceof Error ? `PDF export failed: ${err.message}` : 'PDF export failed');
              } finally {
                setExportingPdf(false);
              }
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-800 text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
          >
            <FileText className="w-4 h-4" /> {exportingPdf ? 'Generating PDF...' : 'Export GP PDF'}
          </button>
        </div>
      </div>

      {/* Block -> GP Selector */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="gpm-block" className="block text-xs font-semibold text-slate-600 mb-1">
            Development Block
          </label>
          <select
            id="gpm-block"
            disabled={Boolean(lockedBlock)}
            value={blockId}
            onChange={(e) => setBlockId(e.target.value)}
            className="portal-select disabled:bg-slate-100"
          >
            {blocks.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name_en} ({b.name_hi})
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="gpm-gp" className="block text-xs font-semibold text-slate-600 mb-1">
            Gram Panchayat
          </label>
          <select
            id="gpm-gp"
            disabled={Boolean(lockedGp)}
            value={gpId}
            onChange={(e) => setGpId(e.target.value)}
            className="portal-select disabled:bg-slate-100"
          >
            {blockGPs.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name_en === g.name_hi ? g.name_hi : `${g.name_en} (${g.name_hi})`}
              </option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <div className="p-8 bg-white rounded-xl border border-slate-200 text-center text-slate-600">
          Loading Gram Panchayat works...
        </div>
      ) : works.length === 0 ? (
        <div className="p-8 bg-white rounded-xl border border-slate-200 text-center text-slate-500 text-sm">
          No works registered yet in {selectedGp?.name_en || 'this Gram Panchayat'}.
        </div>
      ) : (
        <div className="space-y-4">
          {works.map((w) => (
            <div key={w.id} className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-xs font-mono text-slate-500">{w.id}</span>
                  <h3 className="text-base font-bold text-slate-900">{w.work_title}</h3>
                  <p className="text-xs text-slate-500">{schemeMap.get(w.scheme_id)?.name}</p>
                  {(() => {
                    const isSch07 = w.scheme_id === 'SCH-07';
                    const metaParts = [
                      !isSch07 && w.responses?.village_name ? `ग्राम: ${String(w.responses.village_name)}` : '',
                      !isSch07 && w.responses?.work_site ? `कार्य स्थल: ${String(w.responses.work_site)}` : '',
                      w.responses?.admin_sanction_no
                        ? `प्रशासनिक स्वीकृति क्रमांक: ${String(w.responses.admin_sanction_no)}`
                        : '',
                      w.responses?.admin_sanction_date || w.responses?.admin_sanction_no_date
                        ? `प्रशासनिक स्वीकृति दिनांक: ${String(
                            w.responses?.admin_sanction_date || w.responses?.admin_sanction_no_date
                          )}`
                        : '',
                    ].filter(Boolean);
                    if (metaParts.length === 0) return null;
                    return <p className="text-xs text-slate-600 mt-1">{metaParts.join(' • ')}</p>;
                  })()}
                </div>
                <div className="text-right space-y-1.5">
                  <span className="inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-100 text-blue-800">
                    {w.status}
                  </span>
                  <div className="w-28 h-1.5 bg-slate-200 rounded-full overflow-hidden ml-auto">
                    <div className="h-full bg-blue-600" style={{ width: `${w.progress_percent}%` }} />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 border-t border-slate-100 text-xs">
                {MONITORING_EVALUATION_PARAMETERS.map((param) => {
                  const val = String(w.responses?.[param.key] ?? '').trim();
                  return (
                    <div key={param.key} className="bg-slate-50 rounded-lg px-2.5 py-2 border border-slate-200/80">
                      <div className="text-[11px] font-semibold text-slate-600">{param.label_hi}</div>
                      <div className="text-xs text-slate-900 mt-0.5 break-words">{val || '—'}</div>
                    </div>
                  );
                })}
              </div>

              {w.attachments && w.attachments.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-2">
                  {w.attachments.map((att) => (
                    <a key={att.id} href={att.url} target="_blank" rel="noreferrer">
                      <img
                        src={att.url}
                        alt={att.file_name}
                        className="w-20 h-20 object-cover rounded-lg border border-slate-200"
                      />
                    </a>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
