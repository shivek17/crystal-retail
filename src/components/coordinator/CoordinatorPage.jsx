import { useState, useEffect, useCallback } from 'react';
import { api } from '../../services/api';

// ─── Helpers ──────────────────────────────────────────────────────────────────
function daysFromToday(dateStr) {
  if (!dateStr) return null;
  const d = new Date(dateStr);
  const t = new Date();
  t.setHours(0, 0, 0, 0);
  d.setHours(0, 0, 0, 0);
  return Math.ceil((d - t) / 86400000);
}
function fmtDate(d) {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}
function fmtINR(n) {
  return '₹' + (parseFloat(n) || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 });
}
function waLink(phone, name, orderNo, date) {
  const msg = `Dear ${name}, your order ${orderNo} is scheduled for fitting on ${fmtDate(date)}. Please be available. — Team Crystal Furniture`;
  return `https://wa.me/91${phone}?text=${encodeURIComponent(msg)}`;
}

// ─── Urgency badge ────────────────────────────────────────────────────────────
function UrgencyBadge({ dateStr }) {
  const days = daysFromToday(dateStr);
  if (days === null) return null;
  if (days < 0)   return <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400">Overdue {Math.abs(days)}d</span>;
  if (days === 0)  return <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400">Today</span>;
  if (days <= 2)   return <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400">{days}d left</span>;
  if (days <= 7)   return <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400">{days}d left</span>;
  return <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400">{days}d left</span>;
}

// ─── Stat card ────────────────────────────────────────────────────────────────
function StatCard({ label, value, sub, color, onClick }) {
  const bg   = { orange: 'bg-orange-50 dark:bg-orange-900/10 border-orange-200 dark:border-orange-900/40', blue: 'bg-blue-50 dark:bg-blue-900/10 border-blue-200 dark:border-blue-900/40', red: 'bg-red-50 dark:bg-red-900/10 border-red-200 dark:border-red-900/40', green: 'bg-green-50 dark:bg-green-900/10 border-green-200 dark:border-green-900/40' };
  const text = { orange: 'text-orange-600 dark:text-orange-400', blue: 'text-blue-600 dark:text-blue-400', red: 'text-red-600 dark:text-red-400', green: 'text-green-600 dark:text-green-400' };
  return (
    <div onClick={onClick} className={`rounded-xl border p-4 ${bg[color]} ${onClick ? 'cursor-pointer hover:opacity-80 transition-opacity' : ''}`}>
      <p className="text-[11px] font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400">{label}</p>
      <p className={`text-2xl font-black mt-1 ${text[color]}`}>{value ?? '—'}</p>
      {sub && <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">{sub}</p>}
    </div>
  );
}

// ─── Empty state ──────────────────────────────────────────────────────────────
function EmptyState({ title, desc }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
      <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-700 flex items-center justify-center mb-3">
        <svg className="w-6 h-6 text-slate-400" fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      </div>
      <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">{title}</p>
      <p className="text-xs text-slate-400 dark:text-slate-500 mt-1 max-w-xs leading-relaxed">{desc}</p>
    </div>
  );
}

// ─── Pagination bar ───────────────────────────────────────────────────────────
function Pagination({ page, lastPage, onPage }) {
  if (lastPage <= 1) return null;
  return (
    <div className="flex items-center justify-between px-4 py-3 border-t border-slate-100 dark:border-slate-700">
      <p className="text-xs text-slate-400 dark:text-slate-500">Page {page} of {lastPage}</p>
      <div className="flex gap-2">
        <button disabled={page <= 1} onClick={() => onPage(page - 1)}
          className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-600 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer">
          Previous
        </button>
        <button disabled={page >= lastPage} onClick={() => onPage(page + 1)}
          className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-600 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer">
          Next
        </button>
      </div>
    </div>
  );
}

