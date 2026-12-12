import { useState, useMemo } from 'react';
import {
  ArrowRight,
  Check,
  LayoutGrid,
  List,
  Plus,
  Search,
  Sparkles,
  Utensils,
} from 'lucide-react';
import { menu } from '../../data';
import { money } from '../../lib/utils';
import { useStore } from '../../store';
import type { MenuItem, Order } from '../../types';
import { EmptyState } from '../common/Workspace';

function quickPicks(orders: Order[]) {
  const sold = new Map<string, number>();
  for (const order of orders) {
    if (order.status === 'Cancelled') continue;
    for (const { menuId, quantity } of order.items) {
      sold.set(menuId, (sold.get(menuId) ?? 0) + quantity);
    }
  }
  // Ties, including the first order of a new workspace, follow the restaurant menu.
  return [...menu].sort((a, b) => (sold.get(b.id) ?? 0) - (sold.get(a.id) ?? 0)).slice(0, 3);
}

function DishPhoto({ item }: { item: MenuItem }) {
  return (
    <img
      alt=""
      src={item.image}
      onError={(event) => {
        if (!event.currentTarget.src.endsWith('/teatime-login.png'))
          event.currentTarget.src = '/images/teatime-login.png';
      }}
    />
  );
}

type MenuProps = {
  orders: Order[];
  category: string;
  search: string;
  disabled: boolean;
  onReset: () => void;
};

export function SaleMenu({ orders, category, search, disabled, onReset }: MenuProps) {
  const [grid, setGrid] = useState(false);
  const cart = useStore((s) => s.cart);
  const addItem = useStore((s) => s.addItem);
  const picks = useMemo(() => quickPicks(orders), [orders]);
  const quantities = new Map(cart.map((item) => [item.menuId, item.quantity]));
  const query = search.trim().toLowerCase();
  const all = category === 'All items';
  const dishes = menu.filter(
    (item) => (all || item.category === category) && item.name.toLowerCase().includes(query),
  );
  function dishProps(item: MenuItem) {
    return {
      disabled: disabled || (quantities.get(item.id) ?? 0) >= 999,
      onClick: () => addItem({ menuId: item.id, name: item.name, price: item.price }),
    };
  }

  return (
    <section className="sale-menu" aria-label="Restaurant menu">
      {/* {all && !query && (
        <section className="quick-picks">
          <h2>
            <span className="sale-icon">
              <Sparkles size={16} />
            </span>
            Quick picks
          </h2>
          <div>
            {picks.map((item) => (
              <button key={item.id} aria-label={`Quick pick ${item.name}`} {...dishProps(item)}>
                <DishPhoto item={item} />
                <span>
                  <strong>{item.name}</strong>
                  {item.category}
                </span>
                <span className="quick-add" key={quantities.get(item.id) ?? 0}>
                  {quantities.has(item.id) ? (
                    <>
                      <Check size={14} /> {quantities.get(item.id)} added
                    </>
                  ) : (
                    <>
                      Add to order <ArrowRight size={14} />
                    </>
                  )}
                </span>
                <span className="quick-price">{money(item.price)}</span>
              </button>
            ))}
          </div>
        </section>
      )} */}
      <section className="sale-catalog">
        <header>
          <h2>
            <span className="sale-icon">
              <Utensils size={15} />
            </span>
            Menu
          </h2>
          <span className="sale-count">
            {dishes.length} {dishes.length === 1 ? 'item' : 'items'}
          </span>
          <div role="group" aria-label="Menu view">
            <button
              aria-label="List view"
              title="List view"
              aria-pressed={!grid}
              onClick={() => setGrid(false)}
            >
              <List size={16} />
            </button>
            <button
              aria-label="Grid view"
              title="Grid view"
              aria-pressed={grid}
              onClick={() => setGrid(true)}
            >
              <LayoutGrid size={15} />
            </button>
          </div>
        </header>
        <div
          className={`sale-dishes ${grid ? 'sale-grid' : ''}`}
          role="region"
          aria-label="Menu items"
          tabIndex={0}
          key={`${category}-${query}-${grid}`}
        >
          {dishes.length === 0 && (
            <EmptyState
              icon={Search}
              title="No dishes found"
              description="Try a different search or category."
            >
              <button onClick={onReset}>Show all items</button>
            </EmptyState>
          )}
          {dishes.map((item) => {
            const quantity = quantities.get(item.id);
            return (
              <button
                className="sale-dish"
                data-selected={!!quantity}
                key={item.id}
                aria-label={`Add ${item.name}`}
                {...dishProps(item)}
              >
                <DishPhoto item={item} />
                <span className="dish-info">
                  <strong>{item.name}</strong>
                  <span>{item.description}</span>
                </span>
                <span className="dish-category">{item.category}</span>
                <span className="dish-price">{money(item.price)}</span>
                <span className="dish-add" key={quantity ?? 0}>
                  {quantity ? (
                    <>
                      <Check size={14} />
                      {quantity} added
                    </>
                  ) : (
                    <>
                      <Plus size={14} />
                      Add
                    </>
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </section>
    </section>
  );
}
