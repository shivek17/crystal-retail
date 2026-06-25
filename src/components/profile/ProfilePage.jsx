import { useState } from 'react';
import { api } from '../../services/api';

// Avatar color based on first letter of name
const AVATAR_COLORS = [
  'from-blue-500 to-blue-700',
  'from-violet-500 to-violet-700',
  'from-emerald-500 to-emerald-700',
  'from-orange-500 to-orange-700',
  'from-rose-500 to-rose-700',
  'from-cyan-500 to-cyan-700',
];
function avatarColor(name) {
  return AVATAR_COLORS[(name?.charCodeAt(0) ?? 0) % AVATAR_COLORS.length];
}
function initials(name) {
  if (!name) return '?';
  const p = name.trim().split(' ');
  return p.length === 1
    ? p[0][0].toUpperCase()
    : (p[0][0] + p[p.length - 1][0]).toUpperCase();
}
const ROLE_BADGE = {
  admin:      { label: 'Administrator',    cls: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' },
  sales:      { label: 'Sales Executive',  cls: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400' },
  dispatcher: { label: 'Dispatcher',       cls: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400' },
};

// Reusable password input with show/hide toggle
function PwdInput({ label, value, onChange, placeholder = '••••••••' }) {
  const [show, setShow] = useState(false);
  return (
    <div>
      <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
        {label}
      </label>
      <div className="relative">
        <input
          type={show ? 'text' : 'password'}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          className="w-full px-3 pr-10 py-2.5 border border-slate-200 dark:border-slate-600 rounded-lg text-sm text-slate-800 dark:text-white bg-white dark:bg-slate-700 placeholder-slate-400 dark:placeholder-slate-500 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-50 dark:focus:ring-blue-900 transition-colors"
        />
        <button
          type="button"
          onClick={() => setShow((v) => !v)}
          tabIndex={-1}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors cursor-pointer"
        >
          {show ? (
            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={1.75} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
            </svg>
          ) : (
            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={1.75} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
            </svg>
          )}
        </button>
      </div>
    </div>
  );
}

// Info row used inside the account details card
function InfoRow({ label, value }) {
  return (
    <div className="flex items-center justify-between py-2.5 border-b border-slate-100 dark:border-slate-700 last:border-0">
      <span className="text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wide">{label}</span>
      <span className="text-sm font-medium text-slate-700 dark:text-slate-200">{value || '—'}</span>
    </div>
  );
}

export function ProfilePage({ user }) {
  const [pwd, setPwd]       = useState({ current: '', next: '', confirm: '' });
  const [pwdLoading, setPwdLoading] = useState(false);
  const [pwdError,   setPwdError]   = useState('');
  const [pwdSuccess, setPwdSuccess] = useState('');

  const roles = user?.roles ?? [];

  async function handlePasswordChange(e) {
    e.preventDefault();
    setPwdError('');
    setPwdSuccess('');

    if (pwd.next.length < 6) {
      setPwdError('New password must be at least 6 characters.');
      return;
    }
    if (pwd.next !== pwd.confirm) {
      setPwdError('New password and confirm password do not match.');
      return;
    }

    setPwdLoading(true);
    try {
      await api.changePassword({
        current_password:      pwd.current,
        password:              pwd.next,
        password_confirmation: pwd.confirm,
      });
      setPwdSuccess('Password updated successfully!');
      setPwd({ current: '', next: '', confirm: '' });
    } catch (err) {
      setPwdError(err.message || 'Failed to update password.');
    } finally {
      setPwdLoading(false);
    }
  }

  const memberSince = user?.created_at
    ? new Date(user.created_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
    : null;

  return (
    <>
      {/* Page header */}
      <header className="bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 px-4 sm:px-6 py-4 sticky top-0 z-10 shadow-sm">
        <h1 className="text-base font-bold text-slate-800 dark:text-white">My Profile</h1>
        <p className="text-xs text-slate-400 dark:text-slate-500">Manage your account and security settings</p>
      </header>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-4 sm:py-6 grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6 items-start">

        {/* ── Left: Profile card ── */}
        <div className="lg:col-span-1">
          <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden">

            {/* Gradient banner */}
            <div className={`h-20 bg-gradient-to-br ${avatarColor(user?.name)} opacity-80`} />

            {/* Avatar + info */}
            <div className="px-5 pb-5 -mt-10">
              <div className={`w-20 h-20 rounded-2xl bg-gradient-to-br ${avatarColor(user?.name)} flex items-center justify-center text-white text-2xl font-black shadow-lg border-4 border-white dark:border-slate-800`}>
                {initials(user?.name)}
              </div>

              <div className="mt-3">
                <h2 className="text-lg font-bold text-slate-800 dark:text-white leading-tight">
                  {user?.name || 'Unknown User'}
                </h2>
                <p className="text-sm text-slate-400 dark:text-slate-500 mt-0.5">
                  {user?.email || '—'}
                </p>

                {/* Role badges */}
                <div className="flex flex-wrap gap-1.5 mt-3">
                  {roles.length === 0 ? (
                    <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400">
                      No role assigned
                    </span>
                  ) : roles.map((role) => {
                    const badge = ROLE_BADGE[role] ?? { label: role, cls: 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300' };
                    return (
                      <span key={role} className={`px-2.5 py-1 rounded-full text-xs font-semibold ${badge.cls}`}>
                        {badge.label}
                      </span>
                    );
                  })}
                </div>

                {memberSince && (
                  <p className="mt-4 text-xs text-slate-400 dark:text-slate-500 flex items-center gap-1.5">
                    <svg className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                    Member since {memberSince}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Account details card */}
          <div className="mt-4 bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-5">
            <h3 className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1">
              Account Info
            </h3>
            <InfoRow label="User ID"  value={user?.id} />
            <InfoRow label="Username" value={user?.username || user?.name} />
            <InfoRow label="Email"    value={user?.email} />
            <InfoRow label="Roles"    value={roles.join(', ') || 'None'} />
          </div>
        </div>

        {/* ── Right: Change Password ── */}
        <div className="lg:col-span-2">
          <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden">

            {/* Card header */}
            <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-700 flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-blue-50 dark:bg-blue-900/30 flex items-center justify-center shrink-0">
                <svg className="w-4 h-4 text-blue-600 dark:text-blue-400" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                </svg>
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-800 dark:text-white">Change Password</h3>
                <p className="text-xs text-slate-400 dark:text-slate-500">Use a strong password you don't use elsewhere</p>
              </div>
            </div>

            <form onSubmit={handlePasswordChange} className="px-6 py-5 space-y-4">

              {/* Success banner */}
              {pwdSuccess && (
                <div className="flex items-center gap-3 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-xl px-4 py-3">
                  <svg className="w-5 h-5 text-green-600 dark:text-green-400 shrink-0" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <p className="text-sm font-semibold text-green-700 dark:text-green-400">{pwdSuccess}</p>
                </div>
              )}

              {/* Error banner */}
              {pwdError && (
                <div className="flex items-center gap-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl px-4 py-3">
                  <svg className="w-5 h-5 text-red-500 shrink-0" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                  </svg>
                  <p className="text-sm font-semibold text-red-700 dark:text-red-400">{pwdError}</p>
                </div>
              )}

              <PwdInput
                label="Current Password"
                value={pwd.current}
                onChange={(e) => setPwd((p) => ({ ...p, current: e.target.value }))}
                placeholder="Enter your current password"
              />
              <PwdInput
                label="New Password"
                value={pwd.next}
                onChange={(e) => setPwd((p) => ({ ...p, next: e.target.value }))}
                placeholder="At least 6 characters"
              />
              <PwdInput
                label="Confirm New Password"
                value={pwd.confirm}
                onChange={(e) => setPwd((p) => ({ ...p, confirm: e.target.value }))}
                placeholder="Repeat new password"
              />

              {/* Password strength hint */}
              {pwd.next && (
                <div className="flex items-center gap-2">
                  {[1,2,3,4].map((i) => {
                    const len = pwd.next.length;
                    const filled = i <= (len < 6 ? 1 : len < 8 ? 2 : len < 12 ? 3 : 4);
                    const color  = i <= 1 ? 'bg-red-400' : i <= 2 ? 'bg-orange-400' : i <= 3 ? 'bg-yellow-400' : 'bg-green-500';
                    return <div key={i} className={`flex-1 h-1.5 rounded-full transition-all ${filled ? color : 'bg-slate-200 dark:bg-slate-700'}`} />;
                  })}
                  <span className="text-xs text-slate-400 dark:text-slate-500 shrink-0 w-12">
                    {pwd.next.length < 6 ? 'Weak' : pwd.next.length < 8 ? 'Fair' : pwd.next.length < 12 ? 'Good' : 'Strong'}
                  </span>
                </div>
              )}

              <div className="pt-1">
                <button
                  type="submit"
                  disabled={pwdLoading || !pwd.current || !pwd.next || !pwd.confirm}
                  className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 active:bg-blue-800 disabled:bg-slate-200 dark:disabled:bg-slate-700 disabled:text-slate-400 dark:disabled:text-slate-500 disabled:cursor-not-allowed text-white font-semibold text-sm transition-colors shadow-sm cursor-pointer flex items-center justify-center gap-2"
                >
                  {pwdLoading ? (
                    <>
                      <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      Updating…
                    </>
                  ) : (
                    <>
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      Update Password
                    </>
                  )}
                </button>
              </div>

            </form>
          </div>
        </div>

      </div>
    </>
  );
}