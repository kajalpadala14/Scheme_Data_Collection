import { useEffect, useMemo, useState } from 'react';
import { FileSpreadsheet, FileText } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { rpc } from '../services/api';
import {
  exportConsolidatedToExcel,
  exportConsolidatedToPdf,
  exportWorksToExcel,
  exportWorksToPdf,
  type ConsolidatedSummaryRow,
} from '../utils/exportUtils';
import type { WorkItem } from '../types/portal';

type ReportView = 'consolidated' | 'detailed';

export function ReportsPage() {
  const { schemes, blocks, gramPanchayats, lang } = useAuth();
  const [reportView, setReportView] = useState<ReportView>('consolidated');
  const [gpBreakdown, setGpBreakdown] = useState(true);
  const [schemeId, setSchemeId] = useState('');
  const [blockId, setBlockId] = useState('');
  const [gpId, setGpId] = useState('');
  const [status, setStatus] = useState('');
  const [works, setWorks] = useState<WorkItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [exportingPdf, setExportingPdf] = useState(false);

  useEffect(() => {
    setLoading(true);
    rpc<WorkItem[]>('listWorks', {
      scheme_id: schemeId || undefined,
      block_id: blockId || undefined,
      gram_panchayat_id: gpId || undefined,
      status: status || undefined,
    })
      .then(setWorks)
      .finally(() => setLoading(false));
  }, [schemeId, blockId, gpId, status]);

  const filteredGPs = blockId
    ? gramPanchayats.filter((g) => g.block_id === blockId)
    : gramPanchayats;

  const gpMap = new Map(
    gramPanchayats.map((g) => [g.id, lang === 'hi' ? g.name_hi : g.name_en])
  );
  const selectedBlockObj = blocks.find((b) => b.id === blockId);
  const selectedGpObj = gramPanchayats.find((g) => g.id === gpId);
  const blockLabel = selectedBlockObj
    ? `${selectedBlockObj.name_hi} (${selectedBlockObj.name_en})`
    : 'सभी जनपद पंचायत / विकासखंड (All Blocks)';

  const consolidatedRows = useMemo<ConsolidatedSummaryRow[]>(() => {
    const activeSchemes = schemeId ? schemes.filter((s) => s.id === schemeId) : schemes;
    const rows: ConsolidatedSummaryRow[] = [];
    let sr = 1;

    const countStatuses = (items: WorkItem[]) => ({
      total: items.length,
      completed: items.filter((w) => w.status === 'Completed').length,
      ongoing: items.filter((w) => w.status === 'Ongoing').length,
      notStarted: items.filter((w) => w.status === 'Not Started').length,
      onHold: items.filter((w) => w.status === 'On Hold').length,
    });

    const shouldExpandGPs = Boolean(schemeId) || Boolean(blockId) || gpBreakdown;

    const blockMap = new Map(blocks.map((b) => [b.id, b.name_hi || b.name_en]));

    if (shouldExpandGPs && !gpId) {
      const targetGPs = filteredGPs;
      for (const s of activeSchemes) {
        for (const gp of targetGPs) {
          const matching = works.filter((w) => w.scheme_id === s.id && w.gram_panchayat_id === gp.id);
          rows.push({
            srNo: sr++,
            schemeNameHi: s.name,
            schemeNameEn: `${s.code} - ${s.name}`,
            blockNameHi: blockMap.get(gp.block_id) || gp.block_id,
            gpNameHi: gp.name_hi,
            gpNameEn: gp.name_en,
            ...countStatuses(matching),
          });
        }
      }
    } else {
      for (const s of activeSchemes) {
        const matching = works.filter((w) => w.scheme_id === s.id);
        rows.push({
          srNo: sr++,
          schemeNameHi: s.name,
          schemeNameEn: `${s.code} - ${s.name}`,
          blockNameHi: selectedBlockObj ? selectedBlockObj.name_hi : 'सभी ब्लॉक',
          gpNameHi: selectedGpObj
            ? selectedGpObj.name_hi
            : selectedBlockObj
            ? `${selectedBlockObj.name_hi} (सभी ग्राम पंचायत)`
            : 'सभी ग्राम पंचायत',
          gpNameEn: selectedGpObj
            ? selectedGpObj.name_en
            : selectedBlockObj
            ? `${selectedBlockObj.name_en} (All GPs)`
            : 'All Gram Panchayats',
          ...countStatuses(matching),
        });
      }
    }

    return rows;
  }, [schemes, blocks, schemeId, blockId, gpBreakdown, gpId, filteredGPs, works, selectedGpObj, selectedBlockObj]);

  const totals = useMemo(
    () =>
      consolidatedRows.reduce(
        (acc, r) => ({
          total: acc.total + r.total,
          completed: acc.completed + r.completed,
          ongoing: acc.ongoing + r.ongoing,
          notStarted: acc.notStarted + r.notStarted,
          onHold: acc.onHold + r.onHold,
        }),
        { total: 0, completed: 0, ongoing: 0, notStarted: 0, onHold: 0 }
      ),
    [consolidatedRows]
  );

  const resp = (w: WorkItem, ...keys: string[]) => {
    for (const key of keys) {
      const val = w.responses?.[key];
      if (val !== undefined && val !== null && val !== '') {
        return Array.isArray(val) ? val.join(', ') : String(val);
      }
    }
    return '—';
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Reports &amp; Analytics</h2>
          <p className="text-sm text-slate-500">
            Generate District-level, Scheme-level, Block-level, and Gram Panchayat-level reports in Excel or PDF.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2.5 w-full sm:w-auto">
          <button
            type="button"
            disabled={reportView === 'detailed' ? works.length === 0 : consolidatedRows.length === 0}
            onClick={() => {
              if (reportView === 'consolidated') {
                exportConsolidatedToExcel(consolidatedRows, blockLabel);
              } else {
                exportWorksToExcel(works, schemes, blocks, gramPanchayats);
              }
            }}
            className="inline-flex items-center justify-center gap-1.5 px-3 sm:px-4 py-2.5 min-h-[44px] rounded-lg bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-xs sm:text-sm font-semibold cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4 shrink-0" />
            <span>Export Excel</span>
          </button>
          <button
            type="button"
            disabled={exportingPdf || (reportView === 'detailed' ? works.length === 0 : consolidatedRows.length === 0)}
            onClick={async () => {
              setExportingPdf(true);
              try {
                if (reportView === 'consolidated') {
                  await exportConsolidatedToPdf(consolidatedRows, blockLabel);
                } else {
                  await exportWorksToPdf(works, schemes, blocks, gramPanchayats);
                }
              } catch (err) {
                console.error('PDF export failed:', err);
                alert(err instanceof Error ? `PDF export failed: ${err.message}` : 'PDF export failed');
              } finally {
                setExportingPdf(false);
              }
            }}
            className="inline-flex items-center justify-center gap-1.5 px-3 sm:px-4 py-2.5 min-h-[44px] rounded-lg bg-slate-800 hover:bg-slate-900 disabled:opacity-50 text-white text-xs sm:text-sm font-semibold cursor-pointer"
          >
            <FileText className="w-4 h-4 shrink-0" />
            <span>{exportingPdf ? 'Generating PDF...' : 'Export PDF'}</span>
          </button>
        </div>
      </div>

      {/* Report Format Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="grid grid-cols-1 sm:flex sm:flex-wrap gap-2 w-full sm:w-auto" role="tablist" aria-label="Report Format">
          <button
            type="button"
            role="tab"
            aria-selected={reportView === 'consolidated'}
            onClick={() => setReportView('consolidated')}
            className={`px-3.5 py-2.5 min-h-[44px] rounded-lg text-xs sm:text-sm font-semibold border transition-colors cursor-pointer text-left sm:text-center ${
              reportView === 'consolidated'
                ? 'bg-blue-700 text-white border-blue-700 shadow-xs'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
            }`}
          >
            ख. जनपद पंचायतवार / ग्राम पंचायतवार समेकित विवरण
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={reportView === 'detailed'}
            onClick={() => setReportView('detailed')}
            className={`px-3.5 py-2.5 min-h-[44px] rounded-lg text-xs sm:text-sm font-semibold border transition-colors cursor-pointer text-left sm:text-center ${
              reportView === 'detailed'
                ? 'bg-blue-700 text-white border-blue-700 shadow-xs'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
            }`}
          >
            क. कार्य-वार विस्तृत पंजी (12 कॉलम)
          </button>
        </div>

        {reportView === 'consolidated' && !gpId && (
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 bg-white px-3 py-2 rounded-lg border border-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={gpBreakdown}
              onChange={(e) => setGpBreakdown(e.target.checked)}
              className="w-4 h-4 accent-blue-700"
            />
            ग्राम पंचायत-वार विभाजन दिखाएं (Show GP-wise rows)
          </label>
        )}
      </div>

      <search className="bg-white p-4 rounded-xl border border-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div>
          <label htmlFor="rep-scheme" className="block text-xs font-semibold text-slate-600 mb-1">
            Scheme Level
          </label>
          <select
            id="rep-scheme"
            value={schemeId}
            onChange={(e) => setSchemeId(e.target.value)}
            className="portal-select text-sm"
          >
            <option value="">All Schemes (District Consolidated)</option>
            {schemes.map((s) => (
              <option key={s.id} value={s.id}>
                {s.code} – {s.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="rep-block" className="block text-xs font-semibold text-slate-600 mb-1">
            Block Level
          </label>
          <select
            id="rep-block"
            value={blockId}
            onChange={(e) => {
              setBlockId(e.target.value);
              setGpId('');
            }}
            className="portal-select text-sm"
          >
            <option value="">All Blocks</option>
            {blocks.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name_en}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="rep-gp" className="block text-xs font-semibold text-slate-600 mb-1">
            Gram Panchayat Level
          </label>
          <select
            id="rep-gp"
            value={gpId}
            onChange={(e) => setGpId(e.target.value)}
            className="portal-select text-sm"
          >
            <option value="">All Gram Panchayats</option>
            {filteredGPs.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name_en}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="rep-status" className="block text-xs font-semibold text-slate-600 mb-1">
            कार्य स्थिति (Work Status)
          </label>
          <select
            id="rep-status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="portal-select text-sm"
          >
            <option value="">कुल स्वीकृत कार्य (All)</option>
            <option value="Completed">पूर्ण कार्य</option>
            <option value="Ongoing">प्रगतिरत कार्य</option>
            <option value="Not Started">अप्रारंभ कार्य</option>
            <option value="On Hold">विलंबित/रुके हुये कार्य</option>
          </select>
        </div>
      </search>

      {loading ? (
        <div className="p-8 bg-white rounded-xl border border-slate-200 text-center text-slate-600">
          Generating report preview...
        </div>
      ) : reportView === 'consolidated' ? (
        <div className="space-y-3">
          <div className="bg-white px-4 py-3 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-bold text-slate-900">
              ख. जनपद पंचायतवार/ग्राम पंचायतवार समेकित विवरण
            </h3>
            <span className="text-xs font-semibold text-blue-800 bg-blue-50 border border-blue-200 px-3 py-1 rounded-full">
              जनपद पंचायत / ब्लॉक: {blockLabel}
            </span>
          </div>

          <div tabIndex={0} role="region" aria-label="Consolidated Report Preview" className="table-wrapper">
            <table className="portal-table stack-mobile">
              <thead>
                <tr>
                  <th>क्र.</th>
                  <th>योजना का नाम</th>
                  <th>जनपद पंचायत / ब्लॉक</th>
                  <th>ग्राम पंचायत का नाम</th>
                  <th>कुल स्वीकृत कार्य</th>
                  <th>पूर्ण कार्य</th>
                  <th>प्रगतिरत कार्य</th>
                  <th>अप्रारंभ कार्य</th>
                  <th>विलंबित/रुके हुये कार्य</th>
                </tr>
              </thead>
              <tbody>
                {consolidatedRows.map((row) => (
                  <tr key={`${row.srNo}-${row.schemeNameHi}-${row.gpNameHi}`}>
                    <th>{row.srNo}</th>
                    <td data-label="योजना का नाम" className="font-semibold text-slate-900">
                      {row.schemeNameHi}
                    </td>
                    <td data-label="जनपद पंचायत / ब्लॉक">{row.blockNameHi}</td>
                    <td data-label="ग्राम पंचायत का नाम">{row.gpNameHi}</td>
                    <td data-label="कुल स्वीकृत कार्य" className="font-bold">
                      {row.total}
                    </td>
                    <td data-label="पूर्ण कार्य" className="text-emerald-700 font-semibold">
                      {row.completed}
                    </td>
                    <td data-label="प्रगतिरत कार्य" className="text-blue-700 font-semibold">
                      {row.ongoing}
                    </td>
                    <td data-label="अप्रारंभ कार्य" className="text-slate-600 font-semibold">
                      {row.notStarted}
                    </td>
                    <td data-label="विलंबित/रुके हुये कार्य" className="text-amber-700 font-semibold">
                      {row.onHold}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="bg-slate-100 font-bold text-slate-900 border-t-2 border-slate-300">
                  <th colSpan={4} className="text-right pr-4">
                    कुल योग (Total)
                  </th>
                  <td>{totals.total}</td>
                  <td className="text-emerald-800">{totals.completed}</td>
                  <td className="text-blue-800">{totals.ongoing}</td>
                  <td>{totals.notStarted}</td>
                  <td className="text-amber-800">{totals.onHold}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="bg-white px-4 py-3 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-bold text-slate-900">
              क. कार्य-वार विस्तृत पंजी (12 कॉलम)
            </h3>
            <span className="text-xs font-semibold text-blue-800 bg-blue-50 border border-blue-200 px-3 py-1 rounded-full">
              कुल कार्य: {works.length}
            </span>
          </div>

          <div tabIndex={0} role="region" aria-label="Detailed Work Register" className="table-wrapper">
            <table className="portal-table stack-mobile">
              <thead>
                <tr>
                  <th>क्र.</th>
                  <th>ग्राम पंचायत का नाम</th>
                  <th>कार्य का नाम</th>
                  <th>ग्राम का नाम</th>
                  <th>कार्य स्थल</th>
                  <th>प्रशासनिक स्वीकृति क्रमांक</th>
                  <th>प्रशासनिक स्वीकृति दिनांक</th>
                  <th>कार्य प्रारंभ करने की तिथि</th>
                  <th>कार्य की वर्तमान स्थिति</th>
                  <th>पिछले 15 दिनों में भौतिक प्रगति (हाँ/नहीं)</th>
                  <th>प्रगति नहीं होने/मंद का सटीक कारण</th>
                  <th>कार्य प्रगति मूल्यांकन (भौतिक सत्यापन)</th>
                  <th>गुणवत्ता मूल्यांकन (तकनीकी एवं गुणवत्ता परीक्षण)</th>
                  <th>अंतिम मूल्यांकन (कार्य पूर्णता एवं अंतिम सत्यापन)</th>
                  <th>आवश्यक कार्यवाही/जिम्मेदार अधिकारी</th>
                  <th>पूर्णता की लक्ष्य तिथि</th>
                  <th>फोटोग्राफ (जियोटैग)</th>
                  {(schemeId === 'SCH-07' ||
                    works.some((w) => w.scheme_id === 'SCH-07' || Boolean(w.responses?.agency))) && (
                    <th>एजेंसी</th>
                  )}
                </tr>
              </thead>
              <tbody>
                {works.length === 0 ? (
                  <tr>
                    <td
                      colSpan={schemeId === 'SCH-07' ? 18 : 17}
                      className="text-center py-8 text-slate-500 text-sm"
                    >
                      चयनित फ़िल्टर के लिए कोई कार्य दर्ज नहीं है। (No works found for selected report criteria.)
                    </td>
                  </tr>
                ) : (
                  works.map((w, idx) => {
                    const photos = (w.attachments || []).filter((a) => a.file_type.startsWith('image/'));
                    return (
                      <tr key={w.id}>
                        <th>{idx + 1}</th>
                        <td data-label="ग्राम पंचायत का नाम">
                          {gpMap.get(w.gram_panchayat_id) || w.gram_panchayat_id}
                        </td>
                        <td data-label="कार्य का नाम" className="font-semibold text-slate-900">
                          {w.work_title}
                        </td>
                        <td data-label="ग्राम का नाम">{resp(w, 'village_name')}</td>
                        <td data-label="कार्य स्थल">{resp(w, 'work_site', 'implementing_agency')}</td>
                        <td data-label="प्रशासनिक स्वीकृति क्रमांक">
                          {resp(w, 'admin_sanction_no', 'sanction_order_no')}
                        </td>
                        <td data-label="प्रशासनिक स्वीकृति दिनांक">
                          {resp(w, 'admin_sanction_date', 'admin_sanction_no_date', 'sanction_date')}
                        </td>
                        <td data-label="कार्य प्रारंभ करने की तिथि">
                          {resp(w, 'work_start_date', 'sanction_date')}
                        </td>
                        <td data-label="कार्य की वर्तमान स्थिति">
                          {w.status}
                        </td>
                        <td data-label="पिछले 15 दिनों में भौतिक प्रगति (हाँ/नहीं)">
                          {resp(w, 'physical_progress_15_days')}
                        </td>
                        <td data-label="प्रगति नहीं होने/मंद का सटीक कारण">
                          {resp(w, 'delay_reason', 'field_remarks')}
                        </td>
                        <td data-label="कार्य प्रगति मूल्यांकन (भौतिक सत्यापन)">
                          {[resp(w, 'work_progress_evaluation'), resp(w, 'work_progress_evaluation_remark')]
                            .filter((v) => v && v !== '—')
                            .join(' — ') || '—'}
                        </td>
                        <td data-label="गुणवत्ता मूल्यांकन (तकनीकी एवं गुणवत्ता परीक्षण)">
                          {[resp(w, 'quality_evaluation'), resp(w, 'quality_evaluation_remark')]
                            .filter((v) => v && v !== '—')
                            .join(' — ') || '—'}
                        </td>
                        <td data-label="अंतिम मूल्यांकन (कार्य पूर्णता एवं अंतिम सत्यापन)">
                          {[resp(w, 'final_evaluation'), resp(w, 'final_evaluation_remark')]
                            .filter((v) => v && v !== '—')
                            .join(' — ') || '—'}
                        </td>
                        <td data-label="आवश्यक कार्यवाही/जिम्मेदार अधिकारी">
                          {resp(w, 'required_action_officer')}
                        </td>
                        <td data-label="पूर्णता की लक्ष्य तिथि">{resp(w, 'target_completion_date')}</td>
                        <td data-label="फोटोग्राफ (जियोटैग)">
                          {photos.length > 0 ? (
                            <div className="flex items-center gap-1">
                              {photos.slice(0, 2).map((p) => (
                                <a key={p.id} href={p.url} target="_blank" rel="noreferrer">
                                  <img
                                    src={p.url}
                                    alt={p.file_name}
                                    className="w-8 h-8 object-cover rounded border border-slate-200"
                                  />
                                </a>
                              ))}
                              <span className="text-xs font-semibold text-emerald-700">
                                हाँ ({w.attachments.length})
                              </span>
                            </div>
                          ) : w.attachments?.length ? (
                            `हाँ (${w.attachments.length})`
                          ) : (
                            'नहीं (0)'
                          )}
                        </td>
                        {(schemeId === 'SCH-07' ||
                          works.some((item) => item.scheme_id === 'SCH-07' || Boolean(item.responses?.agency))) && (
                          <td data-label="एजेंसी">{resp(w, 'agency')}</td>
                        )}
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
