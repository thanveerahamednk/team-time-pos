import { describe, expect, it } from 'vitest';
import { initialSnapshot, menu } from '../data';
import type { CartItem, Order } from '../types';
import { advanceOrder, cancelOrder, collectOrder, editOrder, placeOrder, totals } from './domain';
import { menuRecipes } from './recipes';
import { upgradeSnapshot } from './storage';

const item = (id: string, quantity = 1): CartItem => {
  const dish = menu.find((entry) => entry.id === id)!;
  return { menuId: id, name: dish.name, price: dish.price, quantity };
};
const order = (items = [item('tea', 2)]): Order => ({
  id: 'TT-TEST',
  items,
  total: totals(items).total,
  customer: 'Table 2',
  type: 'Dine in',
  payment: 'Unpaid',
  paid: false,
  status: 'New',
  createdAt: '2026-12-07T10:00:00.000Z',
});
const stock = (snapshot: typeof initialSnapshot, id: string) =>
  snapshot.inventory.find((entry) => entry.id === id)!.qty;

describe('order stock and lifecycle', () => {
  it('deducts the recipe for every menu item once, including shared ingredients', () => {
    const snapshot = structuredClone(initialSnapshot);
    const items = menu.map((dish) => item(dish.id, 2));
    placeOrder(snapshot, order(items));
    for (const ingredient of snapshot.inventory) {
      const used = Object.values(menuRecipes).reduce(
        (sum, recipe) => sum + (recipe[ingredient.id] || 0) * 2,
        0,
      );
      expect(ingredient.qty).toBeCloseTo(stock(initialSnapshot, ingredient.id) - used, 6);
    }
    const after = structuredClone(snapshot);
    expect(() => placeOrder(snapshot, order(items))).toThrow('already been placed');
    expect(snapshot).toEqual(after);
  });
  it('updates only the stock difference and restores cancellation exactly once', () => {
    const snapshot = placeOrder(structuredClone(initialSnapshot), order());
    editOrder(snapshot, 'TT-TEST', [item('tea'), item('coffee', 2)], {
      customer: 'Table 9',
      type: 'Takeaway',
    });
    expect(stock(snapshot, 'milk')).toBe(29.85);
    expect(stock(snapshot, 'coffee-base')).toBe(3.5);
    expect(snapshot.orders[0]).toMatchObject({
      total: 215.25,
      customer: 'Table 9',
      type: 'Takeaway',
    });
    cancelOrder(snapshot, 'TT-TEST');
    expect(snapshot.inventory).toEqual(initialSnapshot.inventory);
    expect(snapshot.orders[0]).toMatchObject({ status: 'Cancelled', stockUsage: {} });
    expect(snapshot.orders[0].cancelledAt).toBeTruthy();
    expect(() => cancelOrder(snapshot, 'TT-TEST')).toThrow();
    expect(() => collectOrder(snapshot, 'TT-TEST', 'Cash')).toThrow('Cancelled');
    expect(() => advanceOrder(snapshot, 'TT-TEST')).toThrow('closed');
    expect(snapshot.inventory).toEqual(initialSnapshot.inventory);
  });
  it('allows additions while preparing, rejects reductions, removal and cancellation', () => {
    const snapshot = placeOrder(structuredClone(initialSnapshot), order());
    advanceOrder(snapshot, 'TT-TEST');
    editOrder(snapshot, 'TT-TEST', [item('tea', 3), item('coffee')]);
    expect(stock(snapshot, 'milk')).toBe(29.55);
    expect(stock(snapshot, 'coffee-base')).toBe(3.75);
    const before = structuredClone(snapshot);
    expect(() => editOrder(snapshot, 'TT-TEST', [item('tea', 2), item('coffee')])).toThrow(
      'only add',
    );
    expect(() => editOrder(snapshot, 'TT-TEST', [item('coffee')])).toThrow('only add');
    expect(() => cancelOrder(snapshot, 'TT-TEST')).toThrow('Only New');
    expect(snapshot).toEqual(before);
    advanceOrder(snapshot, 'TT-TEST');
    expect(() => editOrder(snapshot, 'TT-TEST', [item('tea', 4), item('coffee')])).toThrow();
    advanceOrder(snapshot, 'TT-TEST');
    expect(() => editOrder(snapshot, 'TT-TEST', [item('tea', 4), item('coffee')])).toThrow();
    expect(stock(snapshot, 'milk')).toBe(29.55);
  });
  it('locks paid orders and rejects collection after an intervening edit', () => {
    const snapshot = placeOrder(structuredClone(initialSnapshot), order());
    const originalTotal = snapshot.orders[0].total;
    editOrder(snapshot, 'TT-TEST', [item('tea', 3)]);
    expect(() => collectOrder(snapshot, 'TT-TEST', 'Cash', originalTotal)).toThrow('total changed');
    collectOrder(snapshot, 'TT-TEST', 'Cash', snapshot.orders[0].total);
    const before = structuredClone(snapshot);
    expect(() => editOrder(snapshot, 'TT-TEST', [item('tea', 4)])).toThrow('Paid');
    expect(() => cancelOrder(snapshot, 'TT-TEST')).toThrow('Paid');
    expect(() => collectOrder(snapshot, 'TT-TEST', 'Cash')).toThrow('already');
    expect(snapshot).toEqual(before);
  });
  it('rejects shortages and invalid quantities without partially changing stock or orders', () => {
    const snapshot = structuredClone(initialSnapshot);
    const before = structuredClone(snapshot);
    expect(() => placeOrder(snapshot, order([item('tea'), item('coffee', 17)]))).toThrow(
      'Not enough Cold Coffee Base',
    );
    expect(snapshot).toEqual(before);
    for (const quantity of [0, -1, 1.5, NaN, Infinity, 1000]) {
      expect(() => placeOrder(snapshot, order([item('tea', quantity)]))).toThrow();
      expect(snapshot).toEqual(before);
    }
    placeOrder(snapshot, order());
    const placed = structuredClone(snapshot);
    expect(() => editOrder(snapshot, 'TT-TEST', [item('coffee', 17)])).toThrow('Not enough');
    expect(() =>
      editOrder(snapshot, 'TT-TEST', [item('tea', 3)], { customer: 'Table', type: 'Invalid' }),
    ).toThrow();
    expect(() => editOrder(snapshot, 'TT-TEST', [])).toThrow('at least one');
    expect(snapshot).toEqual(placed);
  });
  it('upgrades saved inventory without replacing quantities or inventing deductions for old orders', () => {
    const legacy = structuredClone(initialSnapshot);
    legacy.inventory = legacy.inventory.slice(0, 6);
    legacy.inventory[0].qty = 2.25;
    legacy.orders = [order()];
    const snapshot = upgradeSnapshot(legacy);
    expect(stock(snapshot, 'coffee-base')).toBe(2.25);
    expect(stock(snapshot, 'milk')).toBe(30);
    expect(upgradeSnapshot(snapshot)).toEqual(snapshot);
    editOrder(snapshot, 'TT-TEST', [item('tea')]);
    expect(stock(snapshot, 'milk')).toBe(30);
    editOrder(snapshot, 'TT-TEST', [item('tea', 2)]);
    expect(stock(snapshot, 'milk')).toBe(29.85);
    cancelOrder(snapshot, 'TT-TEST');
    expect(stock(snapshot, 'milk')).toBe(30);
    expect(stock(snapshot, 'coffee-base')).toBe(2.25);
  });
});
