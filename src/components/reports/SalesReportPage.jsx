import { useState, useEffect, useMemo } from 'react';
import { api, toFrontendOrder } from '../../services/api';

// ─── FY helpers ───────────────────────────────────────────────────────────────
function currentFY() {
  const now = new Date();
  const y   = now.getFullYear();
  return now.getMonth() >= 3 ? y : y - 1; // April = month 3
}
function fyLabel(startYear) {
  return `FY ${startYear}-${String(startYear + 1).slice(2)}`;
}
function inFY(dateStr, startYear) {
  if (!dateStr) return false;
  const d = new Date(dateStr);
  return d >= new Date(startYear, 3, 1) && d < new Date(startYear + 1, 3, 1);
}
const MONTHS = ['Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Mar'];
function monthKey(dateStr) { // returns 0-11 where 0=Apr
  const d = new Date(dateStr);
  const m = d.getMonth(); // 0=Jan
  return m >= 3 ? m - 3 : m + 9;
}

// ─── Formatters ───────────────────────────────────────────────────────────────
function fmtINR(n) {
  return '₹' + (parseFloat(n) || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 });
}

// ─── KPI card ─────────────────────────────────────────────────────────────────
function KpiCard({ label, value, sub, color = 'blue' }) {
  const map = {
    blue:   'from-blue-500 to-indigo-600',
    green:  'from-emerald-500 to-teal-600',
    orange: 'from-orange-500 to-amber-500',
    violet: 'from-violet-500 to-purple-600',
  };
  return (
    <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm p-5 overflow-hidden relative">
      <div className={`absolute top-0 right-0 w-24 h-24 rounded-full bg-gradient-to-br ${map[color]} opacity-10 translate-x-8 -translate-y-8`} />
      <p className="text-[11px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500">{label}</p>
      <p className="text-2xl sm:text-3xl font-black text-slate-800 dark:text-white mt-1 leading-none">{value}</p>
      {sub && <p className="text-xs text-slate-400 dark:text-slate-500 mt-1.5">{sub}</p>}
    </div>
  );
}

// ─── CSS bar ──────────────────────────────────────────────────────────────────
function Bar({ pct, color = 'bg-blue-500' }) {
  return (
    <div className="w-full h-1.5 rounded-full bg-slate-100 dark:bg-slate-700 overflow-hidden">
      <div className={`h-full rounded-full transition-all duration-500 ${color}`} style={{ width: `${Math.max(pct, 0)}%` }} />
    </div>
  );
}

