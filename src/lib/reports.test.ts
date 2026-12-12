import { describe, expect, it } from 'vitest';
import {
  MAX_REPORT_DAYS,
  cancellations,
  categorySales,
  dailySales,
  daysInRange,
  itemSales,
  normalizeRange,
  paymentSales,
  salesOrders,
  toCsv,
} from './reports';
import { totals } from './domain';
import { menu } from '../data';
import type { Order } from '../types';

const dish = (id: string, quantity: number) => {
  const item = menu.find((entry) => entry.id === id)!;
  return { menuId: id, name: item.name, price: item.price, quantity };
};
let next = 0;
function order(
  local: [number, number, number, number],
  items: ReturnType<typeof dish>[],
  extra: Partial<Order> = {},
): Order {
  const [year, month, day, hour] = local;
  const created = new Date(year, month - 1, day, hour, 0);
  return {
    id: `T-${++next}`,
    items,
    total: totals(items).total,
    type: 'Dine in',
    customer: 'Guest',
    payment: 'Cash',
    paid: true,
    status: 'Completed',
    createdAt: created.toISOString(),
    ...extra,
  };
}

const orders: Order[] = [
  order([2026, 12, 10, 0], [dish('tea', 2), dish('samosa', 1)]),
  order([2026, 12, 10, 23], [dish('coffee', 1)], { payment: 'Card', type: 'Takeaway' }),
  order([2026, 12, 11, 12], [dish('tea', 1)], { paid: false, payment: 'Unpaid' }),
  order([2026, 12, 11, 13], [dish('burger', 3)], {
    status: 'Cancelled',
    paid: false,
    payment: 'Unpaid',
    cancelledAt: new Date(2026, 11, 11, 13, 12).toISOString(),
  }),
  order([2026, 12, 9, 23], [dish('tea', 5)]),
];
const all = {
  from: '2026-12-10',
  to: '2026-12-11',
  service: 'All services',
  payment: 'All payments',
};

describe('report ranges', () => {
  it('lists local days inclusively, swaps reversed ranges and caps long ones', () => {
    expect(daysInRange('2026-12-10', '2026-12-12')).toEqual([
      '2026-12-10',
      '2026-12-11',
      '2026-12-12',
    ]);
    expect(normalizeRange('2026-12-12', '2026-12-10')).toEqual({
      from: '2026-12-10',
      to: '2026-12-12',
    });
    const long = daysInRange('2025-01-01', '2026-12-12');
    expect(long).toHaveLength(MAX_REPORT_DAYS);
    expect(long.at(-1)).toBe('2026-12-12');
    expect(daysInRange('2026-03-28', '2026-04-01')).toHaveLength(5);
  });

  it('uses local calendar days at range edges and excludes cancelled from sales', () => {
    const ids = salesOrders(orders, all).map((item) => item.id);
    expect(ids).toEqual(['T-1', 'T-2', 'T-3']);
    expect(salesOrders(orders, { ...all, payment: 'Paid' })).toHaveLength(2);
    expect(salesOrders(orders, { ...all, service: 'Takeaway' })).toHaveLength(1);
  });
});

describe('report tables', () => {
  it('builds one daily row per day, newest first, including empty days', () => {
    const rows = dailySales(orders, { ...all, to: '2026-12-12' });
    expect(rows.map((row) => row.day)).toEqual(['2026-12-12', '2026-12-11', '2026-12-10']);
    expect(rows[0]).toMatchObject({ orders: 0, total: 0, average: 0, cancelled: 0 });
    const day = rows[2];
    const expected = orders[0].total + orders[1].total;
    expect(day.orders).toBe(2);
    expect(day.items).toBe(4);
    expect(day.total).toBeCloseTo(expected, 3);
    expect(day.net + day.tax).toBeCloseTo(day.total, 3);
    expect(day.collected).toBeCloseTo(expected, 3);
    expect(rows[1]).toMatchObject({ orders: 1, cancelled: 1, collected: 0 });
    expect(rows[1].unpaid).toBeCloseTo(orders[2].total, 3);
  });

  it('sums items and categories with shares totalling 100%', () => {
    const items = itemSales(orders, all);
    expect(items[0]).toMatchObject({ menuId: 'tea', quantity: 3, orders: 2 });
    expect(items.find((row) => row.menuId === 'burger')).toBeUndefined();
    expect(items.reduce((sum, row) => sum + row.share, 0)).toBeCloseTo(100, 1);
    const categories = categorySales(orders, all);
    const tea = categories.find((row) => row.category === 'Tea & coffee')!;
    expect(tea).toMatchObject({ quantity: 4, orders: 3, topItem: menu[0].name, topQuantity: 3 });
    expect(categories.reduce((sum, row) => sum + row.share, 0)).toBeCloseTo(100, 1);
  });

  it('cross-tabs payments by service and matches the overall total', () => {
    const rows = paymentSales(orders, all);
    expect(rows.map((row) => row.method)).toEqual(['Card', 'Cash', 'Unpaid']);
    const overall = salesOrders(orders, all).reduce((sum, item) => sum + item.total, 0);
    expect(rows.reduce((sum, row) => sum + row.total, 0)).toBeCloseTo(overall, 3);
    for (const row of rows) {
      const services = Object.values(row.services).reduce((sum, value) => sum + value, 0);
      expect(services).toBeCloseTo(row.total, 3);
    }
    expect(rows.find((row) => row.method === 'Card')!.services.Takeaway).toBe(orders[1].total);
  });

  it('lists cancellations regardless of the payment filter', () => {
    const rows = cancellations(orders, { ...all, payment: 'Paid' });
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ id: 'T-4', minutes: 12 });
    expect(rows[0].itemsLabel).toBe(`3× ${menu.find((m) => m.id === 'burger')!.name}`);
  });

  it('escapes CSV values and spreadsheet formulas', () => {
    expect(toCsv([['a"b', '=SUM(A1)', 3]])).toBe('"a""b","\'=SUM(A1)","3"');
  });
});
