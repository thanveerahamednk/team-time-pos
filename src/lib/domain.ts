import type { CartItem, Order, Snapshot } from '../types';
import { CURRENCY } from '../config';
import { menu } from '../data';
import { menuRecipes } from './recipes';
export class OrderError extends Error {}
const precision = 10 ** CURRENCY.fractionDigits;
const roundMoney = (amount: number) => Math.round(amount * precision) / precision;
export function totals(items: CartItem[]) {
  const subtotal = roundMoney(items.reduce((s, i) => s + i.price * i.quantity, 0));
  const tax = roundMoney(subtotal * 0.05);
  return { subtotal, tax, total: roundMoney(subtotal + tax) };
}
export function receiveShipment(snapshot: Snapshot, id: string, quantity: number) {
  if (!Number.isFinite(quantity) || quantity <= 0) throw new Error('Enter a positive quantity.');
  const shipment = snapshot.shipments.find((s) => s.id === id);
  if (!shipment || shipment.status === 'Received')
    throw new Error('Shipment already received or missing.');
  const item = snapshot.inventory.find((i) => i.id === shipment.itemId);
  if (!item) throw new Error('Inventory item missing.');
  item.qty += quantity;
  shipment.receivedQuantity = quantity;
  shipment.status = 'Received';
  return snapshot;
}
export function nextStatus(status: Order['status']): Order['status'] {
  return {
    New: 'Preparing',
    Preparing: 'Ready',
    Ready: 'Completed',
    Completed: 'Completed',
    Cancelled: 'Cancelled',
  }[status] as Order['status'];
}

const roundStock = (amount: number) => Math.round(amount * 1_000_000) / 1_000_000;
function usageFor(items: CartItem[]) {
  const usage: Record<string, number> = {};
  const seen = new Set<string>();
  if (!items.length) throw new OrderError('Add at least one item to the order.');
  for (const item of items) {
    const dish = menu.find((entry) => entry.id === item.menuId);
    const recipe = menuRecipes[item.menuId];
    if (
      !dish ||
      !recipe ||
      item.price !== dish.price ||
      seen.has(item.menuId) ||
      !Number.isInteger(item.quantity) ||
      item.quantity < 1 ||
      item.quantity > 999
    ) {
      throw new OrderError('Choose valid menu items and quantities between 1 and 999.');
    }
    seen.add(item.menuId);
    for (const [id, quantity] of Object.entries(recipe)) {
      usage[id] = roundStock((usage[id] || 0) + quantity * item.quantity);
    }
  }
  return usage;
}
function changeStock(snapshot: Snapshot, delta: Record<string, number>) {
  // Validate every ingredient before changing any stock.
  for (const [id, quantity] of Object.entries(delta)) {
    if (!quantity) continue;
    const item = snapshot.inventory.find((entry) => entry.id === id);
    if (!item) throw new OrderError(`Missing inventory ingredient: ${id}.`);
    if (quantity > 0 && item.qty + 0.000001 < quantity) {
      throw new OrderError(
        `Not enough ${item.name}: need ${quantity} ${item.unit}, available ${item.qty} ${item.unit}.`,
      );
    }
  }
  for (const [id, quantity] of Object.entries(delta)) {
    if (!quantity) continue;
    const item = snapshot.inventory.find((entry) => entry.id === id)!;
    item.qty = roundStock(item.qty - quantity);
  }
}
function findOrder(snapshot: Snapshot, id: string) {
  const order = snapshot.orders.find((entry) => entry.id === id);
  if (!order) throw new OrderError('This order no longer exists.');
  return order;
}
function editableOrder(snapshot: Snapshot, id: string) {
  const order = findOrder(snapshot, id);
  if (order.paid) throw new OrderError('Paid orders cannot be changed.');
  if (order.status !== 'New' && order.status !== 'Preparing') {
    throw new OrderError('Only New or Preparing orders can be changed.');
  }
  return order;
}
export function placeOrder(snapshot: Snapshot, order: Order) {
  if (snapshot.orders.some((entry) => entry.id === order.id)) {
    throw new OrderError('This order has already been placed.');
  }
  if (order.status !== 'New') throw new OrderError('New orders must start in the New status.');
  const usage = usageFor(order.items);
  changeStock(snapshot, usage);
  snapshot.orders.unshift({ ...order, total: totals(order.items).total, stockUsage: usage });
  return snapshot;
}
export function editOrder(
  snapshot: Snapshot,
  id: string,
  items: CartItem[],
  details?: { customer: string; type: string },
) {
  const order = editableOrder(snapshot, id);
  if (order.status === 'Preparing') {
    for (const before of order.items) {
      const after = items.find((item) => item.menuId === before.menuId);
      if (!after || after.quantity < before.quantity) {
        throw new OrderError('Preparation has started. You can only add items.');
      }
    }
    if (details && (details.customer !== order.customer || details.type !== order.type)) {
      throw new OrderError('Preparation has started. You can only add items.');
    }
  }
  const beforeUsage = usageFor(order.items);
  const afterUsage = usageFor(items);
  if (
    details &&
    (details.customer.trim().length > 80 ||
      !['Dine in', 'Takeaway', 'Drive-thru'].includes(details.type))
  ) {
    throw new OrderError('Enter a valid guest name and service type.');
  }
  const nextUsage: Record<string, number> = {};
  const delta: Record<string, number> = {};
  for (const ingredient of new Set([...Object.keys(beforeUsage), ...Object.keys(afterUsage)])) {
    const tracked = order.stockUsage?.[ingredient] || 0;
    // Older orders have no tracked deductions: restore only stock actually consumed.
    nextUsage[ingredient] = roundStock(
      Math.max(0, tracked + (afterUsage[ingredient] || 0) - (beforeUsage[ingredient] || 0)),
    );
    delta[ingredient] = roundStock(nextUsage[ingredient] - tracked);
  }
  changeStock(snapshot, delta);
  order.items = structuredClone(items);
  order.total = totals(items).total;
  order.stockUsage = nextUsage;
  if (details) {
    const customer = details.customer.trim();
    order.customer = customer || 'Walk-in guest';
    order.type = details.type;
  }
  return snapshot;
}
export function cancelOrder(snapshot: Snapshot, id: string) {
  const order = editableOrder(snapshot, id);
  if (order.status !== 'New') throw new OrderError('Only New orders can be cancelled.');
  changeStock(
    snapshot,
    Object.fromEntries(Object.entries(order.stockUsage || {}).map(([key, value]) => [key, -value])),
  );
  order.status = 'Cancelled';
  order.cancelledAt = new Date().toISOString();
  order.stockUsage = {};
  return snapshot;
}
export function advanceOrder(snapshot: Snapshot, id: string) {
  const order = findOrder(snapshot, id);
  if (order.status === 'Cancelled' || order.status === 'Completed')
    throw new OrderError('This order is already closed.');
  order.status = nextStatus(order.status);
  return snapshot;
}
export function collectOrder(
  snapshot: Snapshot,
  id: string,
  method: string,
  expectedTotal?: number,
) {
  const order = findOrder(snapshot, id);
  if (order.status === 'Cancelled') throw new OrderError('Cancelled orders cannot be paid.');
  if (order.paid) throw new OrderError('Payment has already been recorded.');
  if (expectedTotal !== undefined && order.total !== expectedTotal)
    throw new OrderError('The order total changed. Reopen payment to review the updated amount.');
  order.paid = true;
  order.payment = method;
  return snapshot;
}
