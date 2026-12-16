import React, { useState } from 'react';
import { Save } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getAppsScriptUrl, rpc } from '../services/api';
import { MasterDataPage } from './MasterDataPage';
import { ActivityLogsPage } from './ActivityLogsPage';

export function SettingsPage() {
  const { settings, refreshBootstrap } = useAuth();
  const [tab, setTab] = useState<'general' | 'master' | 'logs'>('general');
  const [portalName, setPortalName] = useState(
    settings.portal_name ||
      'Zila Panchayat Dantewada – Scheme-wise Data Collection & Work Progress Monitoring Portal'
  );
  const [scriptUrl, setScriptUrl] = useState(getAppsScriptUrl());
  const [msg, setMsg] = useState('');

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await rpc('saveSettings', { portal_name: portalName, apps_script_url: scriptUrl });
    await refreshBootstrap();
    setMsg('Settings saved successfully.');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        <button
          type="button"
          onClick={() => setTab('general')}
          className={`px-4 py-2 rounded-lg text-sm font-semibold cursor-pointer ${
            tab === 'general' ? 'bg-blue-700 text-white' : 'bg-white border border-slate-300 text-slate-700'
          }`}
        >
          Backend &amp; Portal Settings
        </button>
        <button
          type="button"
          onClick={() => setTab('master')}
          className={`px-4 py-2 rounded-lg text-sm font-semibold cursor-pointer ${
            tab === 'master' ? 'bg-blue-700 text-white' : 'bg-white border border-slate-300 text-slate-700'
          }`}
        >
          Master Data (Blocks &amp; GPs)
        </button>
        <button
          type="button"
          onClick={() => setTab('logs')}
          className={`px-4 py-2 rounded-lg text-sm font-semibold cursor-pointer ${
            tab === 'logs' ? 'bg-blue-700 text-white' : 'bg-white border border-slate-300 text-slate-700'
          }`}
        >
          Audit Logs
        </button>
      </div>

      {tab === 'general' && (
        <div className="max-w-2xl space-y-4">
          {msg && (
            <div role="status" className="p-3 rounded-lg bg-emerald-50 border border-emerald-300 text-emerald-800 text-sm">
              {msg}
            </div>
          )}
          <form onSubmit={handleSave} className="bg-white p-5 rounded-xl border border-slate-200 space-y-4">
            <div>
              <label htmlFor="s-name" className="block text-sm font-semibold text-slate-700 mb-1">
                Portal Title
              </label>
              <input
                id="s-name"
                type="text"
                value={portalName}
                onChange={(e) => setPortalName(e.target.value)}
                className="portal-input"
              />
            </div>
            <div>
              <label htmlFor="s-url" className="block text-sm font-semibold text-slate-700 mb-1">
                Google Apps Script Web App URL
              </label>
              <input
                id="s-url"
                type="url"
                value={scriptUrl}
                onChange={(e) => setScriptUrl(e.target.value)}
                placeholder="https://script.google.com/macros/s/.../exec"
                className="portal-input"
              />
              <p className="text-xs text-slate-500 mt-1">
                Leave blank to use the local Express server (/api/rpc). Deploy{' '}
                <code>apps-script/Code.gs</code> as a Web App and paste its URL here for Google Sheets &amp; Drive.
              </p>
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer"
            >
              <Save className="w-4 h-4" /> Save Settings
            </button>
          </form>
        </div>
      )}

      {tab === 'master' && <MasterDataPage />}
      {tab === 'logs' && <ActivityLogsPage />}
    </div>
  );
}
