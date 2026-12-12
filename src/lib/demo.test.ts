import { describe, expect, it } from 'vitest';
import { createDemoSnapshot, populateDemo, populateReportHistory } from './demo';
import { localDay } from './employees';
import { totals, cancelOrder } from './domain';
import { initialSnapshot } from '../data';

describe('fictional workspace', () => {
  it('populates reports, stock, delivery and order status tables with valid figures', () => {
    const now = new Date(2026, 11, 12, 15, 30);
    const result = createDemoSnapshot(now);
    expect(result.orders.filter((order) => order.id.startsWith('TT-DEMO-'))).toHaveLength(48);
    expect(new Set(result.orders.map((order) => order.id)).size).toBe(result.orders.length);
    expect(new Set(result.orders.map((order) => order.status)).size).toBe(5);
    expect(result.shipments.some((shipment) => shipment.status === 'Received')).toBe(true);
    for (const order of result.orders) {
      expect(order.total).toBe(totals(order.items).total);
      expect(new Date(order.createdAt).getTime()).toBeLessThanOrEqual(now.getTime());
    }
    expect(initialSnapshot.orders).toHaveLength(0);
  });
  it('adds thirty deterministic days of report history before today only', () => {
    const now = new Date(2026, 11, 12, 15, 30);
    const today = localDay(now);
    const withV1 = populateDemo(initialSnapshot, now);
    const result = populateReportHistory(withV1, now);
    const history = result.orders.filter((order) => order.id.startsWith('TT-HIST-'));
    expect(result.orders.filter((order) => order.id.startsWith('TT-DEMO-'))).toHaveLength(48);
    expect(populateReportHistory(result, now)).toBe(result);
    expect(populateReportHistory(withV1, now).orders).toEqual(result.orders);
    const days = new Set(history.map((order) => localDay(new Date(order.createdAt))));
    expect(days.size).toBe(30);
    expect(days.has(today)).toBe(false);
    expect(history.length).toBeGreaterThan(30 * 8);
    expect(result.inventory).toEqual(withV1.inventory);
    const cancelled = history.filter((order) => order.status === 'Cancelled');
    expect(cancelled.length).toBeGreaterThan(0);
    for (const order of cancelled) {
      expect(order.paid).toBe(false);
      expect(new Date(order.cancelledAt!).getTime()).toBeGreaterThan(
        new Date(order.createdAt).getTime(),
      );
    }
    for (const order of history) {
      expect(order.total).toBe(totals(order.items).total);
      if (order.status === 'Completed') expect(order.paid).toBe(order.payment !== 'Unpaid');
    }
    expect(new Set(history.map((order) => order.payment))).toEqual(
      new Set(['Cash', 'Card', 'UPI', 'Unpaid']),
    );
  });
  it('preserves existing records and supports cancellation of seeded unpaid orders', () => {
    const result = createDemoSnapshot();
    expect(populateDemo(result)).toBe(result);
    const order = result.orders.find((order) => order.status === 'New' && !order.paid)!;
    const cancelled = cancelOrder(structuredClone(result), order.id);
    expect(cancelled.orders.find((item) => item.id === order.id)?.status).toBe('Cancelled');
  });
});
