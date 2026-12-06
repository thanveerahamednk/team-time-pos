import type { CartItem, Order, Snapshot } from '../types';
export function totals(items: CartItem[]) {
  const subtotal = items.reduce((s, i) => s + i.price * i.quantity, 0);
  const tax = Math.round(subtotal * 5) / 100;
  return { subtotal, tax, total: Math.round((subtotal + tax) * 100) / 100 };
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
  return { New: 'Preparing', Preparing: 'Ready', Ready: 'Completed', Completed: 'Completed' }[
    status
  ] as Order['status'];
}
