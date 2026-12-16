import React, { useState } from 'react';
import { Plus, Upload } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { rpc } from '../services/api';

export function MasterDataPage() {
  const { blocks, gramPanchayats, refreshBootstrap } = useAuth();
  const [blockNameEn, setBlockNameEn] = useState('');
  const [blockNameHi, setBlockNameHi] = useState('');
  const [blockCode, setBlockCode] = useState('');

  const [gpBlockId, setGpBlockId] = useState(blocks[0]?.id || '');
  const [gpNameEn, setGpNameEn] = useState('');
  const [gpNameHi, setGpNameHi] = useState('');
  const [gpLgd, setGpLgd] = useState('');

  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const handleAddBlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setStatusMsg('');
    try {
      await rpc('saveBlock', {
        code: blockCode,
        name_en: blockNameEn,
        name_hi: blockNameHi || blockNameEn,
      });
      setBlockCode('');
      setBlockNameEn('');
      setBlockNameHi('');
      await refreshBootstrap();
      setStatusMsg('Development Block added successfully.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to add block');
    }
  };

  const handleAddGp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setStatusMsg('');
    try {
      await rpc('saveGramPanchayat', {
        block_id: gpBlockId,
        name_en: gpNameEn,
        name_hi: gpNameHi || gpNameEn,
        lgd_code: gpLgd,
      });
      setGpNameEn('');
      setGpNameHi('');
      setGpLgd('');
      await refreshBootstrap();
      setStatusMsg('Gram Panchayat added successfully.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to add Gram Panchayat');
    }
  };

  const handleCsvImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg('');
    setStatusMsg('');
    try {
      const text = await file.text();
      const lines = text.split(/\r?\n/).filter((l) => l.trim());
      const rows = lines.slice(1).map((line) => {
        const [block_name, name_en, name_hi, lgd_code] = line.split(',').map((s) => s?.trim() || '');
        return { block_name, name_en, name_hi, lgd_code };
      });
      const res = await rpc<{ added: number }>('importGramPanchayats', { rows });
      await refreshBootstrap();
      setStatusMsg(`Imported ${res.added} Gram Panchayat(s) from CSV.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'CSV import failed');
    }
    e.target.value = '';
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900">Geographic Master Data</h2>
        <p className="text-sm text-slate-500">
          District Dakshin Bastar Dantewada → Development Blocks → Gram Panchayats
        </p>
      </div>

      {statusMsg && (
        <div role="status" className="p-3 rounded-lg bg-emerald-50 border border-emerald-300 text-emerald-800 text-sm">
          {statusMsg}
        </div>
      )}
      {errorMsg && (
        <div role="alert" className="p-3 rounded-lg bg-red-50 border border-red-300 text-red-800 text-sm">
          {errorMsg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Blocks */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 space-y-4">
          <h3 className="text-base font-bold text-slate-800">
            Development Blocks ({blocks.length})
          </h3>

          <form onSubmit={handleAddBlock} className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <input
              type="text"
              required
              placeholder="Code (e.g. DTW)"
              value={blockCode}
              onChange={(e) => setBlockCode(e.target.value)}
              className="portal-input text-sm"
            />
            <input
              type="text"
              required
              placeholder="Block Name (EN)"
              value={blockNameEn}
              onChange={(e) => setBlockNameEn(e.target.value)}
              className="portal-input text-sm"
            />
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="नाम (HI)"
                value={blockNameHi}
                onChange={(e) => setBlockNameHi(e.target.value)}
                className="portal-input text-sm"
              />
              <button
                type="submit"
                className="px-3 rounded-lg bg-blue-700 text-white text-sm font-semibold shrink-0 cursor-pointer"
                title="Add Block"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </form>

          <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg">
            {blocks.map((b) => (
              <div key={b.id} className="px-3.5 py-2.5 flex items-center justify-between text-sm">
                <div>
                  <span className="font-bold text-slate-800">{b.name_en}</span>
                  <span className="text-slate-500 ml-2">({b.name_hi})</span>
                </div>
                <span className="text-xs font-mono bg-slate-100 px-2 py-0.5 rounded">{b.code}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Gram Panchayats */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-bold text-slate-800">
              Gram Panchayats ({gramPanchayats.length})
            </h3>
            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              Import CSV (block_name,name_en,name_hi,lgd_code)
              <input type="file" accept=".csv" onChange={handleCsvImport} className="visually-hidden" />
            </label>
          </div>

          <form onSubmit={handleAddGp} className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <select
              value={gpBlockId}
              onChange={(e) => setGpBlockId(e.target.value)}
              className="portal-select text-sm"
            >
              {blocks.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name_en}
                </option>
              ))}
            </select>
            <input
              type="text"
              required
              placeholder="GP Name (EN)"
              value={gpNameEn}
              onChange={(e) => setGpNameEn(e.target.value)}
              className="portal-input text-sm"
            />
            <input
              type="text"
              placeholder="ग्राम पंचायत (HI)"
              value={gpNameHi}
              onChange={(e) => setGpNameHi(e.target.value)}
              className="portal-input text-sm"
            />
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="LGD Code"
                value={gpLgd}
                onChange={(e) => setGpLgd(e.target.value)}
                className="portal-input text-sm"
              />
              <button
                type="submit"
                className="px-4 rounded-lg bg-blue-700 text-white text-sm font-semibold shrink-0 cursor-pointer"
              >
                Add
              </button>
            </div>
          </form>

          <div className="max-h-72 overflow-y-auto divide-y divide-slate-200 border border-slate-200 rounded-lg">
            {gramPanchayats.map((gp) => {
              const b = blocks.find((x) => x.id === gp.block_id);
              return (
                <div key={gp.id} className="px-3.5 py-2 flex items-center justify-between text-sm">
                  <div>
                    <span className="font-semibold text-slate-800">{gp.name_en}</span>
                    <span className="text-slate-500 text-xs ml-2">({gp.name_hi})</span>
                  </div>
                  <span className="text-xs text-slate-500">{b?.name_en}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
