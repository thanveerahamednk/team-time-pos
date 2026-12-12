import { menu } from '../data';
import { totals } from './domain';
import { localDay } from './employees';
import type { Order } from '../types';

export const MAX_REPORT_DAYS = 92;
export const SERVICES = ['Dine in', 'Takeaway', 'Drive-thru'] as const;

export type ReportFilters = { from: string; to: string; service: string; payment: string };

const round = (amount: number) => Math.round(amount * 1000) / 1000;
const share = (part: number, whole: number) => (whole ? round((part / whole) * 100) : 0);
const noon = (day: string) => new Date(`${day}T12:00:00`);
const orderDay = (order: Order) => localDay(new Date(order.createdAt));

/** Swaps a reversed range and caps it to the latest MAX_REPORT_DAYS days. */
export function normalizeRange(from: string, to: string) {
  const days = daysInRange(from, to);
  return { from: days[0], to: days[days.length - 1] };
}

/** Local calendar days from..to inclusive, capped to the latest MAX_REPORT_DAYS days. */
export function daysInRange(from: string, to: string) {
  const [start, end] = from <= to ? [from, to] : [to, from];
  const days: string[] = [];
  for (const date = noon(end); days.length < MAX_REPORT_DAYS; date.setDate(date.getDate() - 1)) {
    const day = localDay(date);
    if (day < start) break;
    days.unshift(day);
  }
  return days;
}

export function shiftDay(day: string, offset: number) {
  const date = noon(day);
  date.setDate(date.getDate() + offset);
  return localDay(date);
}

/** Range and service filters for every report; the payment filter is optional. */
export function rangeOrders(orders: Order[], filters: ReportFilters, usePayment = true) {
  return orders.filter((order) => {
    const day = orderDay(order);
    return (
      day >= filters.from &&
      day <= filters.to &&
      (filters.service === 'All services' || order.type === filters.service) &&
      (!usePayment ||
        filters.payment === 'All payments' ||
        (filters.payment === 'Paid' ? order.paid : !order.paid))
    );
  });
}

export const salesOrders = (orders: Order[], filters: ReportFilters) =>
  rangeOrders(orders, filters).filter((order) => order.status !== 'Cancelled');

/** Cancelled orders are never paid, so the payment filter does not apply. */
export const cancelledOrders = (orders: Order[], filters: ReportFilters) =>
  rangeOrders(orders, filters, false)
    .filter((order) => order.status === 'Cancelled')
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

export type DailyRow = {
  day: string;
  orders: number;
  items: number;
  net: number;
  tax: number;
  total: number;
  collected: number;
  unpaid: number;
  average: number;
  cancelled: number;
};

export function dailySales(orders: Order[], filters: ReportFilters): DailyRow[] {
  const sales = salesOrders(orders, filters);
  const cancelled = cancelledOrders(orders, filters);
  return daysInRange(filters.from, filters.to)
    .reverse()
    .map((day) => {
      const list = sales.filter((order) => orderDay(order) === day);
      const sums = list.reduce(
        (acc, order) => {
          const amounts = totals(order.items);
          acc.items += order.items.reduce((sum, item) => sum + item.quantity, 0);
          acc.net += amounts.subtotal;
          acc.tax += amounts.tax;
          acc.total += order.total;
          if (order.paid) acc.collected += order.total;
          else acc.unpaid += order.total;
          return acc;
        },
        { items: 0, net: 0, tax: 0, total: 0, collected: 0, unpaid: 0 },
      );
      return {
        day,
        orders: list.length,
        items: sums.items,
        net: round(sums.net),
        tax: round(sums.tax),
        total: round(sums.total),
        collected: round(sums.collected),
        unpaid: round(sums.unpaid),
        average: list.length ? round(sums.total / list.length) : 0,
        cancelled: cancelled.filter((order) => orderDay(order) === day).length,
      };
    });
}

export type ItemRow = {
  menuId: string;
  name: string;
  image?: string;
  category: string;
  quantity: number;
  orders: number;
  average: number;
  net: number;
  share: number;
};

