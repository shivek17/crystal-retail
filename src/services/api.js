const BASE = import.meta.env.VITE_API_BASE_URL ?? '/api';

// ─── Token helpers (save/read/delete the login token) ────────────────────────
export function getToken()      { return sessionStorage.getItem('crystal_auth_token'); }
export function setToken(t)     { sessionStorage.setItem('crystal_auth_token', t); }
export function clearAuth() {
  sessionStorage.removeItem('crystal_auth_token');
  sessionStorage.removeItem('crystal_auth_user');
}

// ─── Core fetch wrapper ───────────────────────────────────────────────────────
// Every API call goes through this one function.
// It adds the auth token, parses JSON, and handles errors in one place.
async function request(method, path, body, signal) {
  const headers = { 'Content-Type': 'application/json', Accept: 'application/json' };
  const token = getToken();
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(BASE + path, {
    method,
    headers,
    signal,                                          // lets us cancel stale requests
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  // 401 on login = wrong credentials; 401 anywhere else = session expired
  if (res.status === 401) {
    if (path === '/login') {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.message || 'Invalid email or password.');
    }
    clearAuth();
    window.dispatchEvent(new Event('auth:logout'));
    throw new Error('Session expired. Please log in again.');
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || `Error ${res.status}`);
  return data;
}

// ─── All API endpoints ────────────────────────────────────────────────────────
export const api = {
  login:       (email, password) => request('POST', '/login',  { email, password }),
  logout:      ()                => request('POST', '/logout'),
  me:          ()                => request('GET',  '/me'),
  getItemById:  (id)           => request('GET',  `/items/${id}`),
  searchItems: (q, signal)       => request('GET',  `/items/search?q=${encodeURIComponent(q)}`, undefined, signal),
  searchCustomers: (q, signal)  => request('GET', `/customers/search?q=${encodeURIComponent(q)}`, undefined, signal),
  createOrder:  (payload)         => request('POST', '/orders', payload),
  updateOrder: (id, payload) => request('PATCH', `/orders/${id}`, payload),
  getOrders:    (page = 1)        => request('GET',  `/orders?page=${page}`),
  getOrderById: (id)              => request('GET',  `/orders/${id}`),
  changePassword: (data)          => request('POST', '/change-password', data),
  // User management (admin only)
  getUsers:       ()         => request('GET',    '/users'),
  createUser:     (data)     => request('POST',   '/users', data),
  updateUser:     (id, data) => request('PATCH',  `/users/${id}`, data),
  deactivateUser: (id)       => request('DELETE', `/users/${id}`),
  deleteOrder: (id) => request('DELETE', `/orders/${id}`),
  // Coordinator
  getCoordinatorOrders: (status = 'pending', page = 1) =>
    request('GET', `/coordinator/orders?status=${status}&page=${page}`),
  getCoordinatorStats: () => request('GET', '/coordinator/stats'),
  getFitters:           ()         => request('GET',   '/fitters'),
  assignFitter:         (id, data) => request('PATCH', `/orders/${id}/assign-fitter`, data),
  sendConfirmationEmail:(id)       => request('POST',  `/orders/${id}/send-confirmation`),
  closeOrder:           (id, data) => request('PATCH', `/orders/${id}/close`, data),
  // Fitter
  getFitterAssignments:          ()                    => request('GET',   '/fitter/assignments'),
  getCompletedFitterAssignments: ()                    => request('GET',   '/fitter/assignments?completed=1'),
  completeFitterTask:            (assignmentId, note)  => request('PATCH', `/fitter/assignments/${assignmentId}/complete`, { note }),
  getOrderFiles:        (orderId)  => request('GET',   `/orders/${orderId}/files`),
  uploadOrderFile: async (orderId, file) => {
    const headers = {};
    const token = getToken();
    if (token) headers['Authorization'] = `Bearer ${token}`;
    const form = new FormData();
    form.append('file', file);
    const res = await fetch(`${BASE}/orders/${orderId}/files`, { method: 'POST', headers, body: form });
    if (res.status === 401) { clearAuth(); window.dispatchEvent(new Event('auth:logout')); throw new Error('Session expired.'); }
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.message || `Error ${res.status}`);
    return data;
  },
  downloadOrderFile: async (orderId, fileId, fileName) => {
    const headers = {};
    const token = getToken();
    if (token) headers['Authorization'] = `Bearer ${token}`;
    const res = await fetch(`${BASE}/orders/${orderId}/files/${fileId}/download`, { headers });
    if (!res.ok) throw new Error('Download failed');
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  },
};

