import { useState, useMemo, useEffect } from 'react';

// ─── localStorage helpers ─────────────────────────────────────────────────────
const STORAGE_KEY = 'crystal_tasks';
function loadTasks() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) ?? []; }
  catch { return []; }
}
function saveTasks(tasks) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

// ─── Constants ────────────────────────────────────────────────────────────────
// TODO: Replace with API call GET /api/users to get real team members
const TEAM = [
  { id: 1, name: 'Ramesh Kumar',   role: 'Coordinator' },
  { id: 2, name: 'Suresh Patil',   role: 'Fitter'      },
  { id: 3, name: 'Manoj Shinde',   role: 'Dispatcher'  },
  { id: 4, name: 'Dinesh Yadav',   role: 'Fitter'      },
  { id: 5, name: 'Priya Sharma',   role: 'Sales'       },
];

const PRIORITY = {
  high:   { label: 'High',   cls: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' },
  medium: { label: 'Medium', cls: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400' },
  low:    { label: 'Low',    cls: 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-400' },
};

function daysFromToday(dateStr) {
  if (!dateStr) return null;
  const diff = new Date(dateStr) - new Date();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

function DueBadge({ dateStr }) {
  if (!dateStr) return null;
  const days = daysFromToday(dateStr);
  const fmt  = new Date(dateStr).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
  if (days < 0)  return <span className="text-xs font-semibold text-red-600 dark:text-red-400">Overdue · {fmt}</span>;
  if (days === 0) return <span className="text-xs font-semibold text-red-600 dark:text-red-400">Due Today</span>;
  if (days <= 2)  return <span className="text-xs font-semibold text-orange-500 dark:text-orange-400">Due in {days}d · {fmt}</span>;
  return <span className="text-xs text-slate-400 dark:text-slate-500">Due {fmt}</span>;
}

// ─── Empty task form ──────────────────────────────────────────────────────────
const EMPTY_FORM = { title: '', description: '', assigneeId: '', orderId: '', priority: 'medium', dueDate: '' };

// ─── Task card ────────────────────────────────────────────────────────────────
function TaskCard({ task, onToggle, onDelete }) {
  const assignee = TEAM.find((t) => t.id === task.assigneeId);
  const pri = PRIORITY[task.priority] ?? PRIORITY.medium;

  return (
    <div className={`bg-white dark:bg-slate-800 rounded-xl border shadow-sm p-4 transition-opacity ${
      task.completed ? 'border-slate-100 dark:border-slate-700/50 opacity-60' : 'border-slate-200 dark:border-slate-700'
    }`}>
      <div className="flex items-start gap-3">
        {/* Checkbox */}
        <button
          onClick={() => onToggle(task.id)}
          className={`mt-0.5 w-5 h-5 rounded-md border-2 flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
            task.completed
              ? 'bg-green-500 border-green-500'
              : 'border-slate-300 dark:border-slate-600 hover:border-blue-500'
          }`}
        >
          {task.completed && (
            <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" strokeWidth={3} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
          )}
        </button>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <p className={`text-sm font-semibold leading-snug ${task.completed ? 'line-through text-slate-400 dark:text-slate-500' : 'text-slate-800 dark:text-white'}`}>
            {task.title}
          </p>
          {task.description && (
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed line-clamp-2">{task.description}</p>
          )}

          <div className="flex flex-wrap items-center gap-2 mt-2">
            <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${pri.cls}`}>{pri.label}</span>
            {assignee && (
              <span className="flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                <span className="w-4 h-4 rounded-full bg-blue-600 flex items-center justify-center text-white text-[9px] font-bold shrink-0">
                  {assignee.name[0]}
                </span>
                {assignee.name}
              </span>
            )}
            {task.orderId && (
              <span className="font-mono text-[11px] text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/20 px-1.5 py-0.5 rounded">
                #{task.orderId}
              </span>
            )}
            <DueBadge dateStr={task.dueDate} />
          </div>
        </div>

        {/* Delete */}
        <button onClick={() => onDelete(task.id)}
          className="text-slate-300 dark:text-slate-600 hover:text-red-500 dark:hover:text-red-400 transition-colors cursor-pointer shrink-0 mt-0.5">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
    </div>
  );
}

// ─── New task form panel ──────────────────────────────────────────────────────
function TaskForm({ onSave, onCancel }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  function handleSave() {
    if (!form.title.trim()) return;
    onSave({
      id:          Date.now(),
      ...form,
      assigneeId:  form.assigneeId ? Number(form.assigneeId) : null,
      completed:   false,
      createdAt:   new Date().toISOString(),
    });
  }

  return (
    <div className="bg-white dark:bg-slate-800 rounded-xl border border-blue-200 dark:border-blue-900/50 shadow-lg p-5 space-y-4">
      <h3 className="text-sm font-bold text-slate-800 dark:text-white">New Task</h3>

      {/* Title */}
      <div>
        <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Task Title *</label>
        <input
          value={form.title} onChange={(e) => set('title', e.target.value)}
          placeholder="e.g. Call customer to confirm dispatch date"
          className="w-full px-3 py-2.5 border border-slate-200 dark:border-slate-600 rounded-lg text-sm text-slate-800 dark:text-white bg-white dark:bg-slate-700 placeholder-slate-400 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-50 dark:focus:ring-blue-900 transition-colors"
        />
      </div>

      {/* Description */}
      <div>
        <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Description</label>
        <textarea
          value={form.description} onChange={(e) => set('description', e.target.value)}
          rows={2} placeholder="Additional notes or instructions…"
          className="w-full px-3 py-2.5 border border-slate-200 dark:border-slate-600 rounded-lg text-sm text-slate-800 dark:text-white bg-white dark:bg-slate-700 placeholder-slate-400 outline-none focus:border-blue-400 resize-none transition-colors"
        />
      </div>

      {/* Row: Assign + Priority */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Assign To</label>
          <select value={form.assigneeId} onChange={(e) => set('assigneeId', e.target.value)}
            className="w-full px-3 py-2.5 border border-slate-200 dark:border-slate-600 rounded-lg text-sm bg-white dark:bg-slate-700 text-slate-800 dark:text-white outline-none focus:border-blue-400 cursor-pointer">
            <option value="">— Unassigned —</option>
            {TEAM.map((m) => <option key={m.id} value={m.id}>{m.name} ({m.role})</option>)}
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Priority</label>
          <select value={form.priority} onChange={(e) => set('priority', e.target.value)}
            className="w-full px-3 py-2.5 border border-slate-200 dark:border-slate-600 rounded-lg text-sm bg-white dark:bg-slate-700 text-slate-800 dark:text-white outline-none focus:border-blue-400 cursor-pointer">
            <option value="high">🔴 High</option>
            <option value="medium">🟡 Medium</option>
            <option value="low">⚪ Low</option>
          </select>
        </div>
      </div>

      {/* Row: Order ID + Due Date */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Related Order # (optional)</label>
          <input
            value={form.orderId} onChange={(e) => set('orderId', e.target.value)}
            placeholder="e.g. CR/25-26/42"
            className="w-full px-3 py-2.5 border border-slate-200 dark:border-slate-600 rounded-lg text-sm text-slate-800 dark:text-white bg-white dark:bg-slate-700 placeholder-slate-400 outline-none focus:border-blue-400 font-mono transition-colors"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Due Date</label>
          <input
            type="date" value={form.dueDate} onChange={(e) => set('dueDate', e.target.value)}
            className="w-full px-3 py-2.5 border border-slate-200 dark:border-slate-600 rounded-lg text-sm text-slate-800 dark:text-white bg-white dark:bg-slate-700 outline-none focus:border-blue-400 cursor-pointer transition-colors"
          />
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-3 pt-1">
        <button onClick={handleSave} disabled={!form.title.trim()}
          className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-slate-200 dark:disabled:bg-slate-700 disabled:text-slate-400 disabled:cursor-not-allowed text-white font-semibold text-sm transition-colors cursor-pointer shadow-sm">
          Add Task
        </button>
        <button onClick={onCancel}
          className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-400 font-semibold text-sm hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors cursor-pointer">
          Cancel
        </button>
      </div>
    </div>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────
const FILTERS = [
  { id: 'all',      label: 'All' },
  { id: 'open',     label: 'Open' },
  { id: 'done',     label: 'Done' },
  { id: 'high',     label: 'High Priority' },
  { id: 'overdue',  label: 'Overdue' },
];

export function TasksPage() {
  const [tasks,      setTasks]      = useState(loadTasks);
  const [filter,     setFilter]     = useState('open');
  const [showForm,   setShowForm]   = useState(false);
  const [search,     setSearch]     = useState('');

  // Persist on every change
  useEffect(() => { saveTasks(tasks); }, [tasks]);

  function addTask(task)    { setTasks((t) => [task, ...t]); setShowForm(false); }
  function toggleTask(id)   { setTasks((t) => t.map((tk) => tk.id === id ? { ...tk, completed: !tk.completed } : tk)); }
  function deleteTask(id)   { setTasks((t) => t.filter((tk) => tk.id !== id)); }

  const filtered = useMemo(() => {
    let list = tasks;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter((t) => t.title.toLowerCase().includes(q) || t.orderId?.toLowerCase().includes(q));
    }
    switch (filter) {
      case 'open':    return list.filter((t) => !t.completed);
      case 'done':    return list.filter((t) => t.completed);
      case 'high':    return list.filter((t) => t.priority === 'high' && !t.completed);
      case 'overdue': return list.filter((t) => { const d = daysFromToday(t.dueDate); return d !== null && d < 0 && !t.completed; });
      default:        return list;
    }
  }, [tasks, filter, search]);

  const counts = useMemo(() => ({
    all:     tasks.length,
    open:    tasks.filter((t) => !t.completed).length,
    done:    tasks.filter((t) => t.completed).length,
    high:    tasks.filter((t) => t.priority === 'high' && !t.completed).length,
    overdue: tasks.filter((t) => { const d = daysFromToday(t.dueDate); return d !== null && d < 0 && !t.completed; }).length,
  }), [tasks]);

  return (
    <>
      <header className="bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 px-4 sm:px-6 py-4 sticky top-0 z-10 shadow-sm flex items-center justify-between">
        <div>
          <h1 className="text-base font-bold text-slate-800 dark:text-white">Tasks</h1>
          <p className="text-xs text-slate-400 dark:text-slate-500">Assign and track follow-up tasks for your team</p>
        </div>
        <button onClick={() => setShowForm((v) => !v)}
          className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors cursor-pointer shadow-sm">
          + New Task
        </button>
      </header>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-5 space-y-4">

        {/* New task form */}
        {showForm && <TaskForm onSave={addTask} onCancel={() => setShowForm(false)} />}

        {/* Search + filter bar */}
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            value={search} onChange={(e) => setSearch(e.target.value)}
            placeholder="Search tasks or order number…"
            className="flex-1 px-4 py-2.5 border border-slate-200 dark:border-slate-600 rounded-lg text-sm bg-white dark:bg-slate-700 text-slate-800 dark:text-white placeholder-slate-400 outline-none focus:border-blue-400 transition-colors"
          />
          <div className="flex gap-1.5 flex-wrap">
            {FILTERS.map((f) => (
              <button key={f.id} onClick={() => setFilter(f.id)}
                className={`px-3 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  filter === f.id
                    ? 'bg-blue-600 text-white'
                    : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700'
                }`}>
                {f.label}
                {counts[f.id] > 0 && (
                  <span className={`ml-1.5 px-1.5 py-0.5 rounded-full text-[11px] font-bold ${filter === f.id ? 'bg-white/20 text-white' : 'bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400'}`}>
                    {counts[f.id]}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Task list */}
        {filtered.length === 0 ? (
          <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm">
            <div className="flex flex-col items-center justify-center py-16 text-center px-4">
              <div className="text-4xl mb-3">{tasks.length === 0 ? '📋' : '✅'}</div>
              <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
                {tasks.length === 0 ? 'No tasks yet' : 'Nothing here'}
              </p>
              <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
                {tasks.length === 0
                  ? 'Click "+ New Task" to create your first task and assign it to a team member.'
                  : 'No tasks match this filter.'}
              </p>
              {tasks.length === 0 && (
                <button onClick={() => setShowForm(true)}
                  className="mt-4 px-5 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold cursor-pointer hover:bg-blue-700 transition-colors">
                  Create First Task
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((task) => (
              <TaskCard key={task.id} task={task} onToggle={toggleTask} onDelete={deleteTask} />
            ))}
          </div>
        )}

      </div>
    </>
  );
}