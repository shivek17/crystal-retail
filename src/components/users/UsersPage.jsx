import { useState, useEffect, useMemo } from 'react';
import { api } from '../../services/api';

// ─── Role config ──────────────────────────────────────────────────────────────
const ROLES = {
  admin:       { label: 'Admin',       cls: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' },
  sales:       { label: 'Sales',       cls: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400' },
  coordinator: { label: 'Coordinator', cls: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400' },
  dispatcher:  { label: 'Dispatcher',  cls: 'bg-violet-100 text-violet-700 dark:bg-violet-900/30 dark:text-violet-400' },
  fitter:      { label: 'Fitter',      cls: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400' },
};
const ROLE_OPTIONS = ['sales', 'coordinator', 'fitter', 'dispatcher', 'admin'];

function RoleBadge({ role }) {
  const cfg = ROLES[role] ?? { label: role, cls: 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-400' };
  return <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${cfg.cls}`}>{cfg.label}</span>;
}

function initials(name) {
  if (!name) return '?';
  const p = name.trim().split(' ');
  return (p[0][0] + (p[1]?.[0] ?? '')).toUpperCase();
}

const AVATAR_BG = ['bg-blue-600', 'bg-emerald-600', 'bg-violet-600', 'bg-orange-600', 'bg-rose-600', 'bg-cyan-600'];
function avatarBg(name) { return AVATAR_BG[(name?.charCodeAt(0) ?? 0) % AVATAR_BG.length]; }

// ─── Create / Edit User Modal ─────────────────────────────────────────────────
function UserModal({ editUser, onSave, onClose }) {
  const isEdit = !!editUser;
  const [form, setForm] = useState(
    isEdit
      ? { name: editUser.name, phone: editUser.phone ?? '', password: '' }
      : { name: '', email: '', phone: '', password: '', role: 'fitter' }
  );
  const [saving, setSaving] = useState(false);
  const [error,  setError]  = useState('');
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  async function handleSave() {
    setError('');
    if (!form.name.trim())              { setError('Name is required.'); return; }
    if (!isEdit && !form.email.trim())  { setError('Email is required.'); return; }
    if (!isEdit && form.password.length < 6) { setError('Password must be at least 6 characters.'); return; }

    setSaving(true);
    try {
      if (isEdit) {
        const payload = { name: form.name, phone: form.phone || null };
        if (form.password) payload.password = form.password;
        await api.updateUser(editUser.id, payload);
      } else {
        await api.createUser({ name: form.name, email: form.email, phone: form.phone || null, password: form.password, role: form.role });
      }
      onSave();
    } catch (e) {
      setError(e.message || 'Failed to save user.');
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm px-4">
      <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">

        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-700 flex items-center justify-between">
          <h3 className="text-base font-bold text-slate-800 dark:text-white">{isEdit ? 'Edit User' : 'Create New User'}</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 cursor-pointer">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>

        {/* Form */}
        <div className="px-6 py-5 space-y-4">
          {error && <p className="text-xs font-semibold text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 px-3 py-2 rounded-lg">{error}</p>}

          <Field label="Full Name *">
            <input value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="e.g. Ramesh Kumar"
              className={inputCls} />
          </Field>

          {!isEdit && (
            <Field label="Email Address *">
              <input type="email" value={form.email} onChange={(e) => set('email', e.target.value)} placeholder="user@crystalfurniture.in"
                className={inputCls} />
            </Field>
          )}

          <Field label="Phone Number">
            <input value={form.phone} onChange={(e) => set('phone', e.target.value)} placeholder="10-digit mobile number"
              className={inputCls} />
          </Field>

          <Field label={isEdit ? 'New Password (leave blank to keep current)' : 'Password *'}>
            <input type="password" value={form.password} onChange={(e) => set('password', e.target.value)}
              placeholder={isEdit ? 'Enter new password to change' : 'Minimum 6 characters'}
              className={inputCls} />
          </Field>

          {!isEdit && (
            <Field label="Role *">
              <select value={form.role} onChange={(e) => set('role', e.target.value)} className={inputCls + ' cursor-pointer'}>
                {ROLE_OPTIONS.map((r) => (
                  <option key={r} value={r}>{ROLES[r]?.label ?? r}</option>
                ))}
              </select>
            </Field>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 pb-5 flex items-center gap-3">
          <button onClick={handleSave} disabled={saving}
            className="flex-1 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 dark:disabled:bg-slate-700 disabled:cursor-not-allowed text-white font-semibold text-sm transition-colors cursor-pointer flex items-center justify-center gap-2">
            {saving && <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />}
            {saving ? 'Saving…' : isEdit ? 'Save Changes' : 'Create User'}
          </button>
          <button onClick={onClose} className="px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-400 font-semibold text-sm hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors cursor-pointer">
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}

const inputCls = 'w-full px-3 py-2.5 border border-slate-200 dark:border-slate-600 rounded-lg text-sm text-slate-800 dark:text-white bg-white dark:bg-slate-700 placeholder-slate-400 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-50 dark:focus:ring-blue-900 transition-colors';

function Field({ label, children }) {
  return (
    <div>
      <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">{label}</label>
      {children}
    </div>
  );
}

// ─── Confirm deactivate dialog ────────────────────────────────────────────────
function ConfirmDialog({ user, onConfirm, onClose }) {
  const [loading, setLoading] = useState(false);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm px-4">
      <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl w-full max-w-sm p-6 text-center">
        <div className="w-12 h-12 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center mx-auto mb-4">
          <svg className="w-6 h-6 text-red-600 dark:text-red-400" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
        </div>
        <h3 className="text-base font-bold text-slate-800 dark:text-white">Deactivate {user.name}?</h3>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1.5">They will not be able to log in. You can reactivate them later.</p>
        <div className="flex gap-3 mt-5">
          <button onClick={async () => { setLoading(true); await onConfirm(); }}
            disabled={loading}
            className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white font-semibold text-sm cursor-pointer transition-colors">
            {loading ? 'Deactivating…' : 'Deactivate'}
          </button>
          <button onClick={onClose} className="flex-1 py-2.5 rounded-xl border border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-400 font-semibold text-sm hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer transition-colors">
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────
const FILTER_ROLES = ['all', 'coordinator', 'fitter', 'sales', 'dispatcher', 'admin'];

export function UsersPage() {
  const [users,       setUsers]       = useState([]);
  const [loading,     setLoading]     = useState(true);
  const [error,       setError]       = useState('');
  const [filterRole,  setFilterRole]  = useState('all');
  const [search,      setSearch]      = useState('');
  const [showCreate,  setShowCreate]  = useState(false);
  const [editUser,    setEditUser]    = useState(null);
  const [deactivate,  setDeactivate]  = useState(null);
  const [toggling,    setToggling]    = useState({});

  function loadUsers() {
    setLoading(true); setError('');
    api.getUsers()
      .then((res) => setUsers(Array.isArray(res) ? res : res.data ?? []))
      .catch((e)  => setError(e.message || 'Failed to load users.'))
      .finally(()  => setLoading(false));
  }

  useEffect(() => { loadUsers(); }, []);

  async function handleToggleActive(user) {
    setToggling((t) => ({ ...t, [user.id]: true }));
    try {
      await api.updateUser(user.id, { is_active: !user.is_active });
      setUsers((prev) => prev.map((u) => u.id === user.id ? { ...u, is_active: !u.is_active } : u));
    } catch { /* ignore */ }
    setToggling((t) => ({ ...t, [user.id]: false }));
  }

  async function handleDeactivate() {
    await api.deactivateUser(deactivate.id);
    setDeactivate(null);
    loadUsers();
  }

  const filtered = useMemo(() => {
    let list = users;
    if (filterRole !== 'all') list = list.filter((u) => (u.roles ?? []).includes(filterRole));
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter((u) => u.name?.toLowerCase().includes(q) || u.email?.toLowerCase().includes(q) || u.phone?.includes(q));
    }
    return list;
  }, [users, filterRole, search]);

  const counts = useMemo(() => {
    const c = { all: users.length };
    FILTER_ROLES.slice(1).forEach((r) => { c[r] = users.filter((u) => (u.roles ?? []).includes(r)).length; });
    return c;
  }, [users]);

  return (
    <>
      {showCreate  && <UserModal editUser={null}     onSave={() => { setShowCreate(false); loadUsers(); }} onClose={() => setShowCreate(false)} />}
      {editUser    && <UserModal editUser={editUser} onSave={() => { setEditUser(null);   loadUsers(); }} onClose={() => setEditUser(null)} />}
      {deactivate  && <ConfirmDialog user={deactivate} onConfirm={handleDeactivate} onClose={() => setDeactivate(null)} />}

      <header className="bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 px-4 sm:px-6 py-4 sticky top-0 z-10 shadow-sm flex items-center justify-between gap-3">
        <div>
          <h1 className="text-base font-bold text-slate-800 dark:text-white">Team Members</h1>
          <p className="text-xs text-slate-400 dark:text-slate-500">Create and manage fitter, coordinator, and sales accounts</p>
        </div>
        <button onClick={() => setShowCreate(true)}
          className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors cursor-pointer shadow-sm shrink-0">
          + New User
        </button>
      </header>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-5 space-y-4">

        {error && (
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl px-4 py-3 flex items-center justify-between gap-3">
            <p className="text-sm font-semibold text-red-700 dark:text-red-400">{error}</p>
            <button onClick={loadUsers} className="text-xs font-bold text-red-600 underline cursor-pointer">Retry</button>
          </div>
        )}

        {/* Search + role filter */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35M17 11A6 6 0 105 11a6 6 0 0012 0z" />
            </svg>
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by name, email, or phone…"
              className="w-full pl-9 pr-4 py-2.5 border border-slate-200 dark:border-slate-600 rounded-lg text-sm bg-white dark:bg-slate-700 text-slate-800 dark:text-white placeholder-slate-400 outline-none focus:border-blue-400 transition-colors" />
          </div>
          <div className="flex gap-1.5 flex-wrap">
            {FILTER_ROLES.map((r) => (
              <button key={r} onClick={() => setFilterRole(r)}
                className={`px-3 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer capitalize whitespace-nowrap ${
                  filterRole === r ? 'bg-blue-600 text-white' : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700'
                }`}>
                {r === 'all' ? 'All' : ROLES[r]?.label ?? r}
                {counts[r] > 0 && <span className={`ml-1.5 px-1.5 rounded-full text-[11px] font-bold ${filterRole === r ? 'bg-white/20 text-white' : 'bg-slate-100 dark:bg-slate-700 text-slate-500'}`}>{counts[r]}</span>}
              </button>
            ))}
          </div>
        </div>

        {/* User list */}
        <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
          {loading ? (
            <div className="flex items-center justify-center py-16">
              <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center px-4">
              <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-700 flex items-center justify-center mb-3">
                <svg className="w-6 h-6 text-slate-400" fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
              </div>
              <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">{users.length === 0 ? 'No team members yet' : 'No users match this filter'}</p>
              {users.length === 0 && (
                <button onClick={() => setShowCreate(true)} className="mt-4 px-5 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold cursor-pointer hover:bg-blue-700 transition-colors">
                  Create First User
                </button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-700/50 border-b border-slate-200 dark:border-slate-700">
                    {['User', 'Role', 'Phone', 'Status', 'Joined', 'Actions'].map((h) => (
                      <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((u) => {
                    const role    = (u.roles ?? [])[0] ?? '';
                    const joined  = u.created_at ? new Date(u.created_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';
                    return (
                      <tr key={u.id} className={`border-b border-slate-100 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors ${!u.is_active ? 'opacity-50' : ''}`}>

                        {/* User info */}
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <div className={`w-9 h-9 rounded-xl ${avatarBg(u.name)} flex items-center justify-center text-white text-xs font-bold shrink-0`}>
                              {initials(u.name)}
                            </div>
                            <div className="min-w-0">
                              <p className="font-semibold text-slate-800 dark:text-white truncate">{u.name}</p>
                              <p className="text-xs text-slate-400 dark:text-slate-500 truncate">{u.email}</p>
                            </div>
                          </div>
                        </td>

                        {/* Role */}
                        <td className="px-4 py-3">
                          <RoleBadge role={role} />
                        </td>

                        {/* Phone */}
                        <td className="px-4 py-3 text-slate-600 dark:text-slate-400 text-xs">{u.phone ?? '—'}</td>

                        {/* Status toggle */}
                        <td className="px-4 py-3">
                          <button onClick={() => handleToggleActive(u)} disabled={toggling[u.id]}
                            title={u.is_active ? 'Click to deactivate' : 'Click to activate'}
                            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                              u.is_active
                                ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 hover:bg-green-200'
                                : 'bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-600'
                            }`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${u.is_active ? 'bg-green-500' : 'bg-slate-400'}`} />
                            {toggling[u.id] ? '…' : u.is_active ? 'Active' : 'Inactive'}
                          </button>
                        </td>

                        {/* Joined */}
                        <td className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">{joined}</td>

                        {/* Actions */}
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <button onClick={() => setEditUser(u)} title="Edit"
                              className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors cursor-pointer">
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                              </svg>
                            </button>
                            {u.is_active && (
                              <button onClick={() => setDeactivate(u)} title="Deactivate"
                                className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors cursor-pointer">
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
                                </svg>
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

      </div>
    </>
  );
}