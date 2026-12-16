import { useEffect, useState } from 'react';
import { rpc } from '../services/api';
import type { ActivityLog } from '../types/portal';

export function ActivityLogsPage() {
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    rpc<ActivityLog[]>('listActivityLogs')
      .then(setLogs)
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load logs'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-slate-900">Activity Logs & Audit Trail</h2>
        <p className="text-sm text-slate-500">
          Tracks logins, record creation, updates, submissions, verifications, returns, and user changes.
        </p>
      </div>

      {error && (
        <div role="alert" className="p-3 rounded-lg bg-red-50 border border-red-300 text-red-800 text-sm">
          {error}
        </div>
      )}

      {loading ? (
        <div className="p-8 bg-white rounded-xl border border-slate-200 text-center text-slate-600">
          Loading activity logs...
        </div>
      ) : logs.length === 0 ? (
        <div className="p-8 bg-white rounded-xl border border-slate-200 text-center text-slate-500 text-sm">
          No activity recorded yet.
        </div>
      ) : (
        <div tabIndex={0} role="region" aria-label="Activity Logs" className="table-wrapper">
          <table className="portal-table stack-mobile">
            <thead>
              <tr>
                <th>Timestamp</th>
                <th>User</th>
                <th>Role</th>
                <th>Action</th>
                <th>Entity</th>
                <th>Details</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((l) => (
                <tr key={l.id}>
                  <th>{new Date(l.created_at).toLocaleString()}</th>
                  <td data-label="User">{l.user_name}</td>
                  <td data-label="Role">{l.user_role}</td>
                  <td data-label="Action">
                    <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-800 font-mono text-xs font-semibold">
                      {l.action}
                    </span>
                  </td>
                  <td data-label="Entity">
                    {l.entity_type}: {l.entity_id}
                  </td>
                  <td data-label="Details">{l.details}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
