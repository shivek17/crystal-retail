import { useState, useEffect, useMemo } from 'react';
import { api } from '../../services/api';

// ─── Helpers ──────────────────────────────────────────────────────────────────
function daysFromToday(dateStr) {
  if (!dateStr) return null;
  return Math.ceil((new Date(dateStr) - new Date()) / 86400000);
}
function fmtDate(d) {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}
function fmtDateTime(d) {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

function prioritySort(a, b) {
  const da = daysFromToday(a.scheduled_date);
  const db = daysFromToday(b.scheduled_date);
  if (da === null && db === null) return 0;
  if (da === null) return 1;
  if (db === null) return -1;
  return da - db;
}

// ─── Urgency badge ────────────────────────────────────────────────────────────
function UrgencyBadge({ dateStr }) {
  const days = daysFromToday(dateStr);
  if (days === null) return <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-400">No date</span>;
  if (days < 0)   return <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400">Overdue {Math.abs(days)}d</span>;
  if (days === 0) return <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400">Today</span>;
  if (days <= 2)  return <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400">{days}d left</span>;
  if (days <= 7)  return <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400">{days}d left</span>;
  return <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400">{days}d left</span>;
}

// ─── Complete modal ───────────────────────────────────────────────────────────
function CompleteModal({ task, onConfirm, onCancel, loading }) {
  const [note, setNote] = useState('');
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4">
      <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl w-full max-w-sm p-6">
        <h3 className="text-sm font-bold text-slate-800 dark:text-white mb-1">Mark as Complete</h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
          Order <span className="font-mono font-bold">{task.order_number}</span> — {task.customer?.name}
        </p>
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Add a completion note (optional)"
          rows={3}
          className="w-full px-3 py-2.5 border border-slate-200 dark:border-slate-600 rounded-lg text-sm bg-white dark:bg-slate-700 text-slate-800 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 outline-none focus:border-green-400 transition-colors resize-none mb-4"
        />
        <div className="flex gap-3">
          <button onClick={onCancel} disabled={loading}
            className="flex-1 px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-600 text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors cursor-pointer disabled:opacity-50">
            Cancel
          </button>
          <button onClick={() => onConfirm(note)} disabled={loading}
            className="flex-1 px-4 py-2 rounded-lg bg-green-600 hover:bg-green-700 text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2">
            {loading && <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />}
            {loading ? 'Saving…' : 'Mark Complete'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Active task card ─────────────────────────────────────────────────────────
function TaskCard({ task, onComplete }) {
  const [expanded, setExpanded] = useState(false);
  const days = daysFromToday(task.scheduled_date);

  const borderColor =
    days === null ? 'border-l-slate-300 dark:border-l-slate-600' :
    days < 0      ? 'border-l-red-500' :
    days === 0    ? 'border-l-red-500' :
    days <= 2     ? 'border-l-orange-400' :
    days <= 7     ? 'border-l-yellow-400' :
                    'border-l-green-400';

  return (
    <div className={`bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm border-l-4 ${borderColor} overflow-hidden`}>
      <div className="px-5 py-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap mb-1">
              <span className="font-mono text-sm font-bold text-blue-600 dark:text-blue-400">{task.order_number}</span>
              <UrgencyBadge dateStr={task.scheduled_date} />
            </div>
            <p className="text-base font-semibold text-slate-800 dark:text-white truncate">{task.customer?.name || '—'}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{task.customer?.phone || ''}</p>
          </div>
          <button
            onClick={() => onComplete(task)}
            className="shrink-0 px-3 py-1.5 rounded-lg bg-green-600 hover:bg-green-700 text-white text-xs font-semibold transition-colors cursor-pointer">
            Done
          </button>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
          <span className="flex items-center gap-1.5">
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            {fmtDate(task.scheduled_date)}
          </span>
          {task.scheduled_at && (
            <span className="flex items-center gap-1.5">
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              {task.scheduled_at}
            </span>
          )}
          {task.customer?.address && (
            <span className="flex items-center gap-1.5 min-w-0">
              <svg className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              <span className="truncate">{task.customer.address}</span>
            </span>
          )}
        </div>

        {task.remarks && (
          <div className="mt-2 text-xs text-slate-500 dark:text-slate-400 italic">Note: {task.remarks}</div>
        )}

        {task.items?.length > 0 && (
          <button
            onClick={() => setExpanded((v) => !v)}
            className="mt-3 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer flex items-center gap-1">
            {expanded ? 'Hide' : 'View'} items ({task.items.length})
            <svg className={`w-3 h-3 transition-transform ${expanded ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
            </svg>
          </button>
        )}
      </div>

      {expanded && task.items?.length > 0 && (
        <div className="border-t border-slate-100 dark:border-slate-700 px-5 py-3 bg-slate-50 dark:bg-slate-700/30">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-2">Order Items</p>
          <div className="space-y-2">
            {task.items.map((item, idx) => (
              <div key={idx} className="flex items-start gap-2 text-sm">
                <span className="w-5 h-5 rounded-full bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400 text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5">{idx + 1}</span>
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-slate-700 dark:text-slate-200">{item.product_name}</p>
                  <div className="flex flex-wrap gap-x-3 text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    <span>Qty: {item.product_quantity}</span>
                    {item.ProductSize        && <span>Size: {item.ProductSize}</span>}
                    {item.ProductColor       && <span>Color: {item.ProductColor}</span>}
                    {item.ProductDescription && <span>{item.ProductDescription}</span>}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Completed task row ───────────────────────────────────────────────────────
function DoneCard({ task }) {
  const [expanded, setExpanded] = useState(false);
  return (
    <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm border-l-4 border-l-green-500 overflow-hidden">
      <div className="px-5 py-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap mb-1">
              <span className="font-mono text-sm font-bold text-blue-600 dark:text-blue-400">{task.order_number}</span>
              <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 flex items-center gap-1">
                <svg className="w-2.5 h-2.5" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
                Completed
              </span>
            </div>
            <p className="text-base font-semibold text-slate-800 dark:text-white truncate">{task.customer?.name || '—'}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{task.customer?.phone || ''}</p>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap gap-4 text-xs text-slate-500 dark:text-slate-400">
          <span className="flex items-center gap-1.5">
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            Scheduled: {fmtDate(task.scheduled_date)}
          </span>
          <span className="flex items-center gap-1.5 text-green-600 dark:text-green-400 font-semibold">
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            Done: {fmtDateTime(task.completed_at)}
          </span>
        </div>

        {task.customer?.address && (
          <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
            <svg className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            {task.customer.address}
          </p>
        )}

        {task.items?.length > 0 && (
          <button
            onClick={() => setExpanded((v) => !v)}
            className="mt-3 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer flex items-center gap-1">
            {expanded ? 'Hide' : 'View'} items ({task.items.length})
            <svg className={`w-3 h-3 transition-transform ${expanded ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
            </svg>
          </button>
        )}
      </div>

      {expanded && task.items?.length > 0 && (
        <div className="border-t border-slate-100 dark:border-slate-700 px-5 py-3 bg-slate-50 dark:bg-slate-700/30">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-2">Order Items</p>
          <div className="space-y-2">
            {task.items.map((item, idx) => (
              <div key={idx} className="flex items-start gap-2 text-sm">
                <span className="w-5 h-5 rounded-full bg-green-100 dark:bg-green-900/40 text-green-600 dark:text-green-400 text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5">{idx + 1}</span>
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-slate-700 dark:text-slate-200">{item.product_name}</p>
                  <div className="flex flex-wrap gap-x-3 text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    <span>Qty: {item.product_quantity}</span>
                    {item.ProductSize        && <span>Size: {item.ProductSize}</span>}
                    {item.ProductColor       && <span>Color: {item.ProductColor}</span>}
                    {item.ProductDescription && <span>{item.ProductDescription}</span>}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export function FitterPage() {
  const [tab,           setTab]           = useState('active');
  const [activeTasks,   setActiveTasks]   = useState([]);
  const [doneTasks,     setDoneTasks]     = useState([]);
  const [loading,       setLoading]       = useState(true);
  const [doneLoading,   setDoneLoading]   = useState(false);
  const [error,         setError]         = useState('');
  const [completeTarget, setCompleteTarget] = useState(null);
  const [completing,    setCompleting]    = useState(false);

  const loadActive = () => {
    setLoading(true);
    setError('');
    api.getFitterAssignments()
      .then((data) => setActiveTasks(Array.isArray(data) ? data : []))
      .catch((err) => setError(err.message || 'Failed to load assignments'))
      .finally(() => setLoading(false));
  };

  const loadDone = () => {
    setDoneLoading(true);
    api.getCompletedFitterAssignments()
      .then((data) => setDoneTasks(Array.isArray(data) ? data : []))
      .catch(() => {})
      .finally(() => setDoneLoading(false));
  };

  useEffect(() => {
    loadActive();
    loadDone();
  }, []);

  const sorted = useMemo(() => [...activeTasks].sort(prioritySort), [activeTasks]);

  const stats = useMemo(() => ({
    total:   activeTasks.length,
    today:   activeTasks.filter((t) => daysFromToday(t.scheduled_date) === 0).length,
    overdue: activeTasks.filter((t) => { const d = daysFromToday(t.scheduled_date); return d !== null && d < 0; }).length,
    done:    doneTasks.length,
  }), [activeTasks, doneTasks]);

  const handleComplete = async (note) => {
    if (!completeTarget) return;
    setCompleting(true);
    try {
      await api.completeFitterTask(completeTarget.assignment_id, note);
      // Move from active to done list
      const moved = { ...completeTarget, status: 'completed', completed_at: new Date().toISOString() };
      setActiveTasks((prev) => prev.filter((t) => t.assignment_id !== completeTarget.assignment_id));
      setDoneTasks((prev) => [moved, ...prev]);
      setCompleteTarget(null);
    } catch (err) {
      setError(err.message || 'Failed to complete task');
    } finally {
      setCompleting(false);
    }
  };

  return (
    <>
      {completeTarget && (
        <CompleteModal
          task={completeTarget}
          onConfirm={handleComplete}
          onCancel={() => setCompleteTarget(null)}
          loading={completing}
        />
      )}

      <header className="bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 px-4 sm:px-6 py-4 flex items-center justify-between sticky top-0 z-10 shadow-sm">
        <div>
          <h1 className="text-base font-bold text-slate-800 dark:text-white">My Assignments</h1>
          <p className="text-xs text-slate-400 dark:text-slate-500">
            {stats.total} active
            {stats.overdue > 0 && <span className="ml-2 text-red-500 font-semibold">{stats.overdue} overdue</span>}
          </p>
        </div>
        <button onClick={() => { loadActive(); loadDone(); }}
          className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-600 text-sm text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors cursor-pointer flex items-center gap-2">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
          Refresh
        </button>
      </header>

      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-4 sm:py-6 space-y-5">

        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: 'Active Tasks', value: stats.total,   color: 'text-slate-700 dark:text-white' },
            { label: 'Today',        value: stats.today,   color: 'text-red-600 dark:text-red-400' },
            { label: 'Overdue',      value: stats.overdue, color: 'text-red-600 dark:text-red-400' },
            { label: 'Completed',    value: stats.done,    color: 'text-green-600 dark:text-green-400' },
          ].map((s) => (
            <div key={s.label} className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm px-4 py-3">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">{s.label}</p>
              <p className={`text-2xl font-bold mt-0.5 ${s.color}`}>{s.value}</p>
            </div>
          ))}
        </div>

        {/* Tab bar */}
        <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
          <div className="flex border-b border-slate-200 dark:border-slate-700">
            <button onClick={() => setTab('active')}
              className={`flex-1 px-4 py-3 text-sm font-semibold transition-colors cursor-pointer border-b-2 flex items-center justify-center gap-2 ${
                tab === 'active'
                  ? 'border-blue-600 text-blue-600 dark:text-blue-400 bg-blue-50/50 dark:bg-blue-900/10'
                  : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300'
              }`}>
              Active Tasks
              {stats.total > 0 && (
                <span className={`px-1.5 py-0.5 rounded-full text-[11px] font-bold ${tab === 'active' ? 'bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300' : 'bg-slate-100 dark:bg-slate-700 text-slate-500'}`}>
                  {stats.total}
                </span>
              )}
            </button>
            <button onClick={() => setTab('done')}
              className={`flex-1 px-4 py-3 text-sm font-semibold transition-colors cursor-pointer border-b-2 flex items-center justify-center gap-2 ${
                tab === 'done'
                  ? 'border-green-600 text-green-600 dark:text-green-400 bg-green-50/50 dark:bg-green-900/10'
                  : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300'
              }`}>
              Tasks Done
              {stats.done > 0 && (
                <span className={`px-1.5 py-0.5 rounded-full text-[11px] font-bold ${tab === 'done' ? 'bg-green-100 dark:bg-green-900/40 text-green-700 dark:text-green-300' : 'bg-slate-100 dark:bg-slate-700 text-slate-500'}`}>
                  {stats.done}
                </span>
              )}
            </button>
          </div>

          {/* ── Active tab ── */}
          {tab === 'active' && (
            <div className="p-4 space-y-3">
              {error && (
                <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl px-4 py-3 text-sm text-red-600 dark:text-red-400">{error}</div>
              )}
              {loading && (
                <div className="flex items-center justify-center py-12">
                  <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
                </div>
              )}
              {!loading && sorted.length === 0 && (
                <div className="py-12 text-center">
                  <div className="text-4xl mb-3">✅</div>
                  <p className="font-semibold text-slate-600 dark:text-slate-300">No pending assignments</p>
                  <p className="text-sm text-slate-400 dark:text-slate-500 mt-1">You are all caught up! Check back later.</p>
                </div>
              )}
              {!loading && sorted.length > 0 && (
                <>
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    Sorted by urgency — most urgent first
                  </p>
                  {sorted.map((task) => (
                    <TaskCard key={task.assignment_id} task={task} onComplete={setCompleteTarget} />
                  ))}
                </>
              )}
            </div>
          )}

          {/* ── Done tab ── */}
          {tab === 'done' && (
            <div className="p-4 space-y-3">
              {doneLoading && (
                <div className="flex items-center justify-center py-12">
                  <div className="w-8 h-8 border-2 border-green-500 border-t-transparent rounded-full animate-spin" />
                </div>
              )}
              {!doneLoading && doneTasks.length === 0 && (
                <div className="py-12 text-center">
                  <div className="text-4xl mb-3">📋</div>
                  <p className="font-semibold text-slate-600 dark:text-slate-300">No completed tasks yet</p>
                  <p className="text-sm text-slate-400 dark:text-slate-500 mt-1">Tasks you mark as done will appear here.</p>
                </div>
              )}
              {!doneLoading && doneTasks.length > 0 && (
                <>
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    {doneTasks.length} task{doneTasks.length !== 1 ? 's' : ''} completed
                  </p>
                  {doneTasks.map((task) => (
                    <DoneCard key={task.assignment_id} task={task} />
                  ))}
                </>
              )}
            </div>
          )}
        </div>

      </div>
    </>
  );
}