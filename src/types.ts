export type MenuItem = {
  id: string;
  name: string;
  category: string;
  price: number;
  description: string;
  image: string;
};
export type CartItem = { menuId: string; name: string; price: number; quantity: number };
export type Order = {
  id: string;
  items: CartItem[];
  total: number;
  type: string;
  customer: string;
  payment: string;
  paid: boolean;
  status: 'New' | 'Preparing' | 'Ready' | 'Completed' | 'Cancelled';
  createdAt: string;
  cancelledAt?: string;
  stockUsage?: Record<string, number>;
};
export type InventoryItem = {
  id: string;
  name: string;
  category: string;
  unit: string;
  qty: number;
  min: number;
};
export type Shipment = {
  id: string;
  itemId: string;
  quantity: number;
  receivedQuantity?: number;
  supplier: string;
  priority: string;
  status: 'Pending' | 'Received';
  note?: string;
};
export type Snapshot = { inventory: InventoryItem[]; shipments: Shipment[]; orders: Order[] };