// ─── Skeleton loader ──────────────────────────────────────────────────────────
function Skeleton() {
  return (
    <div className="animate-pulse space-y-5">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[...Array(4)].map((_, i) => <div key={i} className="h-24 bg-slate-200 dark:bg-slate-700 rounded-xl" />)}
      </div>
      <div className="h-64 bg-slate-200 dark:bg-slate-700 rounded-xl" />
      <div className="h-48 bg-slate-200 dark:bg-slate-700 rounded-xl" />
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────
const FY_OPTIONS = [currentFY() - 1, currentFY()].reverse(); // current first

export function SalesReportPage() {
  const [fy,       setFy]       = useState(currentFY());
  const [allOrders, setAll]     = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [progress, setProgress] = useState(0);
  const [error,    setError]    = useState('');

  async function fetchAllOrders() {
    setLoading(true); setError(''); setAll([]); setProgress(0);
    try {
      let page = 1, last = 1, collected = [];
      do {
        const res = await api.getOrders(page);
        collected = [...collected, ...(res.data ?? [])];
        last = res.last_page ?? 1;
        setProgress(Math.round((page / last) * 100));
        page++;
      } while (page <= last && page <= 100);
      setAll(collected.map(toFrontendOrder));
    } catch (e) {
      setError(e.message || 'Failed to load orders.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { fetchAllOrders(); }, []);

  // Filter to selected FY
  const fyOrders = useMemo(
    () => allOrders.filter((o) => inFY(o.date, fy)),
    [allOrders, fy]
  );

  // Monthly aggregation
  const monthly = useMemo(() => {
    const data = Array.from({ length: 12 }, (_, i) => ({ month: MONTHS[i], orders: 0, revenue: 0 }));
    fyOrders.forEach((o) => {
      if (!o.date) return;
      const idx = monthKey(o.date);
      data[idx].orders++;
      data[idx].revenue += parseFloat(o.finalTotal) || 0;
    });
    return data;
  }, [fyOrders]);

  // Executive aggregation
  const executives = useMemo(() => {
    const map = {};
    fyOrders.forEach((o) => {
      const name = o.salesExecutive || '—';
      if (!map[name]) map[name] = { name, orders: 0, revenue: 0 };
      map[name].orders++;
      map[name].revenue += parseFloat(o.finalTotal) || 0;
    });
    return Object.values(map).sort((a, b) => b.revenue - a.revenue);
  }, [fyOrders]);

  // KPIs
  const totalRevenue = useMemo(() => fyOrders.reduce((s, o) => s + (parseFloat(o.finalTotal) || 0), 0), [fyOrders]);
  const totalOrders  = fyOrders.length;
  const avgValue     = totalOrders ? totalRevenue / totalOrders : 0;
  const maxMonth     = useMemo(() => monthly.reduce((best, m) => m.revenue > best.revenue ? m : best, monthly[0]), [monthly]);
  const maxRevenue   = useMemo(() => Math.max(...monthly.map((m) => m.revenue), 1), [monthly]);

  return (
    <>
      <header className="bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 px-4 sm:px-6 py-4 sticky top-0 z-10 shadow-sm flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-base font-bold text-slate-800 dark:text-white">Sales Report</h1>
          <p className="text-xs text-slate-400 dark:text-slate-500">Revenue and performance analytics by month and executive</p>
        </div>
        <div className="flex items-center gap-3">
          <select value={fy} onChange={(e) => setFy(Number(e.target.value))}
            className="px-3 py-2 border border-slate-200 dark:border-slate-600 rounded-lg text-sm bg-white dark:bg-slate-700 text-slate-800 dark:text-white outline-none focus:border-blue-400 cursor-pointer font-semibold">
            {FY_OPTIONS.map((y) => <option key={y} value={y}>{fyLabel(y)}</option>)}
          </select>
          <button onClick={fetchAllOrders} disabled={loading}
            className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-600 text-sm text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-40 transition-colors cursor-pointer">
            Refresh
          </button>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-5 space-y-6">

        {error && (
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl px-4 py-3 flex items-center justify-between gap-3">
            <p className="text-sm font-semibold text-red-700 dark:text-red-400">{error}</p>
            <button onClick={fetchAllOrders} className="text-xs font-bold text-red-600 underline cursor-pointer">Retry</button>
          </div>
        )}

        {/* Loading progress */}
        {loading && (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>Loading orders…</span>
              <span>{progress}%</span>
            </div>
            <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-700">
              <div className="h-full rounded-full bg-blue-500 transition-all duration-300" style={{ width: `${progress}%` }} />
            </div>
          </div>
        )}

        {loading ? <Skeleton /> : (
          <>
            {/* KPI row */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <KpiCard label="Total Revenue"  value={fmtINR(totalRevenue)} sub={`${fyLabel(fy)}`}            color="blue"   />
              <KpiCard label="Total Orders"   value={totalOrders}          sub="orders placed"                color="green"  />
              <KpiCard label="Avg Order Value" value={fmtINR(avgValue)}   sub="per order"                    color="orange" />
              <KpiCard label="Best Month"     value={maxMonth.month}       sub={fmtINR(maxMonth.revenue)}     color="violet" />
            </div>

            {/* Monthly performance */}
            <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-700">
                <h2 className="text-sm font-bold text-slate-800 dark:text-white">Monthly Performance — {fyLabel(fy)}</h2>
                <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">April to March (Indian financial year)</p>
              </div>

              {fyOrders.length === 0 ? (
                <div className="py-12 text-center">
                  <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">No orders found for {fyLabel(fy)}</p>
                  <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">Try selecting a different financial year</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-slate-50 dark:bg-slate-700/50">
                        {['Month', 'Orders', 'Revenue', 'Avg Value', '% of Annual', 'Revenue Bar'].map((h) => (
                          <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider whitespace-nowrap">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {monthly.map((m, i) => {
                        const pct     = totalRevenue > 0 ? (m.revenue / totalRevenue) * 100 : 0;
                        const barPct  = (m.revenue / maxRevenue) * 100;
                        const isMax   = m.revenue === maxRevenue && m.revenue > 0;
                        return (
                          <tr key={i} className={`border-b border-slate-100 dark:border-slate-700 ${isMax ? 'bg-blue-50/40 dark:bg-blue-900/10' : 'hover:bg-slate-50 dark:hover:bg-slate-700/30'} transition-colors`}>
                            <td className="px-4 py-3 font-semibold text-slate-700 dark:text-slate-300 whitespace-nowrap">
                              {m.month} {i >= 9 ? fy + 1 : fy}
                              {isMax && <span className="ml-2 px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300">Best</span>}
                            </td>
                            <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{m.orders || '—'}</td>
                            <td className="px-4 py-3 font-semibold text-slate-800 dark:text-white">{m.revenue > 0 ? fmtINR(m.revenue) : '—'}</td>
                            <td className="px-4 py-3 text-slate-500 dark:text-slate-400">{m.orders > 0 ? fmtINR(m.revenue / m.orders) : '—'}</td>
                            <td className="px-4 py-3 text-slate-500 dark:text-slate-400">{pct > 0 ? `${pct.toFixed(1)}%` : '—'}</td>
                            <td className="px-4 py-3 w-36">
                              <Bar pct={barPct} color={isMax ? 'bg-blue-500' : 'bg-slate-300 dark:bg-slate-600'} />
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                    <tfoot>
                      <tr className="bg-slate-50 dark:bg-slate-700/50 border-t-2 border-slate-200 dark:border-slate-600">
                        <td className="px-4 py-3 font-bold text-slate-800 dark:text-white text-xs uppercase tracking-wider">Total</td>
                        <td className="px-4 py-3 font-bold text-slate-800 dark:text-white">{totalOrders}</td>
                        <td className="px-4 py-3 font-bold text-slate-800 dark:text-white">{fmtINR(totalRevenue)}</td>
                        <td className="px-4 py-3 font-bold text-slate-800 dark:text-white">{fmtINR(avgValue)}</td>
                        <td className="px-4 py-3 font-bold text-slate-800 dark:text-white">100%</td>
                        <td className="px-4 py-3" />
                      </tr>
                    </tfoot>
                  </table>
                </div>
              )}
            </div>

            {/* Executive performance */}
            <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-700">
                <h2 className="text-sm font-bold text-slate-800 dark:text-white">Executive Performance — {fyLabel(fy)}</h2>
                <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">Sorted by total revenue</p>
              </div>

              {executives.length === 0 ? (
                <div className="py-12 text-center">
                  <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">No data available</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-slate-50 dark:bg-slate-700/50">
                        {['#', 'Executive', 'Orders', 'Revenue', 'Avg Value', 'Share', 'Revenue Bar'].map((h) => (
                          <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider whitespace-nowrap">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {executives.map((ex, i) => {
                        const share  = totalRevenue > 0 ? (ex.revenue / totalRevenue) * 100 : 0;
                        const barPct = totalRevenue > 0 ? share : 0;
                        const colors = ['bg-blue-500', 'bg-emerald-500', 'bg-violet-500', 'bg-orange-500', 'bg-pink-500'];
                        return (
                          <tr key={ex.name} className="border-b border-slate-100 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors">
                            <td className="px-4 py-3">
                              <span className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold text-white ${colors[i % colors.length]}`}>{i + 1}</span>
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-2.5">
                                <div className={`w-7 h-7 rounded-lg flex items-center justify-center text-white text-xs font-bold shrink-0 ${colors[i % colors.length]}`}>
                                  {ex.name !== '—' ? ex.name[0].toUpperCase() : '?'}
                                </div>
                                <span className="font-medium text-slate-800 dark:text-white">{ex.name}</span>
                              </div>
                            </td>
                            <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{ex.orders}</td>
                            <td className="px-4 py-3 font-semibold text-slate-800 dark:text-white">{fmtINR(ex.revenue)}</td>
                            <td className="px-4 py-3 text-slate-500 dark:text-slate-400">{fmtINR(ex.revenue / ex.orders)}</td>
                            <td className="px-4 py-3 text-slate-500 dark:text-slate-400">{share.toFixed(1)}%</td>
                            <td className="px-4 py-3 w-36">
                              <Bar pct={barPct} color={colors[i % colors.length]} />
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </>
  );
}