// ─── Assign / Reassign Modal ──────────────────────────────────────────────────
function AssignModal({ order, fitters, onSave, onClose }) {
  const [form, setForm] = useState({ fitter_id: '', scheduled_date: '', scheduled_at: '', remarks: '' });
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  async function handleSave() {
    if (!form.fitter_id)      { setErr('Please select a fitter.'); return; }
    if (!form.scheduled_date) { setErr('Please set a dispatch date.'); return; }
    setErr('');
    setSaving(true);
    try {
      await onSave(order.order_id, {
        fitter_id:      Number(form.fitter_id),
        fitter_name:    fitters.find((f) => f.id === Number(form.fitter_id))?.name ?? '',
        scheduled_date: form.scheduled_date,
        scheduled_at:   form.scheduled_at || null,
        remarks:        form.remarks,
        order_number:   order.CustomerOrderId,
      });
    } catch (e) {
      setErr(e.message || 'Failed to assign fitter.');
      setSaving(false);
    }
  }

  const balance = (parseFloat(order.final_total) || 0) - (parseFloat(order.advance_paid) || 0);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm px-4">
      <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-700 flex items-start justify-between gap-3">
          <div>
            <p className="font-mono text-xs font-bold text-blue-600 dark:text-blue-400">{order.CustomerOrderId}</p>
            <h3 className="text-base font-bold text-slate-800 dark:text-white mt-0.5">{order.CustomerName}</h3>
            <div className="flex items-center gap-3 mt-1 text-xs text-slate-500 dark:text-slate-400">
              <span>{order.order_details_count ?? 0} items</span>
              <span>·</span>
              <span>Total {fmtINR(order.final_total)}</span>
              <span>·</span>
              <span className="text-orange-600 dark:text-orange-400 font-semibold">Balance {fmtINR(balance)}</span>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 cursor-pointer shrink-0 mt-1">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>

        <div className="px-6 py-5 space-y-4">
          {err && <p className="text-xs font-semibold text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 px-3 py-2 rounded-lg">{err}</p>}
          <div>
            <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">Select Fitter *</label>
            <select value={form.fitter_id} onChange={(e) => set('fitter_id', e.target.value)}
              className="w-full px-3 py-2.5 border border-slate-200 dark:border-slate-600 rounded-lg text-sm bg-white dark:bg-slate-700 text-slate-800 dark:text-white outline-none focus:border-blue-400 cursor-pointer">
              <option value="">— Choose a fitter —</option>
              {fitters.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">Dispatch Date *</label>
              <input type="date" value={form.scheduled_date} onChange={(e) => set('scheduled_date', e.target.value)}
                className="w-full px-3 py-2.5 border border-slate-200 dark:border-slate-600 rounded-lg text-sm bg-white dark:bg-slate-700 text-slate-800 dark:text-white outline-none focus:border-blue-400 cursor-pointer" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">Arrival Time</label>
              <input type="time" value={form.scheduled_at} onChange={(e) => set('scheduled_at', e.target.value)}
                className="w-full px-3 py-2.5 border border-slate-200 dark:border-slate-600 rounded-lg text-sm bg-white dark:bg-slate-700 text-slate-800 dark:text-white outline-none focus:border-blue-400 cursor-pointer" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">Remarks for Fitter</label>
            <textarea value={form.remarks} onChange={(e) => set('remarks', e.target.value)} rows={2}
              placeholder="Any special instructions for the fitter…"
              className="w-full px-3 py-2.5 border border-slate-200 dark:border-slate-600 rounded-lg text-sm bg-white dark:bg-slate-700 text-slate-800 dark:text-white placeholder-slate-400 outline-none focus:border-blue-400 resize-none" />
          </div>
        </div>

        <div className="px-6 pb-5 flex items-center gap-3">
          <button onClick={handleSave} disabled={saving}
            className="flex-1 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 dark:disabled:bg-slate-700 disabled:cursor-not-allowed text-white font-semibold text-sm transition-colors cursor-pointer flex items-center justify-center gap-2">
            {saving && <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />}
            {saving ? 'Assigning…' : 'Assign & Notify Customer'}
          </button>
          <button onClick={onClose} className="px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-400 font-semibold text-sm hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors cursor-pointer">
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Tab 1: Pending Assignment ────────────────────────────────────────────────
function PendingTab({ orders, onAssign, page, lastPage, onPage }) {
  if (orders.length === 0) return <EmptyState title="All orders have fitters assigned" desc="New orders placed by the sales team will appear here automatically." />;
  return (
    <>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-slate-50 dark:bg-slate-700/50 border-b border-slate-200 dark:border-slate-700">
              {['Order No.', 'Customer', 'Phone', 'Items', 'Order Value', 'Placed On', ''].map((h) => (
                <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider whitespace-nowrap">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {orders.map((o) => (
              <tr key={o.order_id} className="border-b border-slate-100 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/40 transition-colors">
                <td className="px-4 py-3 font-mono text-xs font-bold text-blue-600 dark:text-blue-400 whitespace-nowrap">{o.CustomerOrderId}</td>
                <td className="px-4 py-3 font-medium text-slate-800 dark:text-white">{o.CustomerName}</td>
                <td className="px-4 py-3 text-slate-500 dark:text-slate-400 text-xs">{o.CustomerLedgerMobile ?? '—'}</td>
                <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{o.order_details_count ?? '—'}</td>
                <td className="px-4 py-3 font-semibold text-slate-700 dark:text-slate-300">{fmtINR(o.final_total)}</td>
                <td className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">{fmtDate(o.CreatedTime)}</td>
                <td className="px-4 py-3">
                  <button onClick={() => onAssign(o)}
                    className="px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap">
                    Assign Fitter
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pagination page={page} lastPage={lastPage} onPage={onPage} />
    </>
  );
}

// ─── Tab 2: Assigned Orders ───────────────────────────────────────────────────
function AssignedTab({ orders, onEmailSent, onReassign, page, lastPage, onPage }) {
  const [sending, setSending] = useState({});

  async function handleEmail(orderId) {
    setSending((s) => ({ ...s, [orderId]: true }));
    try {
      await api.sendConfirmationEmail(orderId);
      onEmailSent(orderId);
    } catch { /* ignore */ }
    setSending((s) => ({ ...s, [orderId]: false }));
  }

  if (orders.length === 0) return <EmptyState title="No assigned orders yet" desc="Once you assign a fitter to an order from the Pending tab, it will appear here." />;

  return (
    <>
      <div className="p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {orders.map((o) => {
          const days    = daysFromToday(o.scheduled_date);
          const urgent  = days !== null && days <= 2;
          const balance = (parseFloat(o.final_total) || 0) - (parseFloat(o.advance_paid) || 0);
          return (
            <div key={o.order_id} className={`rounded-xl border p-4 space-y-3 ${urgent ? 'border-orange-200 dark:border-orange-900/40 bg-orange-50/40 dark:bg-orange-900/10' : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800'}`}>
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-mono text-xs font-bold text-blue-600 dark:text-blue-400">{o.CustomerOrderId}</p>
                  <p className="font-semibold text-slate-800 dark:text-white text-sm mt-0.5 truncate">{o.CustomerName}</p>
                  <p className="text-xs text-slate-400">{o.CustomerLedgerMobile ?? ''}</p>
                </div>
                <UrgencyBadge dateStr={o.scheduled_date} />
              </div>

              <div className="text-xs space-y-1.5 text-slate-500 dark:text-slate-400">
                <div className="flex items-center gap-2">
                  <svg className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>
                  <span>Fitter: <span className="font-semibold text-slate-700 dark:text-slate-300">{o.fitter_name ?? '—'}</span></span>
                </div>
                <div className="flex items-center gap-2">
                  <svg className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="18" rx="2" /><path strokeLinecap="round" d="M16 2v4M8 2v4M3 10h18" /></svg>
                  <span>Dispatch: <span className="font-semibold text-slate-700 dark:text-slate-300">{fmtDate(o.scheduled_date)}{o.scheduled_at ? ` at ${o.scheduled_at}` : ''}</span></span>
                </div>
                <div className="flex items-center gap-2">
                  <svg className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                  <span>Balance: <span className="font-semibold text-orange-600 dark:text-orange-400">{fmtINR(balance)}</span></span>
                </div>
              </div>

              <div className="flex gap-1.5 text-[11px]">
                {o.email_sent_at
                  ? <span className="flex items-center gap-1 text-green-600 dark:text-green-400"><svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>Email sent</span>
                  : <span className="text-slate-400 dark:text-slate-500">Email not sent</span>}
                <span className="text-slate-300 dark:text-slate-600">·</span>
                {o.whatsapp_sent_at
                  ? <span className="flex items-center gap-1 text-green-600 dark:text-green-400"><svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>WA sent</span>
                  : <span className="text-slate-400 dark:text-slate-500">WA not sent</span>}
              </div>

              <div className="flex gap-2 pt-1">
                <button onClick={() => handleEmail(o.order_id)} disabled={sending[o.order_id]}
                  className="flex-1 py-2 rounded-lg bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-400 text-xs font-semibold hover:bg-blue-100 dark:hover:bg-blue-900/40 transition-colors cursor-pointer disabled:opacity-50">
                  {sending[o.order_id] ? 'Sending…' : o.email_sent_at ? 'Resend Email' : 'Send Email'}
                </button>
                {o.CustomerLedgerMobile && (
                  <a href={waLink(o.CustomerLedgerMobile, o.CustomerName, o.CustomerOrderId, o.scheduled_date)}
                    target="_blank" rel="noreferrer"
                    className="flex-1 py-2 rounded-lg bg-green-100 dark:bg-green-900/20 text-green-700 dark:text-green-400 text-xs font-semibold hover:bg-green-200 dark:hover:bg-green-900/40 transition-colors text-center">
                    WhatsApp
                  </a>
                )}
                <button onClick={() => onReassign(o)}
                  className="px-3 py-2 rounded-lg bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-400 text-xs font-semibold hover:bg-amber-100 dark:hover:bg-amber-900/40 transition-colors cursor-pointer whitespace-nowrap">
                  Reassign
                </button>
              </div>
            </div>
          );
        })}
      </div>
      <Pagination page={page} lastPage={lastPage} onPage={onPage} />
    </>
  );
}

// ─── Tab 3: Follow-ups (overdue) ──────────────────────────────────────────────
function FollowUpTab({ orders, onAssign, page, lastPage, onPage }) {
  if (orders.length === 0) return <EmptyState title="No overdue follow-ups" desc="Orders whose dispatch date has passed without being completed will appear here." />;
  return (
    <>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-slate-50 dark:bg-slate-700/50 border-b border-slate-200 dark:border-slate-700">
              {['Order', 'Customer', 'Phone', 'Dispatch Date', 'Overdue By', 'Fitter', 'Actions'].map((h) => (
                <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-slate-400 uppercase tracking-wider whitespace-nowrap">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {orders.map((o) => {
              const days = Math.abs(daysFromToday(o.scheduled_date) ?? 0);
              return (
                <tr key={o.order_id} className="border-b border-slate-100 dark:border-slate-700 hover:bg-red-50/30 dark:hover:bg-red-900/5 transition-colors">
                  <td className="px-4 py-3 font-mono text-xs font-bold text-blue-600 dark:text-blue-400">{o.CustomerOrderId}</td>
                  <td className="px-4 py-3 font-medium text-slate-800 dark:text-white">{o.CustomerName}</td>
                  <td className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400">{o.CustomerLedgerMobile ?? '—'}</td>
                  <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">{fmtDate(o.scheduled_date)}</td>
                  <td className="px-4 py-3"><span className="px-2 py-0.5 rounded-full text-xs font-bold bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400">{days}d overdue</span></td>
                  <td className="px-4 py-3 text-sm text-slate-600 dark:text-slate-400">{o.fitter_name ?? <span className="text-red-400 text-xs">Not set</span>}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      {o.CustomerLedgerMobile && (
                        <a href={waLink(o.CustomerLedgerMobile, o.CustomerName, o.CustomerOrderId, o.scheduled_date)}
                          target="_blank" rel="noreferrer"
                          className="px-3 py-1.5 rounded-lg bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 text-xs font-semibold hover:bg-green-200 transition-colors">
                          WhatsApp
                        </a>
                      )}
                      <button onClick={() => onAssign(o)}
                        className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap">
                        Reassign
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <Pagination page={page} lastPage={lastPage} onPage={onPage} />
    </>
  );
}

// ─── Tab 4: Completed (awaiting coordinator close) ────────────────────────────
function CompletedTab({ orders, onClose, page, lastPage, onPage }) {
  const [closing, setClosing] = useState({});

  async function handleClose(orderId) {
    setClosing((c) => ({ ...c, [orderId]: true }));
    try {
      await onClose(orderId);
    } catch {
      setClosing((c) => ({ ...c, [orderId]: false }));
    }
  }

  if (orders.length === 0) return <EmptyState title="No orders waiting to be closed" desc="Orders marked as done by the fitter will appear here for your final review and closure." />;

  return (
    <>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-slate-50 dark:bg-slate-700/50 border-b border-slate-200 dark:border-slate-700">
              {['Order', 'Customer', 'Fitter', 'Dispatch Date', 'Done On', 'Remarks', ''].map((h) => (
                <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-slate-400 uppercase tracking-wider whitespace-nowrap">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {orders.map((o) => (
              <tr key={o.order_id} className="border-b border-slate-100 dark:border-slate-700 hover:bg-green-50/20 dark:hover:bg-green-900/5 transition-colors">
                <td className="px-4 py-3 font-mono text-xs font-bold text-blue-600 dark:text-blue-400">{o.CustomerOrderId}</td>
                <td className="px-4 py-3 font-medium text-slate-800 dark:text-white">{o.CustomerName}</td>
                <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{o.fitter_name ?? '—'}</td>
                <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">{fmtDate(o.scheduled_date)}</td>
                <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">{fmtDate(o.completed_at)}</td>
                <td className="px-4 py-3 text-xs text-slate-500 max-w-[160px] truncate">{o.remarks ?? '—'}</td>
                <td className="px-4 py-3">
                  <button onClick={() => handleClose(o.order_id)} disabled={closing[o.order_id]}
                    className="px-4 py-1.5 rounded-lg bg-green-600 hover:bg-green-700 disabled:bg-slate-200 dark:disabled:bg-slate-700 disabled:cursor-not-allowed text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap">
                    {closing[o.order_id] ? 'Closing…' : 'Close Order'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pagination page={page} lastPage={lastPage} onPage={onPage} />
    </>
  );
}

// ─── Tab 5: Closed Orders ─────────────────────────────────────────────────────
function ClosedTab({ orders, page, lastPage, onPage }) {
  if (orders.length === 0) return <EmptyState title="No closed orders yet" desc="Orders confirmed complete by the coordinator will appear here." />;
  return (
    <>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-slate-50 dark:bg-slate-700/50 border-b border-slate-200 dark:border-slate-700">
              {['Order', 'Customer', 'Phone', 'Fitter', 'Dispatch Date', 'Done On', 'Remarks'].map((h) => (
                <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-slate-400 uppercase tracking-wider whitespace-nowrap">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {orders.map((o) => (
              <tr key={o.order_id} className="border-b border-slate-100 dark:border-slate-700 hover:bg-emerald-50/20 dark:hover:bg-emerald-900/5 transition-colors">
                <td className="px-4 py-3 font-mono text-xs font-bold text-blue-600 dark:text-blue-400">{o.CustomerOrderId}</td>
                <td className="px-4 py-3 font-medium text-slate-800 dark:text-white">{o.CustomerName}</td>
                <td className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400">{o.CustomerLedgerMobile ?? '—'}</td>
                <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{o.fitter_name ?? '—'}</td>
                <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">{fmtDate(o.scheduled_date)}</td>
                <td className="px-4 py-3 text-xs text-green-600 dark:text-green-400 font-semibold whitespace-nowrap">{fmtDate(o.completed_at)}</td>
                <td className="px-4 py-3 text-xs text-slate-500 max-w-[160px] truncate">{o.remarks ?? '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pagination page={page} lastPage={lastPage} onPage={onPage} />
    </>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
const TABS = [
  { id: 'pending',   label: 'Pending Assignment' },
  { id: 'assigned',  label: 'Assigned' },
  { id: 'followup',  label: 'Follow-ups' },
  { id: 'completed', label: 'Completed' },
  { id: 'closed',    label: 'Closed' },
];

const EMPTY_TAB = { data: [], page: 1, lastPage: 1, total: 0, loading: false };

export function CoordinatorPage() {
  const [tab,         setTab]         = useState('pending');
  const [fitters,     setFitters]     = useState([]);
  const [stats,       setStats]       = useState(null);
  const [tabState,    setTabState]    = useState({
    pending:   { ...EMPTY_TAB },
    assigned:  { ...EMPTY_TAB },
    followup:  { ...EMPTY_TAB },
    completed: { ...EMPTY_TAB },
    closed:    { ...EMPTY_TAB },
  });
  const [assignOrder, setAssignOrder] = useState(null);
  const [error,       setError]       = useState('');

  // ── Load one tab ───────────────────────────────────────────────────────────
  const loadTab = useCallback(async (tabId, page = 1) => {
    setTabState((prev) => ({ ...prev, [tabId]: { ...prev[tabId], loading: true } }));
    try {
      const res = await api.getCoordinatorOrders(tabId, page);
      setTabState((prev) => ({
        ...prev,
        [tabId]: {
          data:     res.data     ?? [],
          page:     res.current_page ?? page,
          lastPage: res.last_page    ?? 1,
          total:    res.total        ?? 0,
          loading:  false,
        },
      }));
    } catch (e) {
      setError(e.message || 'Failed to load orders.');
      setTabState((prev) => ({ ...prev, [tabId]: { ...prev[tabId], loading: false } }));
    }
  }, []);

  // ── Load stats ─────────────────────────────────────────────────────────────
  const loadStats = useCallback(async () => {
    try { setStats(await api.getCoordinatorStats()); }
    catch (e) { console.warn('stats API failed: ', e.message); }
  }, []);

  // ── Initial load ───────────────────────────────────────────────────────────
  useEffect(() => {
    loadStats();
    loadTab('pending');
    loadTab('followup');
    loadTab('closed'); 
    api.getFitters()
      .then((r) => setFitters(Array.isArray(r) ? r : r.data ?? []))
      .catch(() => {});
  }, [loadStats, loadTab]);

  // ── Tab switch — lazy fetch if empty ──────────────────────────────────────
  function handleTabChange(tabId) {
    setTab(tabId);
    const s = tabState[tabId];
    if (s.data.length === 0 && !s.loading) loadTab(tabId, 1);
  }

  // ── Refresh current tab + stats ───────────────────────────────────────────
  function handleRefresh() {
    setError('');
    loadStats();
    loadTab(tab, tabState[tab].page);
  }

  // ── Assign / reassign fitter ──────────────────────────────────────────────
  async function handleAssign(orderId, data) {
    await api.assignFitter(orderId, data);
    setAssignOrder(null);
    loadStats();
    loadTab('pending', 1);
    // Clear affected tabs — they reload lazily when next visited
    setTabState((prev) => ({
      ...prev,
      assigned: { ...EMPTY_TAB },
      followup: { ...EMPTY_TAB },
    }));
  }

  // ── Email sent optimistic update ──────────────────────────────────────────
  function handleEmailSent(orderId) {
    setTabState((prev) => ({
      ...prev,
      assigned: {
        ...prev.assigned,
        data: prev.assigned.data.map((o) =>
          o.order_id === orderId ? { ...o, email_sent_at: new Date().toISOString() } : o
        ),
      },
    }));
  }

  // ── Close order ───────────────────────────────────────────────────────────
  async function handleCloseOrder(orderId) {
    await api.closeOrder(orderId, { note: 'Order completed and closed by coordinator' });
    loadStats();
    // Remove from completed list immediately (optimistic), clear closed so it reloads
    setTabState((prev) => ({
      ...prev,
      completed: {
        ...prev.completed,
        data:  prev.completed.data.filter((o) => o.order_id !== orderId),
        total: Math.max(0, prev.completed.total - 1),
      },
      closed: { ...EMPTY_TAB },
    }));
  }

  const ts = tabState[tab];
  const tabCounts = {
    pending:   stats?.pending   ?? tabState.pending.total,
    assigned:  stats?.assigned  ?? tabState.assigned.total,
    followup:  stats?.followup  ?? tabState.followup.total,
    completed: stats?.completed ?? tabState.completed.total,
    closed:    stats?.closed    ?? tabState.closed.total,
  };

  return (
    <>
      {assignOrder && (
        <AssignModal order={assignOrder} fitters={fitters} onSave={handleAssign} onClose={() => setAssignOrder(null)} />
      )}

      <header className="bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 px-4 sm:px-6 py-4 sticky top-0 z-10 shadow-sm flex items-center justify-between gap-4">
        <div>
          <h1 className="text-base font-bold text-slate-800 dark:text-white">Coordinator Dashboard</h1>
          <p className="text-xs text-slate-400 dark:text-slate-500">Assign fitters, confirm dispatch dates, and track order completion</p>
        </div>
        <button onClick={handleRefresh}
          className="shrink-0 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-600 text-sm text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors cursor-pointer flex items-center gap-2">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
          Refresh
        </button>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 space-y-5">

        {error && (
          <div className="flex items-center justify-between gap-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl px-4 py-3">
            <p className="text-sm font-semibold text-red-700 dark:text-red-400">{error}</p>
            <button onClick={() => { setError(''); loadTab(tab); }}
              className="text-xs font-bold text-red-600 dark:text-red-400 underline cursor-pointer">Retry</button>
          </div>
        )}

        {/* Stats — each card is clickable and navigates to the matching tab */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
          <StatCard label="Pending Fitter" value={tabCounts.pending}       sub="need assignment"       color="orange" onClick={() => handleTabChange('pending')}   />
          <StatCard label="This Week"      value={stats?.this_week ?? '—'} sub="dispatching in 7 days" color="blue"   />
          <StatCard label="Today"          value={stats?.today ?? '—'}     sub="dispatching today"     color="red"    onClick={() => handleTabChange('assigned')}  />
          <StatCard label="Follow-ups"     value={tabCounts.followup}      sub="overdue orders"        color="red"    onClick={() => handleTabChange('followup')}  />
          <StatCard label="Closed"         value={tabCounts.closed}        sub="orders fully done"     color="green"  onClick={() => handleTabChange('closed')}    />
        </div>

        {/* Tab panel */}
        <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
          <div className="flex border-b border-slate-200 dark:border-slate-700 overflow-x-auto">
            {TABS.map((t) => (
              <button key={t.id} onClick={() => handleTabChange(t.id)}
                className={`px-4 sm:px-5 py-3.5 text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer border-b-2 flex items-center gap-1.5 ${
                  tab === t.id
                    ? 'border-blue-600 text-blue-600 dark:text-blue-400 bg-blue-50/50 dark:bg-blue-900/10'
                    : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/40'
                }`}>
                {t.label}
                {tabCounts[t.id] > 0 && (
                  <span className={`px-1.5 py-0.5 rounded-full text-[11px] font-bold ${
                    tab === t.id
                      ? 'bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300'
                      : t.id === 'followup'
                        ? 'bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400'
                        : t.id === 'closed'
                          ? 'bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400'
                          : 'bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400'
                  }`}>{tabCounts[t.id]}</span>
                )}
              </button>
            ))}
          </div>

          {ts.loading ? (
            <div className="flex items-center justify-center py-16">
              <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : (
            <>
              {tab === 'pending'   && <PendingTab   orders={ts.data} onAssign={setAssignOrder} page={ts.page} lastPage={ts.lastPage} onPage={(p) => loadTab('pending',   p)} />}
              {tab === 'assigned'  && <AssignedTab  orders={ts.data} onEmailSent={handleEmailSent} onReassign={setAssignOrder} page={ts.page} lastPage={ts.lastPage} onPage={(p) => loadTab('assigned',  p)} />}
              {tab === 'followup'  && <FollowUpTab  orders={ts.data} onAssign={setAssignOrder} page={ts.page} lastPage={ts.lastPage} onPage={(p) => loadTab('followup',  p)} />}
              {tab === 'completed' && <CompletedTab orders={ts.data} onClose={handleCloseOrder} page={ts.page} lastPage={ts.lastPage} onPage={(p) => loadTab('completed', p)} />}
              {tab === 'closed'    && <ClosedTab    orders={ts.data} page={ts.page} lastPage={ts.lastPage} onPage={(p) => loadTab('closed',    p)} />}
            </>
          )}
        </div>
      </div>
    </>
  );
}