import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Eye, RotateCcw, Search, SlidersHorizontal, Trash2, TrendingUp, Upload } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { rpc } from '../services/api';
import type { Attachment, WorkItem, WorkStatus } from '../types/portal';
import { NativeDialog } from './NativeDialog';

interface WorkProgressPageProps {
  initialSchemeId?: string;
  initialBlockId?: string;
  initialGpId?: string;
  initialStatus?: string;
}

export function WorkProgressPage({
  initialSchemeId = '',
  initialBlockId = '',
  initialGpId = '',
  initialStatus = '',
}: WorkProgressPageProps) {
  const { schemes, blocks, gramPanchayats, hasRole, lang } = useAuth();

  const [schemeFilter, setSchemeFilter] = useState(initialSchemeId);
  const [blockFilter, setBlockFilter] = useState(initialBlockId);
  const [gpFilter, setGpFilter] = useState(initialGpId);
  const [statusFilter, setStatusFilter] = useState(initialStatus);
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [minProgress, setMinProgress] = useState('');
  const [search, setSearch] = useState('');
  const [showMoreFilters, setShowMoreFilters] = useState(false);

  const [works, setWorks] = useState<WorkItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedWork, setSelectedWork] = useState<WorkItem | null>(null);
  const [newStatus, setNewStatus] = useState<WorkStatus>('Ongoing');
  const [newPct, setNewPct] = useState(0);
  const [newRemarks, setNewRemarks] = useState('');
  const [updating, setUpdating] = useState(false);

  const fetchWorks = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const list = await rpc<WorkItem[]>('listWorks', {
        scheme_id: schemeFilter || undefined,
        block_id: blockFilter || undefined,
        gram_panchayat_id: gpFilter || undefined,
        status: statusFilter || undefined,
        date_from: dateFrom || undefined,
        date_to: dateTo || undefined,
        min_progress: minProgress || undefined,
        search: search || undefined,
      });
      setWorks(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load works');
    } finally {
      setLoading(false);
    }
  }, [schemeFilter, blockFilter, gpFilter, statusFilter, dateFrom, dateTo, minProgress, search]);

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
  };

  const handleUpdateProgress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedWork) return;
    setUpdating(true);
    try {
      const updated = await rpc<WorkItem>('updateWorkProgress', {
        work_id: selectedWork.id,
        status: newStatus,
        progress_percent: newStatus === 'Completed' ? 100 : newPct,
        remarks: newRemarks,
      });
      setSelectedWork(updated);
      setNewRemarks('');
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
    await rpc('deleteWork', { id });
    await fetchWorks();
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-slate-900">Work Progress &amp; Tracking</h2>
        <p className="text-sm text-slate-500">
          Search works across schemes, update progress percentages, upload site photographs, and review progress history.
        </p>
      </div>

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
                    {blockMap.get(w.block_id)} / {gpMap.get(w.gram_panchayat_id)}
                  </td>
                  <td data-label="Work Title">
                    <div className="font-medium text-slate-900">{w.work_title}</div>
                    {(w.responses?.village_name || w.responses?.work_site) && (
                      <div className="text-xs text-slate-500 mt-0.5">
                        {[
                          w.responses?.village_name ? `ग्राम: ${String(w.responses.village_name)}` : '',
                          w.responses?.work_site ? `स्थल: ${String(w.responses.work_site)}` : '',
                        ]
                          .filter(Boolean)
                          .join(' • ')}
                      </div>
                    )}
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
                  {selectedWork.status}
                </strong>
              </div>
              {Boolean(selectedWork.responses?.village_name) && (
                <div>
                  <span className="text-slate-500 block">ग्राम का नाम</span>
                  <strong>{String(selectedWork.responses.village_name)}</strong>
                </div>
              )}
              {Boolean(selectedWork.responses?.work_site) && (
                <div>
                  <span className="text-slate-500 block">कार्य स्थल</span>
                  <strong>{String(selectedWork.responses.work_site)}</strong>
                </div>
              )}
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
                    <a
                      key={att.id}
                      href={att.url}
                      target="_blank"
                      rel="noreferrer"
                      className="border border-slate-200 rounded-lg p-2 block hover:border-blue-400"
                    >
                      <img src={att.url} alt={att.file_name} className="w-full h-24 object-cover rounded" />
                      <div className="text-[11px] font-medium text-blue-700 truncate mt-1">
                        {att.file_name}
                      </div>
                      <div className="text-[10px] text-slate-400">
                        {att.uploaded_at.slice(0, 10)} • {att.uploaded_by}
                      </div>
                    </a>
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
                    className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 flex justify-between gap-2"
                  >
                    <div>
                      <strong>
                        {log.status}
                      </strong>{' '}
                      — {log.remarks}
                      <span className="text-slate-400 ml-2">by {log.updated_by}</span>
                    </div>
                    <span className="text-slate-400 shrink-0">{log.created_at.slice(0, 10)}</span>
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
