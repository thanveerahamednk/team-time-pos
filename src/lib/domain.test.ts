import { describe, expect, it } from 'vitest';
import { totals, receiveShipment, nextStatus } from './domain';
import { initialSnapshot } from '../data';
describe('order totals', () => {
  it('adds GST once', () => {
    expect(
      totals([
        { menuId: 'tea', name: 'Chai', price: 25, quantity: 3 },
        { menuId: 'samosa', name: 'Samosa', price: 35, quantity: 1 },
      ]),
    ).toEqual({ subtotal: 110, tax: 5.5, total: 115.5 });
  });
  it('handles an empty order', () => {
    expect(totals([])).toEqual({ subtotal: 0, tax: 0, total: 0 });
  });
  it('keeps three-decimal Omani rial precision when calculating tax and totals', () => {
    expect(totals([{ menuId: 'tea', name: 'Chai', price: 1.234, quantity: 3 }])).toEqual({
      subtotal: 3.702,
      tax: 0.185,
      total: 3.887,
    });
    expect(totals([{ menuId: 'tea', name: 'Chai', price: 0.01, quantity: 1 }])).toEqual({
      subtotal: 0.01,
      tax: 0.001,
      total: 0.011,
    });
  });
});
describe('stock receiving', () => {
  it('adds actual delivered quantity and records a partial delivery', () => {
    const s = receiveShipment(structuredClone(initialSnapshot), 'INV-208', 12.5);
    expect(s.inventory[0].qty).toBe(16.5);
    expect(s.shipments[0]).toMatchObject({ receivedQuantity: 12.5, status: 'Received' });
  });
  it('prevents counting the same shipment twice', () => {
    const s = receiveShipment(structuredClone(initialSnapshot), 'INV-208', 20);
    expect(() => receiveShipment(s, 'INV-208', 20)).toThrow();
    expect(s.inventory[0].qty).toBe(24);
  });
  it.each([0, -1, NaN, Infinity])('rejects invalid received quantity %s', (quantity) => {
    expect(() => receiveShipment(structuredClone(initialSnapshot), 'INV-208', quantity)).toThrow();
  });
});
describe('kitchen workflow', () => {
  it('advances through all stages and keeps completed orders completed', () => {
    expect(nextStatus('New')).toBe('Preparing');
    expect(nextStatus('Preparing')).toBe('Ready');
    expect(nextStatus('Ready')).toBe('Completed');
    expect(nextStatus('Completed')).toBe('Completed');
  });
});
