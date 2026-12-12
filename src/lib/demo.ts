import { initialSnapshot, menu } from '../data';
import { totals } from './domain';
import { menuRecipes } from './recipes';
import type { Order, Snapshot } from '../types';

// Applied once to a local workspace. Dates stay fixed after persistence.
export function populateDemo(snapshot: Snapshot, now = new Date()): Snapshot {
  if (snapshot.orders.some((order) => order.id.startsWith('TT-DEMO-'))) return snapshot;
  const next = structuredClone(snapshot);
  const services = ['Dine in', 'Takeaway', 'Drive-thru'];
  const methods = ['Cash', 'Card', 'UPI'];
  for (let index = 0; index < 48; index++) {
    const created = new Date(now);
    created.setDate(created.getDate() - Math.floor(index / 12));
    created.setHours(8 + (index % 12), (index * 7) % 60, 0, 0);
    if (created > now) created.setTime(now.getTime() - index * 60000);
    const items = [menu[index % menu.length], menu[(index + 3) % menu.length]].map(
      (dish, offset) => ({
        menuId: dish.id,
        name: dish.name,
        price: dish.price,
        quantity: 1 + ((index + offset) % 2),
      }),
    );
    const status: Order['status'] =
      index === 4
        ? 'Cancelled'
        : index < 2
          ? 'New'
          : index === 2
            ? 'Preparing'
            : index === 3
              ? 'Ready'
              : 'Completed';
    const paid = status !== 'Cancelled' && index % 5 !== 0 && index !== 1;
    const stockUsage: Record<string, number> = {};
    if (status !== 'Cancelled') {
      for (const item of items) {
        for (const [id, quantity] of Object.entries(menuRecipes[item.menuId])) {
          stockUsage[id] = (stockUsage[id] ?? 0) + quantity * item.quantity;
        }
      }
    }
    // Seeded inventory already represents stock on hand after these orders.
    next.orders.push({
      id: `TT-DEMO-${String(index + 1).padStart(4, '0')}`,
      items,
      total: totals(items).total,
      type: services[index % 3],
      customer:
        index % 3 === 0
          ? `Table ${(index % 8) + 1}`
          : ['Omar Hassan', 'Sara Ali', 'Walk-in guest'][index % 3],
      payment: paid ? methods[index % 3] : 'Unpaid',
      paid,
      status,
      stockUsage,
      createdAt: created.toISOString(),
      ...(status === 'Cancelled' ? { cancelledAt: created.toISOString() } : {}),
    });
  }
  next.orders.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  for (let index = 0; index < 8; index++) {
    const ingredient = next.inventory[index % next.inventory.length];
    next.shipments.push({
      id: `INV-DEMO-${index + 1}`,
      itemId: ingredient.id,
      quantity: 10 + index * 2,
      supplier: ['Muscat Food Supply', 'Al Wadi Wholesale', 'Metro Dairy Supply'][index % 3],
      priority: index % 3 === 0 ? 'Urgent' : 'Standard',
      status: index < 3 ? 'Received' : 'Pending',
      ...(index < 3 ? { receivedQuantity: 10 + index * 2 } : {}),
    });
  }
  return next;
}

const HISTORY_DAYS = 30;

function pick<T>(random: () => number, entries: [T, number][]) {
  let roll = random() * entries.reduce((sum, [, weight]) => sum + weight, 0);
  for (const [value, weight] of entries) {
    roll -= weight;
    if (roll < 0) return value;
  }
  return entries[entries.length - 1][0];
}

// Thirty days of completed history before today for reports. Deterministic per date;
// inventory is not deducted because seeded stock already represents current stock on hand.
export function populateReportHistory(snapshot: Snapshot, now = new Date()): Snapshot {
  if (snapshot.orders.some((order) => order.id.startsWith('TT-HIST-'))) return snapshot;
  const next = structuredClone(snapshot);
  let seed = 20261212;
  const random = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
  const dishes: [string, number][] = [
    ['tea', 30],
    ['coffee', 20],
    ['samosa', 16],
    ['fries', 12],
    ['wrap', 10],
    ['burger', 9],
    ['lemon', 8],
    ['brownie', 5],
  ];
  const names = ['Omar Hassan', 'Sara Ali', 'Fatma Said', 'Khalid Nasser', 'Walk-in guest'];
  let count = 0;
  for (let back = HISTORY_DAYS; back >= 1; back--) {
    const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() - back, 12);
    const weekend = day.getDay() === 5 || day.getDay() === 6;
    const orders = weekend ? 14 + Math.floor(random() * 7) : 8 + Math.floor(random() * 7);
    for (let index = 0; index < orders; index++) {
      const created = new Date(day);
      const hour = pick(random, [
        [8, 3],
        [9, 3],
        [10, 3],
        [11, 4],
        [12, 8],
        [13, 8],
        [14, 5],
        [15, 3],
        [16, 4],
        [17, 7],
        [18, 8],
        [19, 7],
        [20, 4],
        [21, 2],
      ]);
      created.setHours(hour, Math.floor(random() * 60), 0, 0);
      const lines = new Map<string, number>();
      const lineCount = 1 + Math.floor(random() * 4);
      for (let line = 0; line < lineCount; line++) {
        const id = pick(random, dishes);
        lines.set(id, (lines.get(id) ?? 0) + 1 + Math.floor(random() * 3));
      }
      const items = [...lines].map(([id, quantity]) => {
        const dish = menu.find((entry) => entry.id === id)!;
        return { menuId: dish.id, name: dish.name, price: dish.price, quantity };
      });
      const type = pick(random, [
        ['Dine in', 50],
        ['Takeaway', 35],
        ['Drive-thru', 15],
      ]);
      const cancelled = random() < 0.06;
      const payment = cancelled
        ? 'Unpaid'
        : pick(random, [
            ['Cash', 45],
            ['Card', 40],
            ['UPI', 10],
            ['Unpaid', 5],
          ]);
      const stockUsage: Record<string, number> = {};
      for (const item of items) {
        for (const [id, quantity] of Object.entries(menuRecipes[item.menuId] ?? {})) {
          stockUsage[id] = (stockUsage[id] ?? 0) + quantity * item.quantity;
        }
      }
      count++;
      next.orders.push({
        id: `TT-HIST-${String(count).padStart(4, '0')}`,
        items,
        total: totals(items).total,
        type,
        customer:
          type === 'Dine in'
            ? `Table ${1 + Math.floor(random() * 12)}`
            : names[Math.floor(random() * names.length)],
        payment,
        paid: payment !== 'Unpaid',
        status: cancelled ? 'Cancelled' : 'Completed',
        createdAt: created.toISOString(),
        ...(cancelled
          ? {
              stockUsage: {},
              cancelledAt: new Date(
                created.getTime() + (2 + Math.floor(random() * 24)) * 60000,
              ).toISOString(),
            }
          : { stockUsage }),
      });
    }
  }
  next.orders.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return next;
}

export function createDemoSnapshot(now = new Date()) {
  return populateReportHistory(populateDemo(initialSnapshot, now), now);
}
