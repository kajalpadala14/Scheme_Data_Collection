import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, FileText, Save, Trash2, Upload } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { rpc } from '../services/api';
import type { Attachment, WorkItem, WorkStatus } from '../types/portal';

interface PendingFile {
  file: File;
  previewUrl: string;
  base64: string;
}

interface DataEntryPageProps {
  initialSchemeId?: string;
  onSaved: () => void;
}

const BASE_STANDARD_RESPONSE_KEYS = [
  'village_name',
  'work_site',
  'admin_sanction_no',
  'admin_sanction_date',
  'admin_sanction_no_date',
  'work_start_date',
  'physical_progress_15_days',
  'delay_reason',
  'required_action_officer',
  'target_completion_date',
  'work_evaluation',
  'work_progress_evaluation_remark',
  'quality_evaluation_remark',
  'final_evaluation_remark',
];

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export function DataEntryPage({ initialSchemeId, onSaved }: DataEntryPageProps) {
  const { user, schemes, blocks, gramPanchayats, monitoringParameters, lang } = useAuth();
  const STANDARD_RESPONSE_KEYS = useMemo(
    () => [...BASE_STANDARD_RESPONSE_KEYS, ...monitoringParameters.map((p) => p.key)],
    [monitoringParameters]
  );

  const lockedBlock = user?.role_id !== 'district_admin' ? user?.block_id || '' : '';
  const lockedGp = user?.role_id === 'gp_user' ? user?.gram_panchayat_id || '' : '';

  const [schemeId, setSchemeId] = useState(initialSchemeId || schemes[0]?.id || 'SCH-01');
  const [blockId, setBlockId] = useState(lockedBlock || blocks[0]?.id || '');
  const [gpId, setGpId] = useState(lockedGp || '');
  const [workTitle, setWorkTitle] = useState('');
  const [status, setStatus] = useState<WorkStatus>('Not Started');
  const [responses, setResponses] = useState<Record<string, string | number | boolean | string[]>>({});
  const [pendingFiles, setPendingFiles] = useState<PendingFile[]>([]);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const activeScheme = useMemo(
    () => schemes.find((s) => s.id === schemeId) || schemes[0],
    [schemes, schemeId]
  );

  useEffect(() => {
    if (activeScheme?.name) {
      setWorkTitle(activeScheme.name);
    }
  }, [activeScheme?.id, activeScheme?.name]);

  const filteredGPs = useMemo(
    () => gramPanchayats.filter((g) => g.block_id === blockId && g.is_active),
    [gramPanchayats, blockId]
  );

  const selectedGp = useMemo(
    () => filteredGPs.find((g) => g.id === gpId) || gramPanchayats.find((g) => g.id === gpId),
    [filteredGPs, gramPanchayats, gpId]
  );

  const availableVillages = selectedGp?.villages || [];

  useEffect(() => {
    if (!lockedGp && gpId && !filteredGPs.some((g) => g.id === gpId)) {
      setGpId('');
      setResponses((prev) => ({ ...prev, village_name: '' }));
    }
  }, [blockId, filteredGPs, gpId, lockedGp]);

  const handleFieldChange = (key: string, value: string | number | boolean | string[]) => {
    setResponses((prev) => ({ ...prev, [key]: value }));
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setErrorMsg('');
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const allowed = ['image/jpeg', 'image/jpg', 'image/png', 'application/pdf'];
    if (!allowed.includes(file.type)) {
      setErrorMsg(`Unsupported file "${file.name}". Allowed: JPG, JPEG, PNG, PDF.`);
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setErrorMsg(`"${file.name}" exceeds 10 MB limit.`);
      return;
    }
    const base64 = await fileToBase64(file);
    const previewUrl = file.type.startsWith('image/') ? URL.createObjectURL(file) : '';
    setPendingFiles([{ file, previewUrl, base64 }]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!schemeId || !blockId || !gpId || !workTitle.trim() || !status) {
      setErrorMsg('Scheme, Block, Gram Panchayat, Work Name, and Work Status are required.');
      return;
    }

    const isDelayReasonRequired =
      String(responses.physical_progress_15_days ?? '') === 'नहीं (No)';

    const requiredResponseChecks: Array<[string, string]> = [
      ['village_name', '4. ग्राम का नाम (Village Name)'],
      ['work_site', '5. कार्य स्थल (Work Place)'],
      ['admin_sanction_no', '6. प्रशासनिक स्वीकृति क्रमांक'],
      ['admin_sanction_date', '7. प्रशासनिक स्वीकृति दिनांक'],
      ['work_start_date', '8. कार्य प्रारंभ करने की तिथि'],
      ['physical_progress_15_days', '10. पिछले 15 दिनों में भौतिक प्रगति (हाँ/नहीं)'],
      ...(isDelayReasonRequired
        ? ([['delay_reason', '11. प्रगति नहीं होने/मंद का सटीक कारण']] as Array<[string, string]>)
        : []),
      ...monitoringParameters.map((p, idx): [string, string] => [
        p.key,
        `${idx + 1}. ${p.label_hi}`,
      ]),
      ['required_action_officer', '12. आवश्यक कार्यवाही/जिम्मेदार अधिकारी'],
      ['target_completion_date', '13. पूर्णता की लक्ष्य तिथि'],
    ];

    for (const [key, label] of requiredResponseChecks) {
      if (!String(responses[key] ?? '').trim()) {
        setErrorMsg(`${label} is required.`);
        return;
      }
    }

    if (activeScheme) {
      for (const f of activeScheme.fields) {
        if (STANDARD_RESPONSE_KEYS.includes(f.field_key)) continue;
        const val = responses[f.field_key];
        const isEmpty = Array.isArray(val)
          ? val.length === 0
          : val === undefined || val === null || String(val).trim() === '';
        if (isEmpty) {
          setErrorMsg(`${f.label_hi || f.label_en} is required.`);
          return;
        }
      }
    }

    if (pendingFiles.length === 0) {
      setErrorMsg('14. फोटोग्राफ (जियोटैग) एवं दस्तावेज़ (Photograph / Document) is required.');
      return;
    }

    setSaving(true);
    try {
      const work = await rpc<WorkItem>('saveWork', {
        scheme_id: schemeId,
        block_id: blockId,
        gram_panchayat_id: gpId,
        work_title: workTitle.trim(),
        work_code: '',
        status,
        progress_percent: status === 'Completed' ? 100 : 0,
        remarks: 'Initial work registration',
        responses: {
          ...responses,
          gp_name: selectedGp?.name_hi || selectedGp?.name_en || '',
        },
      });

      for (const pf of pendingFiles) {
        await rpc<Attachment>('uploadAttachment', {
          work_id: work.id,
          scheme_id: schemeId,
          file_name: pf.file.name,
          file_type: pf.file.type,
          base64_data: pf.base64,
        });
      }

      setSuccessMsg(`Work "${work.work_title}" submitted successfully! (ID: ${work.id})`);
      setWorkTitle(activeScheme?.name || '');
      setResponses({});
      setPendingFiles([]);
      setStatus('Not Started');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to register work');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900">
          {lang === 'hi' ? 'योजना-वार डेटा प्रविष्टि प्रारूप' : 'Scheme-wise Data Entry'}
        </h2>
        <p className="text-sm text-slate-500">
          {lang === 'hi'
            ? 'डेटा प्रविष्टि फॉर्म खोलने के लिए नीचे दी गई योजना का चयन करें।'
            : 'Select a scheme below to open its independent data entry form.'}
        </p>
      </div>

      {/* Scheme Selector Dropdown */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs max-w-xl">
        <label htmlFor="de-scheme" className="block text-sm font-semibold text-slate-700 mb-1.5">
          {lang === 'hi' ? 'योजना चुनें (Select Scheme)' : 'Select Scheme (योजना चुनें)'}{' '}
          <span className="text-red-600">*</span>
        </label>
        <select
          id="de-scheme"
          value={schemeId}
          onChange={(e) => {
            setSchemeId(e.target.value);
            setResponses({});
            setErrorMsg('');
          }}
          className="portal-select"
        >
          {schemes.map((s) => (
            <option key={s.id} value={s.id}>
              {s.code} – {s.name}
            </option>
          ))}
        </select>
      </div>

      {errorMsg && (
        <div role="alert" className="p-4 rounded-xl bg-red-50 border border-red-300 text-red-800 text-sm font-medium">
          {errorMsg}
        </div>
      )}

      {successMsg && (
        <div role="status" className="p-4 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-900 text-sm font-medium flex flex-wrap items-center justify-between gap-3">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            {successMsg}
          </span>
          <button
            type="button"
            onClick={onSaved}
            className="px-3 py-1.5 rounded-lg bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
          >
            View in Work Progress
          </button>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-4 sm:space-y-6">
        <div className="bg-white rounded-xl border border-slate-200 p-3.5 sm:p-5 shadow-xs">
          <h3 className="text-base font-bold text-slate-900 mb-1">
            {activeScheme?.code}: {activeScheme?.name}
          </h3>
          <p className="text-xs text-slate-500 mb-4">{activeScheme?.description}</p>

          <fieldset className="space-y-4">
            <legend className="text-xs font-bold uppercase tracking-wider text-slate-600">
              डेटा प्रविष्टि प्रारूप (Data Entry Format)
            </legend>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label htmlFor="de-block" className="block text-sm font-semibold text-slate-700 mb-1">
                  1. विकासखंड (Block) <span className="text-red-600">*</span>
                </label>
                <select
                  id="de-block"
                  required
                  disabled={Boolean(lockedBlock)}
                  value={blockId}
                  onChange={(e) => setBlockId(e.target.value)}
                  className="portal-select disabled:bg-slate-100"
                >
                  <option value="">-- Select Block --</option>
                  {blocks.map((b) => (
                    <option key={b.id} value={b.id}>
                      {lang === 'hi' ? b.name_hi : b.name_en}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="de-gp" className="block text-sm font-semibold text-slate-700 mb-1">
                  2. ग्राम पंचायत का नाम <span className="text-red-600">*</span>
                </label>
                <select
                  id="de-gp"
                  required
                  disabled={Boolean(lockedGp)}
                  value={gpId}
                  onChange={(e) => {
                    setGpId(e.target.value);
                    handleFieldChange('village_name', '');
                  }}
                  className="portal-select disabled:bg-slate-100"
                >
                  <option value="">-- Select Gram Panchayat --</option>
                  {filteredGPs.map((gp) => (
                    <option key={gp.id} value={gp.id}>
                      {lang === 'hi' ? gp.name_hi : gp.name_en}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="de-title" className="block text-sm font-semibold text-slate-700 mb-1">
                  3. कार्य का नाम <span className="text-red-600">*</span>
                </label>
                <input
                  id="de-title"
                  type="text"
                  required
                  value={workTitle}
                  onChange={(e) => setWorkTitle(e.target.value)}
                  placeholder="कार्य का नाम दर्ज करें"
                  className="portal-input"
                />
              </div>

              <div>
                <label htmlFor="de-village" className="block text-sm font-semibold text-slate-700 mb-1">
                  4. ग्राम का नाम <span className="text-red-600">*</span>
                </label>
                {availableVillages.length > 0 ? (
                  <select
                    id="de-village"
                    required
                    value={String(responses.village_name ?? '')}
                    onChange={(e) => handleFieldChange('village_name', e.target.value)}
                    className="portal-select"
                  >
                    <option value="">-- ग्राम चुनें (Select Village) --</option>
                    {availableVillages.map((v) => (
                      <option key={v.name_hi} value={v.name_hi}>
                        {v.name_hi}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    id="de-village"
                    type="text"
                    required
                    value={String(responses.village_name ?? '')}
                    onChange={(e) => handleFieldChange('village_name', e.target.value)}
                    placeholder="ग्राम का नाम दर्ज करें"
                    className="portal-input"
                  />
                )}
              </div>

              <div>
                <label htmlFor="de-work-place" className="block text-sm font-semibold text-slate-700 mb-1">
                  5. कार्य स्थल <span className="text-red-600">*</span>
                </label>
                <input
                  id="de-work-place"
                  type="text"
                  required
                  value={String(responses.work_site ?? '')}
                  onChange={(e) => handleFieldChange('work_site', e.target.value)}
                  placeholder="कार्य स्थल दर्ज करें"
                  className="portal-input"
                />
              </div>

              <div>
                <label htmlFor="de-sanction-no" className="block text-sm font-semibold text-slate-700 mb-1">
                  6. प्रशासनिक स्वीकृति क्रमांक <span className="text-red-600">*</span>
                </label>
                <input
                  id="de-sanction-no"
                  type="text"
                  required
                  value={String(responses.admin_sanction_no ?? '')}
                  onChange={(e) => handleFieldChange('admin_sanction_no', e.target.value)}
                  placeholder="प्रशासनिक स्वीकृति क्रमांक दर्ज करें"
                  className="portal-input"
                />
              </div>

              <div>
                <label htmlFor="de-sanction-date" className="block text-sm font-semibold text-slate-700 mb-1">
                  7. प्रशासनिक स्वीकृति दिनांक <span className="text-red-600">*</span>
                </label>
                <input
                  id="de-sanction-date"
                  type="date"
                  required
                  value={String(responses.admin_sanction_date ?? '')}
                  onChange={(e) => handleFieldChange('admin_sanction_date', e.target.value)}
                  className="portal-input"
                />
              </div>

              <div>
                <label htmlFor="de-start-date" className="block text-sm font-semibold text-slate-700 mb-1">
                  8. कार्य प्रारंभ करने की तिथि <span className="text-red-600">*</span>
                </label>
                <input
                  id="de-start-date"
                  type="date"
                  required
                  value={String(responses.work_start_date ?? '')}
                  onChange={(e) => handleFieldChange('work_start_date', e.target.value)}
                  className="portal-input"
                />
              </div>

              <div>
                <label htmlFor="de-status" className="block text-sm font-semibold text-slate-700 mb-1">
                  9. कार्य की वर्तमान स्थिति <span className="text-red-600">*</span>
                </label>
                <select
                  id="de-status"
                  required
                  value={status}
                  onChange={(e) => setStatus(e.target.value as WorkStatus)}
                  className="portal-select"
                >
                  <option value="Not Started">अप्रारंभ (Not Started)</option>
                  <option value="Ongoing">प्रगतिरत (Ongoing)</option>
                  <option value="Completed">पूर्ण (Completed)</option>
                  <option value="On Hold">स्थगित / रुका हुआ (On Hold)</option>
                </select>
              </div>

              <div>
                <span className="block text-sm font-semibold text-slate-700 mb-1">
                  10. पिछले 15 दिनों में भौतिक प्रगति (हाँ/नहीं) <span className="text-red-600">*</span>
                </span>
                <div className="flex flex-wrap gap-4 pt-2">
                  {['हाँ (Yes)', 'नहीं (No)'].map((opt) => (
                    <label key={opt} className="inline-flex items-center gap-2 text-sm cursor-pointer">
                      <input
                        type="radio"
                        name="physical_progress_15_days"
                        required
                        checked={String(responses.physical_progress_15_days ?? '') === opt}
                        onChange={() => handleFieldChange('physical_progress_15_days', opt)}
                        className="w-4 h-4 accent-blue-700"
                      />
                      {opt}
                    </label>
                  ))}
                </div>
              </div>

              <div className="md:col-span-2 lg:col-span-3">
                <label htmlFor="de-delay-reason" className="block text-sm font-semibold text-slate-700 mb-1">
                  11. प्रगति नहीं होने/मंद का सटीक कारण{' '}
                  {String(responses.physical_progress_15_days ?? '') === 'नहीं (No)' && (
                    <span className="text-red-600">*</span>
                  )}
                </label>
                <textarea
                  id="de-delay-reason"
                  rows={2}
                  required={String(responses.physical_progress_15_days ?? '') === 'नहीं (No)'}
                  value={String(responses.delay_reason ?? '')}
                  onChange={(e) => handleFieldChange('delay_reason', e.target.value)}
                  placeholder="प्रगति नहीं होने या मंद होने का सटीक कारण लिखें..."
                  className="portal-textarea"
                />
              </div>

              {/* Work Monitoring & Evaluation (All Schemes) */}
              <fieldset className="md:col-span-2 lg:col-span-3 bg-slate-50/70 rounded-xl border border-slate-200 p-3.5 sm:p-4">
                <legend className="text-xs font-bold uppercase tracking-wider text-slate-600 px-2">
                  {lang === 'hi'
                    ? 'कार्य निगरानी एवं मूल्यांकन (Work Monitoring & Evaluation)'
                    : 'Work Monitoring & Evaluation (कार्य निगरानी एवं मूल्यांकन)'}
                </legend>
                <p className="text-xs text-slate-500 mt-1 mb-3">
                  {lang === 'hi'
                    ? 'सभी योजनाओं के लिए कार्य प्रगति, गुणवत्ता एवं अंतिम सत्यापन से संबंधित तीन मूल्यांकन पैरामीटर:'
                    : 'Three evaluation parameters applicable across all schemes:'}
                </p>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {monitoringParameters.map((param, idx) => (
                    <div key={param.key}>
                      <label htmlFor={`de-${param.key}`} className="block text-sm font-semibold text-slate-700 mb-1">
                        {idx + 1}. {lang === 'hi' ? param.label_hi : `${param.label_en} (${param.label_hi})`}{' '}
                        <span className="text-red-600">*</span>
                      </label>
                      <textarea
                        id={`de-${param.key}`}
                        name={param.key}
                        rows={2}
                        required
                        value={String(responses[param.key] ?? '')}
                        onChange={(e) => handleFieldChange(param.key, e.target.value)}
                        placeholder={
                          lang === 'hi'
                            ? 'मूल्यांकन विवरण यहाँ लिखें...'
                            : 'Write evaluation details here...'
                        }
                        className="portal-textarea text-sm bg-white"
                      />
                    </div>
                  ))}
                </div>
              </fieldset>

              <div>
                <label htmlFor="de-action-officer" className="block text-sm font-semibold text-slate-700 mb-1">
                  12. आवश्यक कार्यवाही/जिम्मेदार अधिकारी <span className="text-red-600">*</span>
                </label>
                <input
                  id="de-action-officer"
                  type="text"
                  required
                  value={String(responses.required_action_officer ?? '')}
                  onChange={(e) => handleFieldChange('required_action_officer', e.target.value)}
                  placeholder="आवश्यक कार्यवाही एवं जिम्मेदार अधिकारी"
                  className="portal-input"
                />
              </div>

              <div>
                <label htmlFor="de-target-date" className="block text-sm font-semibold text-slate-700 mb-1">
                  13. पूर्णता की लक्ष्य तिथि <span className="text-red-600">*</span>
                </label>
                <input
                  id="de-target-date"
                  type="date"
                  required
                  value={String(responses.target_completion_date ?? '')}
                  onChange={(e) => handleFieldChange('target_completion_date', e.target.value)}
                  className="portal-input"
                />
              </div>
            </div>
          </fieldset>
        </div>

        {/* Additional Custom Scheme Fields (if any added via Scheme Management) */}
        {activeScheme &&
          activeScheme.fields.some((f) => !STANDARD_RESPONSE_KEYS.includes(f.field_key)) && (
          <fieldset className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
            <legend className="text-xs font-bold uppercase tracking-wider text-slate-600 px-2">
              अतिरिक्त योजना फ़ील्ड ({activeScheme.code})
            </legend>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-3">
              {activeScheme.fields
                .filter((f) => !STANDARD_RESPONSE_KEYS.includes(f.field_key))
                .map((f) => {
                const label =
                  lang === 'hi'
                    ? f.label_hi || f.label_en
                    : f.label_hi
                    ? `${f.label_en} (${f.label_hi})`
                    : f.label_en;
                const val = responses[f.field_key];
                return (
                  <div key={f.id} className={f.field_type === 'textarea' ? 'md:col-span-2' : ''}>
                    <label className="block text-sm font-semibold text-slate-700 mb-1">
                      {label} <span className="text-red-600">*</span>
                    </label>
                    {f.field_type === 'text' && (
                      <input
                        type="text"
                        required
                        value={String(val ?? '')}
                        onChange={(e) => handleFieldChange(f.field_key, e.target.value)}
                        className="portal-input"
                      />
                    )}
                    {f.field_type === 'number' && (
                      <input
                        type="number"
                        inputMode="numeric"
                        required
                        value={String(val ?? '')}
                        onChange={(e) => handleFieldChange(f.field_key, e.target.value)}
                        className="portal-input"
                      />
                    )}
                    {f.field_type === 'date' && (
                      <input
                        type="date"
                        required
                        value={String(val ?? '')}
                        onChange={(e) => handleFieldChange(f.field_key, e.target.value)}
                        className="portal-input"
                      />
                    )}
                    {f.field_type === 'textarea' && (
                      <textarea
                        rows={3}
                        required
                        value={String(val ?? '')}
                        onChange={(e) => handleFieldChange(f.field_key, e.target.value)}
                        className="portal-textarea"
                      />
                    )}
                    {f.field_type === 'select' && (
                      <select
                        required
                        value={String(val ?? '')}
                        onChange={(e) => handleFieldChange(f.field_key, e.target.value)}
                        className="portal-select"
                      >
                        <option value="">-- Select --</option>
                        {f.options.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    )}
                    {f.field_type === 'radio' && (
                      <div className="flex flex-wrap gap-3 pt-1">
                        {f.options.map((opt) => (
                          <label key={opt} className="inline-flex items-center gap-2 text-sm cursor-pointer">
                            <input
                              type="radio"
                              name={f.field_key}
                              required
                              checked={String(val ?? '') === opt}
                              onChange={() => handleFieldChange(f.field_key, opt)}
                              className="w-4 h-4 accent-blue-700"
                            />
                            {opt}
                          </label>
                        ))}
                      </div>
                    )}
                    {f.field_type === 'checkbox' && (
                      <div className="flex flex-wrap gap-3 pt-1">
                        {f.options.map((opt) => {
                          const arr = Array.isArray(val) ? val : [];
                          return (
                            <label key={opt} className="inline-flex items-center gap-2 text-sm cursor-pointer">
                              <input
                                type="checkbox"
                                checked={arr.includes(opt)}
                                onChange={() =>
                                  handleFieldChange(
                                    f.field_key,
                                    arr.includes(opt) ? arr.filter((x) => x !== opt) : [...arr, opt]
                                  )
                                }
                                className="w-4 h-4 accent-blue-700"
                              />
                              {opt}
                            </label>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </fieldset>
        )}

        {/* Photo Upload */}
        <fieldset className="bg-white rounded-xl border border-slate-200 p-3.5 sm:p-5 shadow-xs">
          <legend className="text-xs font-bold uppercase tracking-wider text-slate-600 px-2">
            14. फोटोग्राफ (जियोटैग) एवं दस्तावेज़ <span className="text-red-600">*</span>
          </legend>
          <div className="mt-3 space-y-3">
            <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 rounded-xl p-4 sm:p-5 bg-slate-50 hover:bg-blue-50/40 cursor-pointer text-center">
              <Upload className="w-6 h-6 text-blue-700 mb-1.5" />
              <span className="text-sm font-semibold text-slate-700">
                {lang === 'hi'
                  ? 'कार्य स्थल का 1 जियोटैग फोटोग्राफ (JPG, PNG) या PDF अपलोड करें'
                  : 'Upload 1 geotagged work site photograph (JPG, PNG) or PDF'}
              </span>
              <input
                type="file"
                accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf"
                onChange={handleFileSelect}
                className="visually-hidden"
              />
            </label>

            {pendingFiles.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {pendingFiles.map((pf, idx) => (
                  <div key={idx} className="border border-slate-200 rounded-lg p-2 bg-white">
                    {pf.previewUrl ? (
                      <img src={pf.previewUrl} alt={pf.file.name} className="w-full h-24 object-cover rounded" />
                    ) : (
                      <div className="w-full h-24 bg-slate-100 rounded flex items-center justify-center">
                        <FileText className="w-7 h-7 text-red-600" />
                      </div>
                    )}
                    <div className="flex items-center justify-between mt-1.5">
                      <span className="text-xs truncate">{pf.file.name}</span>
                      <button
                        type="button"
                        onClick={() => setPendingFiles((prev) => prev.filter((_, i) => i !== idx))}
                        className="p-1 text-red-600 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </fieldset>

        {errorMsg && (
          <div role="alert" className="p-4 rounded-xl bg-red-50 border border-red-300 text-red-800 text-sm font-medium">
            {errorMsg}
          </div>
        )}

        {successMsg && (
          <div role="status" className="p-4 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-900 text-sm font-medium flex flex-wrap items-center justify-between gap-3">
            <span className="flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              {successMsg}
            </span>
            <button
              type="button"
              onClick={onSaved}
              className="px-3 py-1.5 rounded-lg bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
            >
              View in Work Progress
            </button>
          </div>
        )}

        <div className="flex justify-end pt-1">
          <button
            type="submit"
            disabled={saving}
            className="w-full sm:w-auto min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl sm:rounded-lg bg-blue-700 hover:bg-blue-800 text-white font-semibold text-sm shadow-sm cursor-pointer disabled:opacity-60"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Registering Work...' : 'Register & Save Work'}
          </button>
        </div>
      </form>
    </div>
  );
}
