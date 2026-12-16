import React, { useEffect, useState } from 'react';
import { Plus, UserCheck, UserX } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { rpc } from '../services/api';
import type { RoleId, User } from '../types/portal';
import { NativeDialog } from './NativeDialog';

export function UsersPage() {
  const { roles, blocks, gramPanchayats, lang } = useAuth();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);

  const [editId, setEditId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [userId, setUserId] = useState('');
  const [password, setPassword] = useState('');
  const [roleId, setRoleId] = useState<RoleId>('gp_user');
  const [blockId, setBlockId] = useState<string>('');
  const [gpId, setGpId] = useState<string>('');

  const loadUsers = async () => {
    setLoading(true);
    try {
      setUsers(await rpc<User[]>('listUsers'));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load users');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const openNew = () => {
    setEditId(null);
    setName('');
    setUserId('');
    setPassword('');
    setRoleId('block_user');
    setBlockId(blocks[0]?.id || '');
    setGpId('');
    setModalOpen(true);
  };

  const openEdit = (u: User) => {
    setEditId(u.id);
    setName(u.name);
    setUserId(u.user_id);
    setPassword('');
    setRoleId(u.role_id);
    setBlockId(u.block_id || '');
    setGpId(u.gram_panchayat_id || '');
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await rpc('saveUser', {
        id: editId,
        name,
        user_id: userId,
        password: password || undefined,
        role_id: roleId,
        block_id: roleId === 'district_admin' ? null : blockId || null,
        gram_panchayat_id: roleId === 'gp_user' ? gpId || null : null,
      });
      setModalOpen(false);
      await loadUsers();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save user');
    }
  };

  const toggleActive = async (u: User) => {
    await rpc('saveUser', { id: u.id, is_active: !u.is_active });
    await loadUsers();
  };

  const filteredGPs = blockId
    ? gramPanchayats.filter((g) => g.block_id === blockId)
    : gramPanchayats;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">User Management</h2>
          <p className="text-sm text-slate-500">
            Manage District Administrators, Block-level Users, and Gram Panchayat-level Users.
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Create User
        </button>
      </div>

      {error && (
        <div role="alert" className="p-3 rounded-lg bg-red-50 border border-red-300 text-red-800 text-sm">
          {error}
        </div>
      )}

      {loading ? (
        <div className="p-8 bg-white rounded-xl border border-slate-200 text-center text-slate-600">
          Loading users...
        </div>
      ) : (
        <div tabIndex={0} role="region" aria-label="Users List" className="table-wrapper">
          <table className="portal-table stack-mobile">
            <thead>
              <tr>
                <th>ID</th>
                <th>Name</th>
                <th>User ID</th>
                <th>Password</th>
                <th>Role</th>
                <th>Block / GP</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => {
                const r = roles.find((x) => x.id === u.role_id);
                const b = blocks.find((x) => x.id === u.block_id);
                const gp = gramPanchayats.find((x) => x.id === u.gram_panchayat_id);
                return (
                  <tr key={u.id}>
                    <th>{u.id}</th>
                    <td data-label="Name">{u.name}</td>
                    <td data-label="User ID">{u.user_id}</td>
                    <td data-label="Password">
                      {u.visible_password ? (
                        <code className="px-2 py-0.5 rounded bg-slate-100 border border-slate-200 font-mono text-xs text-slate-800">
                          {u.visible_password}
                        </code>
                      ) : (
                        <span className="text-xs text-slate-400">—</span>
                      )}
                    </td>
                    <td data-label="Role">{lang === 'hi' ? r?.label_hi : r?.label_en}</td>
                    <td data-label="Block / GP">
                      {u.role_id === 'district_admin'
                        ? 'All Blocks & GPs'
                        : `${b?.name_en || '-'}${gp ? ` / ${gp.name_en}` : ''}`}
                    </td>
                    <td data-label="Status">
                      <span
                        className={`inline-flex px-2 py-0.5 rounded-full text-xs font-semibold ${
                          u.is_active ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'
                        }`}
                      >
                        {u.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td data-label="Actions">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEdit(u)}
                          className="text-xs font-semibold text-blue-700 hover:underline cursor-pointer"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleActive(u)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 cursor-pointer"
                        >
                          {u.is_active ? (
                            <>
                              <UserX className="w-3.5 h-3.5 text-red-600" /> Deactivate
                            </>
                          ) : (
                            <>
                              <UserCheck className="w-3.5 h-3.5 text-emerald-600" /> Activate
                            </>
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <NativeDialog
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editId ? 'Edit User' : 'Create New User'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label htmlFor="u-name" className="block text-sm font-semibold text-slate-700 mb-1">
              Full Name *
            </label>
            <input
              id="u-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="portal-input"
            />
          </div>
          <div>
            <label htmlFor="u-userid" className="block text-sm font-semibold text-slate-700 mb-1">
              User ID *
            </label>
            <input
              id="u-userid"
              type="text"
              required
              value={userId}
              onChange={(e) => setUserId(e.target.value)}
              className="portal-input"
            />
          </div>
          <div>
            <label htmlFor="u-pass" className="block text-sm font-semibold text-slate-700 mb-1">
              {editId ? 'New Password (optional)' : 'Password *'}
            </label>
            <input
              id="u-pass"
              type="password"
              required={!editId}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="portal-input"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="u-role" className="block text-sm font-semibold text-slate-700 mb-1">
                Role *
              </label>
              <select
                id="u-role"
                value={roleId}
                onChange={(e) => setRoleId(e.target.value as RoleId)}
                className="portal-select"
              >
                {roles.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.label_en}
                  </option>
                ))}
              </select>
            </div>
            {roleId !== 'district_admin' && (
              <div>
                <label htmlFor="u-block" className="block text-sm font-semibold text-slate-700 mb-1">
                  Assigned Block *
                </label>
                <select
                  id="u-block"
                  required
                  value={blockId}
                  onChange={(e) => {
                    setBlockId(e.target.value);
                    setGpId('');
                  }}
                  className="portal-select"
                >
                  <option value="">-- Select Block --</option>
                  {blocks.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name_en}
                    </option>
                  ))}
                </select>
              </div>
            )}
            {roleId === 'gp_user' && (
              <div>
                <label htmlFor="u-gp" className="block text-sm font-semibold text-slate-700 mb-1">
                  Assigned GP *
                </label>
                <select
                  id="u-gp"
                  required
                  value={gpId}
                  onChange={(e) => setGpId(e.target.value)}
                  className="portal-select"
                >
                  <option value="">-- Select GP --</option>
                  {filteredGPs.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name_en}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-semibold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-lg bg-blue-700 text-white text-sm font-semibold cursor-pointer"
            >
              Save User
            </button>
          </div>
        </form>
      </NativeDialog>
    </div>
  );
}
