import type { InventoryItem } from '../types';

// Usage per serving, expressed in each inventory row's stocking unit.
// Patties, wraps, buns and fries contain ten servings per pack/bag.
export const menuRecipes: Record<string, Record<string, number>> = {
  tea: { 'tea-leaves': 0.005, milk: 0.15, sugar: 0.01 },
  coffee: { 'coffee-base': 0.25 },
  samosa: { samosas: 1 },
  wrap: { paneer: 0.1, wraps: 0.1 },
  fries: { fries: 0.1 },
  burger: { paneer: 0.1, buns: 0.1 },
  lemon: { 'cooler-base': 0.2 },
  brownie: { brownies: 1 },
};

export const recipeInventory: InventoryItem[] = [
  { id: 'tea-leaves', name: 'Tea Leaves', category: 'Beverages', unit: 'kg', qty: 5, min: 1 },
  { id: 'milk', name: 'Milk', category: 'Beverages', unit: 'L', qty: 30, min: 5 },
  { id: 'sugar', name: 'Sugar', category: 'Beverages', unit: 'kg', qty: 10, min: 2 },
  { id: 'samosas', name: 'Samosas', category: 'Kitchen', unit: 'pcs', qty: 80, min: 15 },
  { id: 'cooler-base', name: 'Cooler Base', category: 'Beverages', unit: 'L', qty: 15, min: 3 },
  { id: 'brownies', name: 'Chocolate Brownies', category: 'Kitchen', unit: 'pcs', qty: 40, min: 8 },
];
