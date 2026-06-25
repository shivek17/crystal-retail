import { useState, useMemo, useEffect } from 'react';
import { api, toFrontendOrder } from '../../services/api';
import { formatINR } from '../../utils/currency';

const PER_PAGE = 15;

function fmt(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

function daysFromToday(dateStr) {
  if (!dateStr) return null;
  const d = new Date(dateStr); d.setHours(0,0,0,0);
  const t = new Date();        t.setHours(0,0,0,0);
  return Math.ceil((d - t) / 86400000);
}

function OrderStatusBadge({ order }) {
  const s = order.assignmentStatus;

  if (!s) {
    return <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400">Pending</span>;
  }
  if (s === 'closed') {
    return <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400">✓ Closed</span>;
  }
  if (s === 'completed') {
    return <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-teal-100 dark:bg-teal-900/30 text-teal-700 dark:text-teal-400">Fitting Done</span>;
  }
  // active assignment — show urgency if scheduled date is set
  const days = daysFromToday(order.scheduledDate);
  if (days === null) {
    return <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400">Assigned</span>;
  }
  if (days < 0)  return <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400">Overdue</span>;
  if (days === 0) return <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-400">Today</span>;
  return <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400">Dispatched</span>;
}

const OrderRow = ({ order, onView, onEdit, onDelete, userId }) => {
  const canEdit = onEdit && order.createdById === userId && !order.isAssigned;
  return (
    <tr className="hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors border-b border-slate-100 dark:border-slate-700 last:border-0">
      <td className="px-4 py-3">
        <button onClick={() => onView(order.order_id)}
          className="font-mono text-sm font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer">
          {order.orderNumber}
        </button>
        <div className="flex items-center gap-2 mt-0.5">
          <p className="text-xs text-slate-400 dark:text-slate-500">{fmt(order.date)}</p>
          {order.filesCount > 0 && (
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-400 dark:text-slate-500">
              <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
              </svg>
              {order.filesCount}
            </span>
          )}
        </div>
      </td>
      <td className="px-4 py-3">
        <p className="text-sm font-medium text-slate-800 dark:text-white">{order.customer?.name || '—'}</p>
        <p className="text-xs text-slate-400 dark:text-slate-500">{order.customer?.phone || ''}</p>
      </td>
      <td className="px-4 py-3 text-sm text-slate-600 dark:text-slate-400 hidden sm:table-cell">{order.salesExecutive || '—'}</td>
      <td className="px-4 py-3 text-sm text-right text-slate-700 dark:text-slate-300">
        {order.itemCount || 0} item{order.itemCount !== 1 ? 's' : ''}
      </td>
      <td className="px-4 py-3 text-sm text-right font-semibold text-slate-800 dark:text-white">
        {formatINR(order.finalTotal || 0)}
      </td>
      <td className="px-4 py-3">
        <OrderStatusBadge order={order} />
      </td>
      <td className="px-4 py-3 text-center">
        <div className="flex items-center justify-center gap-2">
          <button onClick={() => onView(order.order_id)}
            className="text-xs px-2.5 py-1 rounded-lg bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 hover:bg-blue-100 dark:hover:bg-blue-900/50 transition-colors cursor-pointer">
            View
          </button>
          {canEdit && (
            <button onClick={() => onEdit(order.order_id)}
              className="text-xs px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400 hover:bg-amber-100 dark:hover:bg-amber-900/50 transition-colors cursor-pointer">
              Edit
            </button>
          )}
          {canEdit && (
            <button onClick={() => onDelete(order)}
              className="text-xs px-2.5 py-1 rounded-lg bg-red-50 dark:bg-red-900/30 text-red-600 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-900/50 transition-colors cursor-pointer">
              Delete
            </button>
          )}
        </div>
      </td>
    </tr>
  );
};

export function OrdersListPage({ onViewOrder, onNewOrder, onEditOrder, userId, isSales }) {
  const [orders,        setOrders]        = useState([]);
  const [loading,       setLoading]       = useState(true);
  const [error,         setError]         = useState('');
  const [apiPage,       setApiPage]       = useState(1);
  const [lastPage,      setLastPage]      = useState(1);
  const [search,        setSearch]        = useState('');
  const [filter,        setFilter]        = useState('all');
  const [page,          setPage]          = useState(0);
  const [deleteTarget,  setDeleteTarget]  = useState(null); // order to delete
  const [deleting,      setDeleting]      = useState(false);

  useEffect(() => {
    setLoading(true);
    setError('');
    api.getOrders(apiPage)
      .then((res) => {
        setLastPage(res.last_page ?? 1);
        setOrders((res.data ?? []).map(toFrontendOrder));
      })
      .catch((err) => setError(err.message || 'Failed to load orders'))
      .finally(() => setLoading(false));
  }, [apiPage]);

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.deleteOrder(deleteTarget.order_id);
      setOrders((prev) => prev.filter((o) => o.order_id !== deleteTarget.order_id));
      setDeleteTarget(null);
    } catch (err) {
      setError(err.message || 'Failed to delete order');
    } finally {
      setDeleting(false);
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      if (q) {
        const match =
          o.orderNumber?.toLowerCase().includes(q) ||
          o.customer?.name?.toLowerCase().includes(q) ||
          o.customer?.phone?.includes(q) ||
          o.salesExecutive?.toLowerCase().includes(q);
        if (!match) return false;
      }
      if (filter === 'pending') return o.balanceAmount != null && o.balanceAmount > 0;
      if (filter === 'paid')    return o.balanceAmount != null && o.balanceAmount <= 0;
      return true;
    });
  }, [orders, search, filter]);

  const totalPages = Math.ceil(filtered.length / PER_PAGE);
  const pageOrders = useMemo(
    () => filtered.slice(page * PER_PAGE, (page + 1) * PER_PAGE),
    [filtered, page]
  );

  const handleSearch = (e) => { setSearch(e.target.value); setPage(0); };
  const handleFilter = (f)  => { setFilter(f); setPage(0); };

  const stats = useMemo(() => ({
    total:   orders.length,
    pending: orders.filter((o) => o.balanceAmount != null && o.balanceAmount > 0).length,
    revenue: orders.reduce((s, o) => s + (o.finalTotal || 0), 0),
  }), [orders]);

  return (
    <>
      {/* Delete confirmation modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4">
          <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl w-full max-w-sm p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center shrink-0">
                <svg className="w-5 h-5 text-red-600 dark:text-red-400" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-800 dark:text-white">Delete Order?</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">This cannot be undone.</p>
              </div>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-300 mb-5">
              You are about to delete order <span className="font-mono font-bold text-slate-800 dark:text-white">{deleteTarget.orderNumber}</span> for <span className="font-semibold">{deleteTarget.customer?.name}</span>. The order will be marked as deleted and removed from all views.
            </p>
            <div className="flex gap-3">
              <button onClick={() => setDeleteTarget(null)} disabled={deleting}
                className="flex-1 px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-600 text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors cursor-pointer disabled:opacity-50">
                Cancel
              </button>
              <button onClick={handleDeleteConfirm} disabled={deleting}
                className="flex-1 px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2">
                {deleting && <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />}
                {deleting ? 'Deleting…' : 'Delete Order'}
              </button>
            </div>
          </div>
        </div>
      )}

      <header className="bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 px-4 sm:px-6 py-4 flex items-center justify-between sticky top-0 z-10 shadow-sm">
        <div>
          <h1 className="text-base font-bold text-slate-800 dark:text-white">All Orders</h1>
          <p className="text-xs text-slate-400 dark:text-slate-500">{stats.total} orders &middot; {stats.pending} pending balance</p>
        </div>
        {isSales && (
          <button onClick={onNewOrder}
            className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors cursor-pointer shadow-sm">
            + New Order
          </button>
        )}
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 sm:py-6 space-y-5">

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[
            { label: 'Total Orders',    value: stats.total,              color: 'text-slate-800 dark:text-white' },
            { label: 'Pending Balance', value: stats.pending,            color: 'text-orange-500 dark:text-orange-400' },
            { label: 'Total Revenue',   value: formatINR(stats.revenue), color: 'text-green-600 dark:text-green-400' },
          ].map((s) => (
            <div key={s.label} className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm px-5 py-4">
              <p className="text-xs text-slate-400 dark:text-slate-500 font-semibold uppercase tracking-wider">{s.label}</p>
              <p className={`text-2xl font-bold mt-1 ${s.color}`}>{s.value}</p>
            </div>
          ))}
        </div>

        {/* Search + filter */}
        <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm p-4 flex flex-col sm:flex-row gap-3">
          <input type="text" value={search} onChange={handleSearch}
            placeholder="Search by order no., customer name, phone…"
            className="flex-1 px-4 py-2.5 border border-slate-200 dark:border-slate-600 rounded-lg text-sm bg-white dark:bg-slate-700 text-slate-800 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 outline-none focus:border-blue-400 transition-colors" />
          <div className="flex gap-2">
            {['all', 'pending', 'paid'].map((f) => (
              <button key={f} onClick={() => handleFilter(f)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer capitalize ${
                  filter === f
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-600'
                }`}>
                {f}
              </button>
            ))}
          </div>
        </div>

        {/* Error */}
        {error && (
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl px-4 py-3 text-sm text-red-600 dark:text-red-400">{error}</div>
        )}

        {/* Loading */}
        {loading && (
          <div className="flex items-center justify-center py-16">
            <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
          </div>
        )}

        {/* Table */}
        {!loading && (
          <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
            {pageOrders.length === 0 ? (
              <div className="text-center py-16 text-slate-500 dark:text-slate-400">
                <div className="text-4xl mb-3">📋</div>
                <p className="font-medium">{search ? `No orders match "${search}"` : 'No orders yet'}</p>
                {!search && isSales && (
                  <button onClick={onNewOrder}
                    className="mt-4 px-5 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold cursor-pointer hover:bg-blue-700 transition-colors">
                    Create First Order
                  </button>
                )}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-slate-50 dark:bg-slate-700/50 border-b border-slate-200 dark:border-slate-700">
                      {['Order No. / Date', 'Customer', 'Executive', 'Items', 'Total', 'Status', ''].map((h) => (
                        <th key={h} className={`px-4 py-3 text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider ${
                          ['Total', 'Items'].includes(h) ? 'text-right' : 'text-left'
                        } ${h === 'Executive' ? 'hidden sm:table-cell' : ''}`}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {pageOrders.map((order) => (
                      <OrderRow key={order.orderNumber} order={order} onView={onViewOrder} onEdit={onEditOrder} onDelete={setDeleteTarget} userId={userId} />
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Local pagination (within current API page) */}
            {totalPages > 1 && (
              <div className="border-t border-slate-100 dark:border-slate-700 px-4 py-3 flex items-center justify-between text-sm">
                <p className="text-slate-500 dark:text-slate-400">
                  Showing {page * PER_PAGE + 1}–{Math.min((page + 1) * PER_PAGE, filtered.length)} of {filtered.length}
                </p>
                <div className="flex gap-1">
                  <button onClick={() => setPage((p) => Math.max(0, p - 1))} disabled={page === 0}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-400 disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer">←</button>
                  <button onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))} disabled={page === totalPages - 1}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-400 disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer">→</button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* API page navigation */}
        {!loading && lastPage > 1 && (
          <div className="flex items-center justify-center gap-3">
            <button onClick={() => { setApiPage((p) => Math.max(1, p - 1)); setPage(0); }} disabled={apiPage === 1}
              className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-600 text-sm text-slate-600 dark:text-slate-400 disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer">
              ← Previous 20
            </button>
            <span className="text-sm text-slate-500 dark:text-slate-400">Page {apiPage} of {lastPage}</span>
            <button onClick={() => { setApiPage((p) => Math.min(lastPage, p + 1)); setPage(0); }} disabled={apiPage === lastPage}
              className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-600 text-sm text-slate-600 dark:text-slate-400 disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer">
              Next 20 →
            </button>
          </div>
        )}
      </div>
    </>
  );
}