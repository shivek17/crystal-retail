import { useState } from 'react';

function NavIcon({ id }) {
  const cls = 'w-[18px] h-[18px] shrink-0';
  if (id === 'create') {
    return (
      <svg className={cls} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
        <circle cx="12" cy="12" r="9" strokeLinecap="round" strokeLinejoin="round" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 7v10M7 12h10" />
      </svg>
    );
  }
  if (id === 'orders') {
    return (
      <svg className={cls} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round"
          d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
      </svg>
    );
  }
  if (id === 'qrcodes') {
    return (
      <svg className={cls} fill="none" stroke="currentColor" strokeWidth={1.75} viewBox="0 0 24 24">
        <rect x="3" y="3" width="7" height="7" rx="1" />
        <rect x="14" y="3" width="7" height="7" rx="1" />
        <rect x="3" y="14" width="7" height="7" rx="1" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M14 14h2v2h-2zM18 14h3M14 18h3M17 17v4" />
      </svg>
    );
  }
  if (id === 'users') {
    return (
      <svg className={cls} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
      </svg>
    );
  }
  if (id === 'reports') {
    return (
      <svg className={cls} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
      </svg>
    );
  }
  if (id === 'coordinator') {
    return (
      <svg className={cls} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
      </svg>
    );
  }
  if (id === 'tasks') {
    return (
      <svg className={cls} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2M9 12h6M9 16h4" />
      </svg>
    );
  }
  if (id === 'fitter') {
    return (
      <svg className={cls} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" d="M11 4a2 2 0 114 0v1a1 1 0 001 1h3a1 1 0 011 1v3a1 1 0 01-1 1h-1a2 2 0 100 4h1a1 1 0 011 1v3a1 1 0 01-1 1h-3a1 1 0 01-1-1v-1a2 2 0 10-4 0v1a1 1 0 01-1 1H7a1 1 0 01-1-1v-3a1 1 0 00-1-1H4a2 2 0 110-4h1a1 1 0 001-1V7a1 1 0 011-1h3a1 1 0 001-1V4z" />
      </svg>
    );
  }
  if (id === 'profile') {
    return (
      <svg className={cls} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
      </svg>
    );
  }
  return null;
}

function SunIcon() {
  return (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364-6.364l-.707.707M6.343 17.657l-.707.707M17.657 17.657l-.707-.707M6.343 6.343l-.707-.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
    </svg>
  );
}

function MoonIcon() {
  return (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
    </svg>
  );
}

function userInitials(name) {
  if (!name) return '?';
  return name.trim().split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase();
}

