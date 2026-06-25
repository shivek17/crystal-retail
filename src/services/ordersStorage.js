// Service layer for order persistence.
// Swap the functions below with fetch() API calls when a backend is ready —
// the components above this layer don't change.

const STORAGE_KEY = 'crystal_crm_orders_v1';

function readAll() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
  } catch {
    return [];
  }
}

function writeAll(orders) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(orders));
}

export function saveOrder(order) {
  const all = readAll();
  const idx = all.findIndex((o) => o.orderNumber === order.orderNumber);
  if (idx >= 0) {
    all[idx] = order;
  } else {
    all.unshift(order); // newest first
  }
  writeAll(all);
  return order;
}

export function getAllOrders() {
  return readAll();
}

export function getOrderByNumber(orderNumber) {
  return readAll().find((o) => o.orderNumber === orderNumber) ?? null;
}

export function deleteOrder(orderNumber) {
  writeAll(readAll().filter((o) => o.orderNumber !== orderNumber));
}
