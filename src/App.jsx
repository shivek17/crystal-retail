import { lazy, Suspense, useState, useEffect } from 'react';
import { OrderPage }   from './components/order/OrderPage';
import { AppLayout }   from './components/layout/AppLayout';
import { LoginPage }   from './components/auth/LoginPage';
import { getToken, clearAuth, api } from './services/api';

const OrderReceipt    = lazy(() => import('./components/order/OrderReceipt').then((m)        => ({ default: m.OrderReceipt })));
const OrdersListPage  = lazy(() => import('./components/orders/OrdersListPage').then((m)     => ({ default: m.OrdersListPage })));
const ProfilePage     = lazy(() => import('./components/profile/ProfilePage').then((m)       => ({ default: m.ProfilePage })));
const CoordinatorPage = lazy(() => import('./components/coordinator/CoordinatorPage').then((m)  => ({ default: m.CoordinatorPage })));
const SalesReportPage = lazy(() => import('./components/reports/SalesReportPage').then((m)   => ({ default: m.SalesReportPage })));
const UsersPage       = lazy(() => import('./components/users/UsersPage').then((m)           => ({ default: m.UsersPage })));
const FitterPage      = lazy(() => import('./components/fitter/FitterPage').then((m)         => ({ default: m.FitterPage })));

function getInitialRoute() {
  const params  = new URLSearchParams(window.location.search);
  const p       = params.get('p');
  const orderIdParam = params.get('order_id');

  // check named pages FIRST — edit also has order_id so must come before receipt check
  if (p === 'edit' && orderIdParam) return { page: 'edit',        orderId: parseInt(orderIdParam, 10) };
  if (p === 'orders')               return { page: 'orders',      orderId: null };
  if (p === 'coordinator')          return { page: 'coordinator', orderId: null };
  if (p === 'fitter')               return { page: 'fitter',      orderId: null };
  if (p === 'reports')              return { page: 'reports',     orderId: null };
  if (p === 'users')                return { page: 'users',       orderId: null };
  if (p === 'profile')              return { page: 'profile',     orderId: null };
  if (orderIdParam)                 return { page: 'receipt',     orderId: parseInt(orderIdParam, 10) };
  return { page: 'create', orderId: null };
}

function navigate(page, orderId = null) {
  let url = window.location.pathname;
  if (page === 'receipt' && orderId) url += `?order_id=${orderId}`;
  else if (page === 'orders')      url += '?p=orders';
  else if (page === 'coordinator') url += '?p=coordinator';
  else if (page === 'fitter')      url += '?p=fitter';
  else if (page === 'reports')     url += '?p=reports';
  else if (page === 'users')       url += '?p=users';
  else if (page === 'profile')     url += '?p=profile';
  else if (page === 'edit' && orderId) url += `?p=edit&order_id=${orderId}`;

  window.history.pushState({ page, orderId }, '', url);
}

const Spinner = () => (
  <div className="h-screen bg-slate-900 flex items-center justify-center">
    <div className="w-10 h-10 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
  </div>
);