export function AppLayout({ currentPage, onNavigate, user, onLogout, dark, onToggleDark, children }) {
  const [open, setOpen] = useState(false);

  const roles         = user?.roles ?? [];
  const isAdmin       = roles.includes('admin');
  const isSales       = roles.includes('sales');
  const isDispatcher  = roles.includes('dispatcher');
  const isCoordinator = roles.includes('coordinator');
  const isFitter      = roles.includes('fitter');

  const NAV_ITEMS = [
    { id: 'create',      label: 'New Order',      show: isSales },
    { id: 'orders',      label: 'Orders',         show: isAdmin || isSales || isDispatcher || isCoordinator },
    { id: 'coordinator', label: 'Dispatch Board',  show: isAdmin || isCoordinator },
    { id: 'fitter',      label: 'My Tasks',       show: isFitter },
    { id: 'reports',     label: 'Sales Report',   show: isAdmin },
    { id: 'users',       label: 'Team Members',   show: isAdmin },
    { id: 'profile',     label: 'My Profile',     show: true },
  ].filter((item) => item.show);

  const go = (page) => { onNavigate(page); setOpen(false); };

  return (
    <div className="flex h-screen overflow-hidden bg-slate-100 dark:bg-slate-950">

      {/* Mobile overlay */}
      {open && (
        <div className="fixed inset-0 z-20 bg-black/60 lg:hidden" onClick={() => setOpen(false)} />
      )}

      {/* ── Sidebar ── */}
      <aside className={`fixed lg:relative inset-y-0 left-0 z-30 w-64 bg-slate-900 dark:bg-slate-950 flex flex-col shrink-0 transition-transform duration-200 print:hidden ${
        open ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
      }`}>

        {/* Brand */}
        <div className="px-5 py-5 border-b border-white/5">
          <div className="flex items-center gap-3">
            <img src="/logo.png" alt="Crystal" className="w-9 h-9 rounded-xl object-contain shrink-0" />
            <div>
              <p className="text-[13px] font-black tracking-wide text-white leading-none">CRYSTAL</p>
              <p className="text-[9px] font-semibold tracking-[0.2em] text-slate-500 mt-0.5 uppercase">Furnitech CRM</p>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              onClick={() => go(item.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors duration-100 cursor-pointer text-left ${
                currentPage === item.id
                  ? 'bg-blue-600 text-white font-semibold shadow-sm'
                  : 'text-slate-400 hover:bg-white/5 hover:text-white font-medium'
              }`}
            >
              <NavIcon id={item.id} />
              {item.label}
            </button>
          ))}
        </nav>

        {/* Sidebar footer */}
        <div className="px-3 py-3 border-t border-white/10 space-y-1">
          <p className="text-[10px] text-slate-500 px-2 mb-1">Crystal Retail · Nagpur . v{__APP_VERSION__}</p>

          <button
            onClick={onToggleDark}
            title={dark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium text-slate-400 hover:bg-white/5 hover:text-white transition-colors cursor-pointer"
          >
            {dark ? <SunIcon /> : <MoonIcon />}
            <span>{dark ? 'Light Mode' : 'Dark Mode'}</span>
          </button>

          {onLogout && (
            <button
              onClick={onLogout}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium text-slate-400 hover:bg-red-500/10 hover:text-red-400 transition-colors cursor-pointer"
            >
              <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2h6a2 2 0 012 2v1" />
              </svg>
              Sign Out
            </button>
          )}
        </div>
      </aside>

      {/* ── Content column ── */}
      <div className="flex-1 flex flex-col min-w-0 overflow-x-hidden">

        {/* Mobile topbar */}
        <div className="lg:hidden shrink-0 flex items-center gap-2 bg-slate-900 px-3 h-14 print:hidden">

          {/* Hamburger */}
          <button
            onClick={() => setOpen(true)}
            aria-label="Open navigation"
            className="w-9 h-9 flex items-center justify-center rounded-lg text-slate-400 hover:bg-white/10 hover:text-white transition-colors cursor-pointer shrink-0"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>

          {/* App title */}
          <span className="text-white text-sm font-bold tracking-wide flex-1 min-w-0 truncate">Crystal Retail CRM</span>

          {/* Profile avatar button — compact, no w-full */}
          {user && (
            <button
              onClick={() => go('profile')}
              title="My Profile"
              className={`w-9 h-9 rounded-lg flex items-center justify-center text-white text-xs font-bold shrink-0 transition-colors cursor-pointer ${
                currentPage === 'profile' ? 'bg-blue-700 ring-2 ring-blue-400' : 'bg-blue-600 hover:bg-blue-700'
              }`}
            >
              {userInitials(user.name)}
            </button>
          )}

          {/* Dark toggle */}
          <button
            onClick={onToggleDark}
            title={dark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            className="w-9 h-9 flex items-center justify-center rounded-lg text-slate-400 hover:bg-white/10 hover:text-white transition-colors cursor-pointer shrink-0"
          >
            {dark ? <SunIcon /> : <MoonIcon />}
          </button>
        </div>

        {/* Scrollable page content */}
        <main className="flex-1 overflow-y-auto bg-slate-50 dark:bg-slate-900">
          {children}
        </main>
      </div>
    </div>
  );
}