export function itemSales(orders: Order[], filters: ReportFilters): ItemRow[] {
  const rows = new Map<string, ItemRow>();
  for (const order of salesOrders(orders, filters)) {
    const seen = new Set<string>();
    for (const item of order.items) {
      const dish = menu.find((entry) => entry.id === item.menuId);
      const row = rows.get(item.menuId) ?? {
        menuId: item.menuId,
        name: dish?.name ?? item.name,
        image: dish?.image,
        category: dish?.category ?? 'Other',
        quantity: 0,
        orders: 0,
        average: 0,
        net: 0,
        share: 0,
      };
      row.quantity += item.quantity;
      row.net += item.price * item.quantity;
      if (!seen.has(item.menuId)) row.orders += 1;
      seen.add(item.menuId);
      rows.set(item.menuId, row);
    }
  }
  const list = [...rows.values()];
  const whole = list.reduce((sum, row) => sum + row.net, 0);
  return list
    .map((row) => ({
      ...row,
      net: round(row.net),
      average: row.quantity ? round(row.net / row.quantity) : 0,
      share: share(row.net, whole),
    }))
    .sort((a, b) => b.quantity - a.quantity || b.net - a.net);
}

export type CategoryRow = {
  category: string;
  quantity: number;
  orders: number;
  net: number;
  share: number;
  topItem: string;
  topQuantity: number;
};

export function categorySales(orders: Order[], filters: ReportFilters): CategoryRow[] {
  const items = itemSales(orders, filters);
  const sales = salesOrders(orders, filters);
  const whole = items.reduce((sum, row) => sum + row.net, 0);
  const categories = [...new Set(items.map((row) => row.category))];
  return categories
    .map((category) => {
      const members = items.filter((row) => row.category === category);
      const ids = new Set(members.map((row) => row.menuId));
      const net = members.reduce((sum, row) => sum + row.net, 0);
      const top = members[0];
      return {
        category,
        quantity: members.reduce((sum, row) => sum + row.quantity, 0),
        orders: sales.filter((order) => order.items.some((item) => ids.has(item.menuId))).length,
        net: round(net),
        share: share(net, whole),
        topItem: top?.name ?? '',
        topQuantity: top?.quantity ?? 0,
      };
    })
    .sort((a, b) => b.net - a.net);
}

export type PaymentRow = {
  method: string;
  orders: number;
  total: number;
  share: number;
  average: number;
  services: Record<string, number>;
};

export function paymentSales(orders: Order[], filters: ReportFilters): PaymentRow[] {
  const sales = salesOrders(orders, filters);
  const whole = sales.reduce((sum, order) => sum + order.total, 0);
  const rows = new Map<string, Order[]>();
  for (const order of sales) {
    const method = order.paid ? order.payment : 'Unpaid';
    rows.set(method, [...(rows.get(method) ?? []), order]);
  }
  return [...rows.entries()]
    .map(([method, list]) => {
      const total = list.reduce((sum, order) => sum + order.total, 0);
      return {
        method,
        orders: list.length,
        total: round(total),
        share: share(total, whole),
        average: round(total / list.length),
        services: Object.fromEntries(
          SERVICES.map((service) => [
            service,
            round(
              list
                .filter((order) => order.type === service)
                .reduce((sum, order) => sum + order.total, 0),
            ),
          ]),
        ),
      };
    })
    .sort((a, b) => (a.method === 'Unpaid' ? 1 : b.method === 'Unpaid' ? -1 : b.total - a.total));
}

export type CancellationRow = Order & { minutes: number | null; itemsLabel: string };

export function cancellations(orders: Order[], filters: ReportFilters): CancellationRow[] {
  return cancelledOrders(orders, filters).map((order) => ({
    ...order,
    minutes: order.cancelledAt
      ? Math.max(
          0,
          Math.round(
            (new Date(order.cancelledAt).getTime() - new Date(order.createdAt).getTime()) / 60000,
          ),
        )
      : null,
    itemsLabel: order.items.map((item) => `${item.quantity}× ${item.name}`).join(', '),
  }));
}

export function toCsv(rows: (string | number)[][]) {
  return rows
    .map((row) =>
      row
        .map(
          (value) =>
            `"${String(value)
              .replace(/^[=+@-]/, "'$&")
              .replaceAll('"', '""')}"`,
        )
        .join(','),
    )
    .join('\r\n');
}

export function downloadCsv(filename: string, rows: (string | number)[][]) {
  const url = URL.createObjectURL(new Blob([toCsv(rows)], { type: 'text/csv;charset=utf-8;' }));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}