export default function App() {
  const [route,    setRoute]    = useState(getInitialRoute);
  const [user,     setUser]     = useState(null);
  const [checking, setChecking] = useState(true);
  const [dark,     setDark]     = useState(() => localStorage.getItem('cf_theme') === 'dark');

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    localStorage.setItem('cf_theme', dark ? 'dark' : 'light');
  }, [dark]);

  const toggleDark = () => setDark((d) => !d);

  useEffect(() => {
    if (!getToken()) { setChecking(false); return; }
    api.me()
      .then((res) => setUser({ ...res.user, roles: res.roles ?? [] }))
      .catch(()   => clearAuth())
      .finally(()  => setChecking(false));
  }, []);

  useEffect(() => {
    const handler = () => setUser(null);
    window.addEventListener('auth:logout', handler);
    return () => window.removeEventListener('auth:logout', handler);
  }, []);

  useEffect(() => {
    const handler = (e) => setRoute(e.state ?? getInitialRoute());
    window.addEventListener('popstate', handler);
    return () => window.removeEventListener('popstate', handler);
  }, []);

  const go = (page, orderId = null) => {
    navigate(page, orderId);
    setRoute({ page, orderId });
  };

  useEffect(() => {
    if(!user) return;

    const roles  = user.roles ?? [];
    const isAdm  = roles.includes('admin');
    const isSal  = roles.includes('sales');
    const isCoord = roles.includes('coordinator');
    const isDisp = roles.includes('dispatcher');
    const isFit  = roles.includes('fitter');

    // Pure fitter: only fitter role, no other roles that grant broader access
    const isPureFitter = isFit && !isAdm && !isSal && !isCoord && !isDisp;

    // Admin without sales role should default to reports, not the create page
    if (isAdm && !isSal && route.page === 'create') {
      go('reports');
      return;
    }

    const restricted =
      (['reports', 'users'].includes(route.page) && !isAdm) ||
      (route.page === 'coordinator' && !isAdm && !isCoord) ||
      (route.page === 'fitter' && !isFit) ||
      (['create', 'edit'].includes(route.page) && !isAdm && !isSal) ||
      // pure fitters can only access 'fitter' and 'profile'
      (isPureFitter && !['fitter', 'profile'].includes(route.page));

    if (restricted) {
      if (isPureFitter) { go('fitter'); return; }
      if (isCoord && !isAdm && !isSal) { go('coordinator'); return; }
      const def = (isAdm || isSal) ? 'create' : 'orders';
      go(def);
    }
  }, [user, route.page]);

  const handleLogout = async () => {
    try { await api.logout(); } catch { /* ignore */ }
    clearAuth();
    setUser(null);
  };

  if (checking) return <Spinner />;
  if (!user)    return <LoginPage onLogin={setUser} />;

  const userRoles     = user?.roles ?? [];
  const isAdmin       = userRoles.includes('admin');
  const isSales       = userRoles.includes('sales');
  const isDispatcher  = userRoles.includes('dispatcher');
  const isCoordinator = userRoles.includes('coordinator');
  const isFitter      = userRoles.includes('fitter');
  const canAccess     = isAdmin || isSales || isDispatcher || isCoordinator || isFitter;

  if (!canAccess) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-900">
        <div className="text-center text-white">
          <p className="text-lg font-semibold">Access Denied</p>
          <p className="text-sm text-slate-400 mt-1">Your account does not have CRM access.</p>
          <button onClick={handleLogout} className="mt-4 px-4 py-2 bg-red-600 rounded-lg text-sm cursor-pointer">
            Logout
          </button>
        </div>
      </div>
    );
  }

  const activeNav = ['receipt', 'edit'].includes(route.page) ? 'orders' : route.page;

  return (
    <Suspense fallback={<Spinner />}>
      <AppLayout currentPage={activeNav} onNavigate={go} user={user} onLogout={handleLogout} dark={dark} onToggleDark={toggleDark}>

        {route.page === 'create' && isSales && (
          <OrderPage onOrderPlaced={(id) => go('receipt', id)} executiveName={user.name || ''} />
        )}

        {route.page === 'edit' && isSales && (
          <OrderPage editOrderId={route.orderId} onOrderPlaced={(id) => go('receipt', id)} executiveName={user.name || ''}/>
        )}

        {route.page === 'receipt' && (
          <OrderReceipt orderId={route.orderId} onBack={() => go('orders')}   isSales={isSales} onNewOrder={() => go('create')} />
        )}

        {/* {route.page === 'orders'      && <OrdersListPage onViewOrder={(id) => go('receipt', id)} onNewOrder={() => go('create')} />} */}
        {route.page === 'orders' && <OrdersListPage onViewOrder={(id) => go('receipt', id)} onNewOrder={() => go('create')} onEditOrder={(id) => go('edit', id)} userId={user.id} isSales={isSales} />}
        {route.page === 'coordinator' && (isAdmin || isCoordinator) && <CoordinatorPage />}
        {route.page === 'fitter'      && isFitter && <FitterPage user={user} />}
        {route.page === 'reports'     && isAdmin && <SalesReportPage />}
        {route.page === 'users'       && isAdmin && <UsersPage />}
        {route.page === 'profile'     && <ProfilePage user={user} />}

      </AppLayout>
    </Suspense>
  );
}