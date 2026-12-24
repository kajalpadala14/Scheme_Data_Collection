import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Eye, FileSpreadsheet, FileText, Pencil, RotateCcw, Save, Search, SlidersHorizontal, Trash2, TrendingUp, Upload, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { rpc } from '../services/api';
import type { Attachment, WorkItem, WorkStatus } from '../types/portal';
import { exportWorksToExcel, exportWorksToPdf } from '../utils/exportUtils';
import { normalizeScheme07Work, type NormalizedWorkItem } from '../utils/scheme07Utils';
import { NativeDialog } from './NativeDialog';

interface WorkProgressPageProps {
  initialSchemeId?: string;
  initialBlockId?: string;
  initialGpId?: string;
  initialStatus?: string;
  embedded?: boolean;
}

export function WorkProgressPage({
  initialSchemeId = '',
  initialBlockId = '',
  initialGpId = '',
  initialStatus = '',
  embedded = false,
}: WorkProgressPageProps) {
  const { schemes, blocks, gramPanchayats, monitoringParameters, hasRole, lang } = useAuth();

  const [schemeFilter, setSchemeFilter] = useState(initialSchemeId);
  const [blockFilter, setBlockFilter] = useState(initialBlockId);
  const [gpFilter, setGpFilter] = useState(initialGpId);
  const [statusFilter, setStatusFilter] = useState(initialStatus);
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [minProgress, setMinProgress] = useState('');
  const [search, setSearch] = useState('');
  const [showMoreFilters, setShowMoreFilters] = useState(false);

  const [works, setWorks] = useState<NormalizedWorkItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(''), 4000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const [selectedWork, setSelectedWork] = useState<WorkItem | null>(null);
  const [newStatus, setNewStatus] = useState<WorkStatus>('Ongoing');
  const [newPct, setNewPct] = useState(0);
  const [newRemarks, setNewRemarks] = useState('');
  const [updating, setUpdating] = useState(false);

  const [editingDetails, setEditingDetails] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editResponses, setEditResponses] = useState<Record<string, string | number | boolean | string[]>>({});
  const [savingDetails, setSavingDetails] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);

  const fetchWorks = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const deferGpFilter = Boolean(gpFilter && (schemeFilter === 'SCH-07' || !schemeFilter));
      const list = await rpc<WorkItem[]>('listWorks', {
        scheme_id: schemeFilter || undefined,
        block_id: blockFilter || undefined,
        gram_panchayat_id: deferGpFilter ? undefined : gpFilter || undefined,
        status: statusFilter || undefined,
        date_from: dateFrom || undefined,
        date_to: dateTo || undefined,
        min_progress: minProgress || undefined,
        search: search || undefined,
      });
      const normalized = list.map((w) => normalizeScheme07Work(w, gramPanchayats));
      setWorks(deferGpFilter ? normalized.filter((w) => w.gram_panchayat_id === gpFilter) : normalized);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load works');
    } finally {
      setLoading(false);
    }
  }, [schemeFilter, blockFilter, gpFilter, statusFilter, dateFrom, dateTo, minProgress, search, gramPanchayats]);

  useEffect(() => {
    fetchWorks();
  }, [fetchWorks]);

  const filteredGPs = useMemo(
    () => (blockFilter ? gramPanchayats.filter((g) => g.block_id === blockFilter) : gramPanchayats),
    [gramPanchayats, blockFilter]
  );

  const schemeMap = new Map(schemes.map((s) => [s.id, s]));
  const blockMap = new Map(blocks.map((b) => [b.id, lang === 'hi' ? b.name_hi : b.name_en]));
  const gpMap = new Map(gramPanchayats.map((g) => [g.id, lang === 'hi' ? g.name_hi : g.name_en]));

  const openWorkModal = (w: WorkItem) => {
    setSelectedWork(w);
    setNewStatus(w.status);
    setNewPct(w.progress_percent);
    setNewRemarks('');
    setEditingDetails(false);
    setEditTitle(w.work_title);
    setEditResponses({ ...(w.responses || {}) });
  };

  const handleSaveDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedWork) return;
    setSavingDetails(true);
    setError('');
    try {
      const trimmedTitle = editTitle.trim() || selectedWork.work_title;
      await rpc('saveWork', {
        id: selectedWork.id,
        scheme_id: selectedWork.scheme_id,
        block_id: selectedWork.block_id,
        gram_panchayat_id: selectedWork.gram_panchayat_id,
        work_title: trimmedTitle,
        work_code: selectedWork.work_code,
        status: selectedWork.status,
        progress_percent: selectedWork.progress_percent,
        responses: editResponses,
      });
      setSelectedWork((prev) =>
        prev
          ? {
              ...prev,
              work_title: trimmedTitle,
              responses: { ...editResponses },
              updated_at: new Date().toISOString(),
            }
          : null
      );
      setEditingDetails(false);
      setNotice('Work details updated successfully.');
      await fetchWorks();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save work details');
    } finally {
      setSavingDetails(false);
    }
  };

  const handleUpdateProgress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedWork) return;
    setUpdating(true);
    setError('');
    try {
      const updated = await rpc<WorkItem>('updateWorkProgress', {
        work_id: selectedWork.id,
        status: newStatus,
        progress_percent: newStatus === 'Completed' ? 100 : newPct,
        remarks: newRemarks,
      });
      setSelectedWork(updated);
      setNewRemarks('');
      setNotice('Progress update saved successfully.');
      await fetchWorks();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Progress update failed');
    } finally {
      setUpdating(false);
    }
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!selectedWork) return;
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const att = await rpc<Attachment>('uploadAttachment', {
          work_id: selectedWork.id,
          scheme_id: selectedWork.scheme_id,
          file_name: file.name,
          file_type: file.type,
          base64_data: String(reader.result || ''),
        });
        setSelectedWork((prev) =>
          prev ? { ...prev, attachments: [...prev.attachments, att] } : null
        );
        setNotice('Photograph uploaded successfully.');
        await fetchWorks();
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Upload failed');
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm(`Delete work ${id}?`)) return;
    setError('');
    try {
      await rpc('deleteWork', { id });
      setNotice('Work deleted successfully.');
      await fetchWorks();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete work');
    }
  };

  const handleDeleteAttachment = async (attId: string, fileName: string) => {
    if (!selectedWork) return;
    if (!window.confirm(`Delete photograph "${fileName}"?`)) return;
    setError('');
    try {
      await rpc('deleteAttachment', { id: attId });
      setSelectedWork((prev) =>
        prev ? { ...prev, attachments: prev.attachments.filter((a) => a.id !== attId) } : null
      );
      setNotice('Photograph deleted successfully.');
      await fetchWorks();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete photograph');
    }
  };

  const handleDeleteProgressLog = async (logId: string) => {
    if (!selectedWork) return;
    if (!window.confirm('Delete this progress history entry?')) return;
    setError('');
    try {
      await rpc('deleteProgressLog', { id: logId });
      setSelectedWork((prev) =>
        prev ? { ...prev, progress_logs: prev.progress_logs.filter((l) => l.id !== logId) } : null
      );
      setNotice('Progress history entry deleted.');
      await fetchWorks();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete progress entry');
    }
  };

  return (
    <div className="space-y-5">
      {!selectedWork && (notice || error) && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed top-4 right-4 z-[9999] max-w-sm px-4 py-3 rounded-xl shadow-lg border flex items-center gap-2.5 text-sm font-medium ${
            error
              ? 'bg-rose-50 border-rose-200 text-rose-800'
              : 'bg-emerald-50 border-emerald-200 text-emerald-800'
          }`}
        >
          {!error && <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />}
          <span className="flex-1">{error || notice}</span>
          <button
            type="button"
            onClick={() => {
              setNotice('');
              setError('');
            }}
            className="p-0.5 rounded hover:bg-black/5 cursor-pointer"
            aria-label="Close notification"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
      {!embedded && (
        <div>
          <h2 className="text-xl font-bold text-slate-900">Work Progress &amp; Tracking</h2>
          <p className="text-sm text-slate-500">
            Search works across schemes, update progress percentages, upload site photographs, and review progress history.
          </p>
        </div>
      )}

      {/* Filters */}
      <search className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div>
            <label htmlFor="wp-search" className="block text-xs font-semibold text-slate-600 mb-1">
              Search Work
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="wp-search"
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Work ID, title, or code..."
                className="portal-input !pl-9 text-sm"
              />
            </div>
          </div>

          <div>
            <label htmlFor="wp-scheme" className="block text-xs font-semibold text-slate-600 mb-1">
              Scheme
            </label>
            <select
              id="wp-scheme"
              value={schemeFilter}
              onChange={(e) => setSchemeFilter(e.target.value)}
              className="portal-select text-sm"
            >
              <option value="">All Schemes</option>
              {schemes.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.code} – {s.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="wp-block" className="block text-xs font-semibold text-slate-600 mb-1">
              Block
            </label>
            <select
              id="wp-block"
              value={blockFilter}
              onChange={(e) => {
                setBlockFilter(e.target.value);
                setGpFilter('');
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
            <label htmlFor="wp-gp" className="block text-xs font-semibold text-slate-600 mb-1">
              Gram Panchayat
            </label>
            <select
              id="wp-gp"
              value={gpFilter}
              onChange={(e) => setGpFilter(e.target.value)}
              className="portal-select text-sm"
            >
              <option value="">All Gram Panchayats</option>
              {filteredGPs.map((gp) => (
                <option key={gp.id} value={gp.id}>
                  {gp.name_en}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="wp-status" className="block text-xs font-semibold text-slate-600 mb-1">
              Work Status
            </label>
            <select
              id="wp-status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="portal-select text-sm"
            >
              <option value="">All Statuses</option>
              <option value="Not Started">Not Started</option>
              <option value="Ongoing">Ongoing</option>
              <option value="Completed">Completed</option>
              <option value="On Hold">On Hold</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setShowMoreFilters((v) => !v)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-blue-700 cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              {showMoreFilters ? 'Hide Extra Filters' : 'More Filters (Date Range)'}
            </button>

            {(search || schemeFilter || blockFilter || gpFilter || statusFilter || minProgress || dateFrom || dateTo) && (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setSchemeFilter('');
                  setBlockFilter('');
                  setGpFilter('');
                  setStatusFilter('');
                  setMinProgress('');
                  setDateFrom('');
                  setDateTo('');
                }}
                className="inline-flex items-center gap-1 text-xs font-semibold text-red-600 hover:underline cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Clear Filters
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={works.length === 0 || loading}
              onClick={() => {
                const schemeLabel = schemeFilter ? schemeMap.get(schemeFilter)?.code?.replace(/\s+/g, '_') : 'All_Schemes';
                exportWorksToExcel(
                  works,
                  schemes,
                  blocks,
                  gramPanchayats,
                  `Work_Progress_${schemeLabel || 'Report'}.xlsx`
                );
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" /> Export Excel
            </button>
            <button
              type="button"
              disabled={exportingPdf || works.length === 0 || loading}
              onClick={async () => {
                setExportingPdf(true);
                try {
                  const selectedScheme = schemeFilter ? schemeMap.get(schemeFilter) : undefined;
                  const reportTitle = selectedScheme
                    ? `जिला पंचायत दंतेवाड़ा – ${selectedScheme.code} (${selectedScheme.name})`
                    : 'जिला पंचायत दंतेवाड़ा – कार्य प्रगति रिपोर्ट (Work Progress)';
                  const schemeLabel = selectedScheme ? selectedScheme.code.replace(/\s+/g, '_') : 'All_Schemes';
                  await exportWorksToPdf(
                    works,
                    schemes,
                    blocks,
                    gramPanchayats,
                    reportTitle,
                    `Work_Progress_${schemeLabel}.pdf`
                  );
                } catch (err) {
                  setError(err instanceof Error ? `PDF export failed: ${err.message}` : 'PDF export failed');
                } finally {
                  setExportingPdf(false);
                }
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5" /> {exportingPdf ? 'Generating PDF...' : 'Export PDF'}
            </button>
          </div>
        </div>

        {showMoreFilters && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100">
            <div>
              <label htmlFor="wp-from" className="block text-xs font-semibold text-slate-600 mb-1">
                From Date
              </label>
              <input
                id="wp-from"
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="portal-input text-sm"
              />
            </div>

            <div>
              <label htmlFor="wp-to" className="block text-xs font-semibold text-slate-600 mb-1">
                To Date
              </label>
              <input
                id="wp-to"
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="portal-input text-sm"
              />
            </div>
          </div>
        )}
      </search>

      {error && (
        <div role="alert" className="p-3 rounded-lg bg-red-50 border border-red-300 text-red-800 text-sm">
          {error}
        </div>
      )}

      {loading ? (
        <div className="p-8 bg-white rounded-xl border border-slate-200 text-center text-slate-600">
          Loading works...
        </div>
      ) : works.length === 0 ? (
        <div className="p-8 bg-white rounded-xl border border-slate-200 text-center text-slate-500 text-sm">
          No works found matching current filters.
        </div>
      ) : (
        <div tabIndex={0} role="region" aria-label="Registered Works" className="table-wrapper">
          <table className="portal-table stack-mobile">
            <thead>
              <tr>
                <th>Work ID</th>
                <th>Scheme</th>
                <th>Block / GP</th>
                <th>Work Title</th>
                <th>Status</th>
                {monitoringParameters.map((p) => (
                  <th key={p.key}>{p.label_hi}</th>
                ))}
                <th>Photos</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {works.map((w) => (
                <tr key={w.id}>
                  <th>{w.id}</th>
                  <td data-label="Scheme">{schemeMap.get(w.scheme_id)?.code || w.scheme_id}</td>
                  <td data-label="Block / GP">
                    {(() => {
                      const blockLabel = blockMap.get(w.block_id) || '';
                      const gpLabel = w._sch07GpName || gpMap.get(w.gram_panchayat_id) || '';
                      return gpLabel ? `${blockLabel} / ${gpLabel}` : blockLabel;
                    })()}
                  </td>
                  <td data-label="Work Title">
                    <div className="font-medium text-slate-900">{w.work_title}</div>
                    {(() => {
                      const isSch07 = w.scheme_id === 'SCH-07';
                      const metaParts = [
                        !isSch07 && w.responses?.village_name ? `ग्राम: ${String(w.responses.village_name)}` : '',
                        !isSch07 && w.responses?.work_site ? `स्थल: ${String(w.responses.work_site)}` : '',
                        w.responses?.agency ? `एजेंसी: ${String(w.responses.agency)}` : '',
                        w.responses?.admin_sanction_no
                          ? `स्वीकृति क्र.: ${String(w.responses.admin_sanction_no)}`
                          : '',
                        w.responses?.admin_sanction_date || w.responses?.admin_sanction_no_date
                          ? `स्वीकृति दि.: ${String(
                              w.responses?.admin_sanction_date || w.responses?.admin_sanction_no_date
                            )}`
                          : '',
                      ].filter(Boolean);
                      if (metaParts.length === 0) return null;
                      return <div className="text-xs text-slate-500 mt-0.5">{metaParts.join(' • ')}</div>;
                    })()}
                  </td>
                  <td data-label="Status">
                    <span
                      className={`inline-flex px-2 py-0.5 rounded-full text-xs font-semibold ${
                        w.status === 'Completed'
                          ? 'bg-emerald-100 text-emerald-800'
                          : w.status === 'Ongoing'
                          ? 'bg-blue-100 text-blue-800'
                          : w.status === 'On Hold'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {w.status}
                    </span>
                  </td>
                  {monitoringParameters.map((p) => {
                    const val = String(w.responses?.[p.key] ?? '').trim();
                    return (
                      <td key={p.key} data-label={p.label_hi} className="text-xs text-slate-700 max-w-[180px] break-words">
                        {val || '—'}
                      </td>
                    );
                  })}
                  <td data-label="Photos">
                    {(() => {
                      const photos = (w.attachments || []).filter((a) =>
                        a.file_type.startsWith('image/')
                      );
                      if (photos.length === 0) {
                        return <span className="text-xs text-slate-400">No photos</span>;
                      }
                      return (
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
                      );
                    })()}
                  </td>
                  <td data-label="Actions">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openWorkModal(w)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-800 text-xs font-semibold cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        Update / View
                      </button>
                      {hasRole('district_admin') && (
                        <button
                          type="button"
                          onClick={() => handleDelete(w.id)}
                          aria-label={`Delete ${w.id}`}
                          className="p-1.5 rounded-lg text-red-600 hover:bg-red-50 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Work Details & Progress Update Dialog */}
      <NativeDialog
        open={Boolean(selectedWork)}
        onClose={() => setSelectedWork(null)}
        title={selectedWork ? `${selectedWork.work_title} (${selectedWork.id})` : 'Work Details'}
        maxWidthClass="max-w-3xl"
      >
        {selectedWork && (
          <div className="space-y-5">
            {(notice || error) && (
              <div
                role="status"
                aria-live="polite"
                className={`sticky top-0 z-20 px-4 py-3 rounded-xl shadow-md border flex items-center gap-2.5 text-sm font-medium ${
                  error
                    ? 'bg-rose-50 border-rose-200 text-rose-800'
                    : 'bg-emerald-50 border-emerald-200 text-emerald-800'
                }`}
              >
                {!error && <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />}
                <span className="flex-1">{error || notice}</span>
                <button
                  type="button"
                  onClick={() => {
                    setNotice('');
                    setError('');
                  }}
                  className="p-0.5 rounded hover:bg-black/5 cursor-pointer"
                  aria-label="Close notification"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3.5 rounded-lg bg-slate-50 border border-slate-200 text-xs">
              <div>
                <span className="text-slate-500 block">Scheme</span>
                <strong>{schemeMap.get(selectedWork.scheme_id)?.name}</strong>
              </div>
              <div>
                <span className="text-slate-500 block">Block</span>
                <strong>{blockMap.get(selectedWork.block_id)}</strong>
              </div>
              <div>
                <span className="text-slate-500 block">Gram Panchayat</span>
                <strong>{gpMap.get(selectedWork.gram_panchayat_id)}</strong>
              </div>
              <div>
                <span className="text-slate-500 block">Current Status</span>
                <strong className="text-blue-700">
                  {selectedWork.status} ({selectedWork.progress_percent}%)
                </strong>
              </div>
            </div>

            {/* All Data Entry Fields */}
            <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-slate-900">
                  Data Entry Details (प्रविष्टि विवरण)
                </h3>
                {!editingDetails ? (
                  <button
                    type="button"
                    onClick={() => {
                      setEditTitle(selectedWork.work_title);
                      setEditResponses({ ...(selectedWork.responses || {}) });
                      setEditingDetails(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-xs font-semibold shadow-xs cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    Edit Details
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setEditingDetails(false)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-semibold cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                    Cancel
                  </button>
                )}
              </div>

              {editingDetails ? (
                <form onSubmit={handleSaveDetails} className="space-y-3">
                  <div>
                    <label htmlFor="edit-work-title" className="block text-[11px] font-semibold text-slate-600 mb-1">
                      कार्य का नाम (Work Title) *
                    </label>
                    <input
                      id="edit-work-title"
                      type="text"
                      required
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      className="portal-input text-xs"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    {(() => {
                      const schemeFields = schemeMap.get(selectedWork.scheme_id)?.fields || [];
                      const coreFields: { key: string; label: string; type?: 'text' | 'textarea' | 'yesno' | 'select'; options?: string[] }[] = [
                        { key: 'village_name', label: 'ग्राम का नाम' },
                        { key: 'work_site', label: 'कार्य स्थल' },
                        { key: 'admin_sanction_no', label: 'प्रशासनिक स्वीकृति क्रमांक' },
                        { key: 'admin_sanction_date', label: 'प्रशासनिक स्वीकृति दिनांक' },
                        { key: 'work_start_date', label: 'कार्य प्रारंभ करने की तिथि' },
                        { key: 'physical_progress_15_days', label: 'पिछले 15 दिनों में भौतिक प्रगति (हाँ/नहीं)', type: 'yesno' },
                        { key: 'delay_reason', label: 'प्रगति नहीं होने/विलंब का सटीक कारण', type: 'textarea' },
                        { key: 'required_action_officer', label: 'आवश्यक कार्यवाही/जिम्मेदार अधिकारी' },
                        { key: 'target_completion_date', label: 'पूर्णता की लक्ष्य तिथि' },
                        ...monitoringParameters.map((p) => ({
                          key: p.key,
                          label: p.label_hi,
                          type: 'textarea' as const,
                        })),
                      ];
                      const extraLabelMap: Record<string, string> = {
                        sub_scheme: 'उप-योजना / मद',
                        agency: 'एजेंसी',
                        work_type: 'कार्य का प्रकार',
                        sanction_amount: 'स्वीकृत राशि (₹)',
                        sanction_year: 'स्वीकृति वर्ष',
                      };
                      const seen = new Set<string>([
                        'gp_name',
                        'gram_panchayat_name',
                        'admin_sanction_no_date',
                        'work_evaluation',
                        'work_progress_evaluation_remark',
                        'quality_evaluation_remark',
                        'final_evaluation_remark',
                      ]);
                      const controls: React.ReactNode[] = [];

                      for (const sf of [...schemeFields].sort((a, b) => a.order_index - b.order_index)) {
                        if (seen.has(sf.field_key) || coreFields.some((c) => c.key === sf.field_key)) continue;
                        seen.add(sf.field_key);
                        const val = String(editResponses[sf.field_key] ?? '');
                        controls.push(
                          <div key={sf.field_key}>
                            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                              {sf.label_hi || sf.label_en}
                            </label>
                            {sf.field_type === 'select' && sf.options.length > 0 ? (
                              <select
                                value={val}
                                onChange={(e) => setEditResponses((prev) => ({ ...prev, [sf.field_key]: e.target.value }))}
                                className="portal-select text-xs"
                              >
                                <option value="">-- चुनें --</option>
                                {sf.options.map((o) => (
                                  <option key={o} value={o}>{o}</option>
                                ))}
                              </select>
                            ) : (
                              <input
                                type="text"
                                value={val}
                                onChange={(e) => setEditResponses((prev) => ({ ...prev, [sf.field_key]: e.target.value }))}
                                className="portal-input text-xs"
                              />
                            )}
                          </div>
                        );
                      }

                      for (const cf of coreFields) {
                        if (seen.has(cf.key)) continue;
                        seen.add(cf.key);
                        const val = String(editResponses[cf.key] ?? '');
                        controls.push(
                          <div key={cf.key} className={cf.type === 'textarea' ? 'sm:col-span-2' : ''}>
                            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                              {cf.label}
                            </label>
                            {cf.type === 'yesno' ? (
                              <select
                                value={val}
                                onChange={(e) => setEditResponses((prev) => ({ ...prev, [cf.key]: e.target.value }))}
                                className="portal-select text-xs"
                              >
                                <option value="">-- चुनें --</option>
                                <option value="हाँ (Yes)">हाँ (Yes)</option>
                                <option value="नहीं (No)">नहीं (No)</option>
                              </select>
                            ) : cf.type === 'select' && cf.options ? (
                              <select
                                value={val}
                                onChange={(e) => setEditResponses((prev) => ({ ...prev, [cf.key]: e.target.value }))}
                                className="portal-select text-xs"
                              >
                                <option value="">-- चुनें --</option>
                                {cf.options.map((o) => (
                                  <option key={o} value={o}>{o}</option>
                                ))}
                              </select>
                            ) : cf.type === 'textarea' ? (
                              <textarea
                                rows={2}
                                value={val}
                                onChange={(e) => setEditResponses((prev) => ({ ...prev, [cf.key]: e.target.value }))}
                                className="portal-textarea text-xs"
                              />
                            ) : (
                              <input
                                type="text"
                                value={val}
                                onChange={(e) => setEditResponses((prev) => ({ ...prev, [cf.key]: e.target.value }))}
                                className="portal-input text-xs"
                              />
                            )}
                          </div>
                        );
                      }

                      for (const [k, raw] of Object.entries(editResponses)) {
                        if (seen.has(k)) continue;
                        seen.add(k);
                        controls.push(
                          <div key={k}>
                            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                              {extraLabelMap[k] || k.replace(/_/g, ' ')}
                            </label>
                            <input
                              type="text"
                              value={Array.isArray(raw) ? raw.join(', ') : String(raw ?? '')}
                              onChange={(e) => setEditResponses((prev) => ({ ...prev, [k]: e.target.value }))}
                              className="portal-input text-xs"
                            />
                          </div>
                        );
                      }

                      return controls;
                    })()}
                  </div>
                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setEditingDetails(false)}
                      className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={savingDetails}
                      className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
                    >
                      <Save className="w-3.5 h-3.5" />
                      {savingDetails ? 'Saving...' : 'Save Details'}
                    </button>
                  </div>
                </form>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                {(() => {
                  const resp = selectedWork.responses || {};
                  const schemeFields = schemeMap.get(selectedWork.scheme_id)?.fields || [];
                  const coreFields: { key: string; label: string }[] = [
                    { key: 'village_name', label: 'ग्राम का नाम' },
                    { key: 'work_site', label: 'कार्य स्थल' },
                    { key: 'admin_sanction_no', label: 'प्रशासनिक स्वीकृति क्रमांक' },
                    { key: 'admin_sanction_date', label: 'प्रशासनिक स्वीकृति दिनांक' },
                    { key: 'work_start_date', label: 'कार्य प्रारंभ करने की तिथि' },
                    { key: 'physical_progress_15_days', label: 'पिछले 15 दिनों में भौतिक प्रगति (हाँ/नहीं)' },
                    { key: 'delay_reason', label: 'प्रगति नहीं होने/विलंब का सटीक कारण' },
                    { key: 'required_action_officer', label: 'आवश्यक कार्यवाही/जिम्मेदार अधिकारी' },
                    { key: 'target_completion_date', label: 'पूर्णता की लक्ष्य तिथि' },
                    ...monitoringParameters.map((p) => ({
                      key: p.key,
                      label: p.label_hi,
                    })),
                  ];

                  const extraLabelMap: Record<string, string> = {
                    sub_scheme: 'उप-योजना / मद',
                    agency: 'एजेंसी',
                    work_type: 'कार्य का प्रकार',
                    sanction_amount: 'स्वीकृत राशि (₹)',
                    sanction_year: 'स्वीकृति वर्ष',
                  };

                  const items: { key: string; label: string; value: string }[] = [];
                  const seen = new Set<string>([
                    'gp_name',
                    'gram_panchayat_name',
                    'admin_sanction_no_date',
                    'work_evaluation',
                    'work_progress_evaluation_remark',
                    'quality_evaluation_remark',
                    'final_evaluation_remark',
                  ]);

                  // 1. Scheme-specific custom fields (e.g. sub_scheme) before core fields
                  for (const sf of [...schemeFields].sort((a, b) => a.order_index - b.order_index)) {
                    if (seen.has(sf.field_key) || coreFields.some((c) => c.key === sf.field_key)) continue;
                    seen.add(sf.field_key);
                    const raw = resp[sf.field_key];
                    const val = Array.isArray(raw) ? raw.join(', ') : String(raw ?? '').trim();
                    items.push({
                      key: sf.field_key,
                      label: sf.label_hi || sf.label_en,
                      value: val || '—',
                    });
                  }

                  // 2. Standard Data Entry fields
                  for (const cf of coreFields) {
                    if (seen.has(cf.key)) continue;
                    seen.add(cf.key);
                    const raw = resp[cf.key];
                    const val = Array.isArray(raw) ? raw.join(', ') : String(raw ?? '').trim();
                    items.push({ key: cf.key, label: cf.label, value: val || '—' });
                  }

                  // 3. Any remaining response keys (e.g. work_type, sanction_amount)
                  for (const [k, raw] of Object.entries(resp)) {
                    if (seen.has(k)) continue;
                    seen.add(k);
                    const val = Array.isArray(raw) ? raw.join(', ') : String(raw ?? '').trim();
                    if (!val) continue;
                    items.push({
                      key: k,
                      label: extraLabelMap[k] || k.replace(/_/g, ' '),
                      value: val,
                    });
                  }

                  return items.map((item) => (
                    <div key={item.key} className="p-2.5 rounded-lg bg-slate-50 border border-slate-200/80">
                      <span className="text-slate-500 block text-[11px]">{item.label}</span>
                      <strong className="text-slate-900 break-words">{item.value}</strong>
                    </div>
                  ));
                })()}
                </div>
              )}
              <div className="flex flex-wrap gap-4 pt-2 border-t border-slate-100 text-[11px] text-slate-500">
                <span>Work Code: <strong className="text-slate-700">{selectedWork.work_code || selectedWork.id}</strong></span>
                <span>Created By: <strong className="text-slate-700">{selectedWork.created_by_name}</strong></span>
                <span>Last Updated: <strong className="text-slate-700">{selectedWork.updated_at.slice(0, 10)}</strong></span>
              </div>
            </div>

            {/* Update Progress Form */}
            <form onSubmit={handleUpdateProgress} className="p-4 rounded-xl border border-blue-200 bg-blue-50/40 space-y-3">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <TrendingUp className="w-4 h-4 text-blue-700" />
                Update Work Progress
              </h3>
              <div>
                <label htmlFor="upd-status" className="block text-xs font-semibold text-slate-700 mb-1">
                  New Status
                </label>
                <select
                  id="upd-status"
                  value={newStatus}
                  onChange={(e) => {
                    const st = e.target.value as WorkStatus;
                    setNewStatus(st);
                    if (st === 'Completed') setNewPct(100);
                  }}
                  className="portal-select text-sm"
                >
                  <option value="Not Started">Not Started</option>
                  <option value="Ongoing">Ongoing</option>
                  <option value="Completed">Completed</option>
                  <option value="On Hold">On Hold</option>
                </select>
              </div>

              <div>
                <label htmlFor="upd-rem" className="block text-xs font-semibold text-slate-700 mb-1">
                  Progress Remarks *
                </label>
                <input
                  id="upd-rem"
                  type="text"
                  required
                  value={newRemarks}
                  onChange={(e) => setNewRemarks(e.target.value)}
                  placeholder="Describe work completed or site status..."
                  className="portal-input text-sm"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  Upload Progress Photo
                  <input
                    type="file"
                    accept=".jpg,.jpeg,.png,.pdf"
                    onChange={handlePhotoUpload}
                    className="visually-hidden"
                  />
                </label>
                <button
                  type="submit"
                  disabled={updating}
                  className="px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold cursor-pointer"
                >
                  {updating ? 'Saving...' : 'Save Progress Update'}
                </button>
              </div>
            </form>

            {/* Photographs */}
            <div>
              <h3 className="text-sm font-bold text-slate-800 mb-2">
                Work Photographs ({selectedWork.attachments?.length || 0})
              </h3>
              {(selectedWork.attachments || []).length === 0 ? (
                <p className="text-xs text-slate-500">No photographs uploaded yet.</p>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {selectedWork.attachments.map((att) => (
                    <div
                      key={att.id}
                      className="relative border border-slate-200 rounded-lg p-2 hover:border-blue-400 group"
                    >
                      <button
                        type="button"
                        onClick={() => handleDeleteAttachment(att.id, att.file_name)}
                        title="Delete photograph"
                        aria-label={`Delete photograph ${att.file_name}`}
                        className="absolute top-1.5 right-1.5 p-1 rounded-md bg-white/90 text-rose-600 border border-rose-200 hover:bg-rose-50 shadow-xs cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                      <a
                        href={att.url}
                        target="_blank"
                        rel="noreferrer"
                        className="block"
                      >
                        <img src={att.url} alt={att.file_name} className="w-full h-24 object-cover rounded" />
                        <div className="text-[11px] font-medium text-blue-700 truncate mt-1">
                          {att.file_name}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          {att.uploaded_at.slice(0, 10)} • {att.uploaded_by}
                        </div>
                      </a>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Historical Progress Updates */}
            <div>
              <h3 className="text-sm font-bold text-slate-800 mb-2">Progress History</h3>
              <ul className="space-y-2 text-xs">
                {(selectedWork.progress_logs || []).map((log) => (
                  <li
                    key={log.id}
                    className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 flex justify-between items-start gap-2"
                  >
                    <div>
                      <strong>
                        {log.status}
                      </strong>{' '}
                      — {log.remarks}
                      <span className="text-slate-400 ml-2">by {log.updated_by}</span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-slate-400">{log.created_at.slice(0, 10)}</span>
                      <button
                        type="button"
                        onClick={() => handleDeleteProgressLog(log.id)}
                        title="Delete progress entry"
                        aria-label="Delete progress entry"
                        className="p-1 rounded text-rose-600 hover:bg-rose-50 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </NativeDialog>
    </div>
  );
}