// ─── Build a browser-usable image URL from whatever Tally stores in ItemImage ─
export function getItemImageUrl(imagePath) {
  if (!imagePath) return null;
  if (imagePath.startsWith('http://') || imagePath.startsWith('https://')) return imagePath;
  if (imagePath.includes('\\') || /^[A-Za-z]:/.test(imagePath)) return null; // Windows path — not usable in browser
  const base = (import.meta.env.VITE_ITEM_IMAGE_BASE_URL ?? '').replace(/\/$/, '');
  return base ? `${base}/${imagePath}` : null;
}

// ─── Transform backend item to the shape the UI expects ───────────────────────
export function toProduct(item) {
  return {
    id:          String(item.ItemId),
    name:        item.ItemName      ?? '',
    price:       parseFloat(item.ItemPrice) || 0,
    itemAlias:   item.itemAlias     ?? '',
    ItemImage:   item.ItemImage     ?? null,
    category:    item.ItemSubGroup  ?? '',
    stock:       null,
    unit:        'Nos',
    description: item.itemDesc      ?? '',
  };
}


// ─── Transform backend order to the shape the UI expects ─────────────────────
export function toFrontendOrder(o) {
  const details        = o.order_details ?? [];
  const itemsSubtotal  = parseFloat(o.items_subtotal)       || 
   details.reduce((s, d) => {
    const price = parseFloat(d.product_price) || 0;
    const qty  = parseInt(d.product_quantity) || 1;
    const disc = parseFloat(d.productDiscount) || 0;
    const linePrice = price * qty;

    return s + linePrice - (linePrice * disc / 100);
   }, 0);

  const transport      = parseFloat(o.transport_charges)    || 0;
  const installation   = parseFloat(o.installation_charges) || 0;
  const orderDisc      = parseFloat(o.order_discount)       || 0;
  const discType       = o.order_discount_type              || 'flat';
  const discAmount     = discType === 'percent'
    ? itemsSubtotal * (orderDisc / 100)
    : Math.min(orderDisc, itemsSubtotal);
  const grandTotal     = itemsSubtotal - discAmount;
  const taxAmount      = parseFloat((grandTotal * 0.18).toFixed(2));
  const finalTotal     = o.final_total != null
    ? parseFloat(o.final_total) || 0
    : grandTotal + taxAmount + transport + installation;
  const advancePaid    = parseFloat(o.advance_paid) || 0;

  return {
    orderNumber:    o.CustomerOrderId,
    order_id:       o.order_id,
    createdById:    o.createdBy_retail ?? null,
    isAssigned:       !!o.is_assigned,
    assignmentStatus: o.assignment_status ?? null,
    fitterName:       o.fitter_name       ?? null,
    scheduledDate:    o.scheduled_date    ?? null,
    completedAt:      o.completed_at      ?? null,
    date:             o.CreatedTime ?? o.creation_date ?? null,
    salesExecutive: o.executive_name ?? '',
    itemCount:      o.order_details_count ?? details.length,
    filesCount:     o.files_count ?? 0,
    customer: {
      name:    o.CustomerName        ?? '',
      phone:   o.CustomerLedgerPhone ?? '',
      altPhone: o.CustomerLedgerAltPhone ?? '',
      email:   o.CustomerEmail       ?? '',
      gstNo:   o.CustomerGst         ?? '',
      address: o.CustomerAddress1    ?? '',
      notes:   o.CustomerNarration   ?? '',
    },
    items: details.map((d) => {
      const lineTotal = (parseFloat(d.product_price) || 0) * (parseInt(d.product_quantity) || 1);
      return {
        product: { id: String(d.order_details_id ?? d.order_id), name: d.product_name ?? '', price: parseFloat(d.product_price) || 0 },
        qty:        parseInt(d.product_quantity) || 1,
        description: d.ProductDescription ?? '',
        linePrice:  lineTotal,
        discAmount: 0,
        lineTotal,
      };
    }),
    subtotal:            itemsSubtotal,
    orderDiscountAmount: discAmount,
    grandTotal,
    taxAmount,
    finalTotal,
    advancePaid,
    balanceAmount:       finalTotal - advancePaid,
    transportAmount:     transport,
    installationAmount:  installation,
    payment: {
      advanceAmount:        '',
      advanceMode:          o.advance_mode      ?? 'Cash',
      advanceRef:           o.payment_reference ?? '',
      transportCharges:     '',
      installationCharges:  '',
    },
  };
}
