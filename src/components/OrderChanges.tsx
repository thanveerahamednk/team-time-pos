import { useState } from 'react';
import { Minus, Plus, Pencil, Trash2 } from 'lucide-react';
import { Button } from './ui/button';
import { Dialog } from './ui/dialog';
import { menu } from '../data';
import { money } from '../lib/utils';
import { cancelOrder, editOrder, totals } from '../lib/domain';
import { useUpdateSnapshot } from '../lib/queries';
import { useStore } from '../store';
import type { Order } from '../types';

export function OrderChanges({ order }: { order: Order }) {
  const update = useUpdateSnapshot();
  const notify = useStore((state) => state.notify);
  const [editing, setEditing] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [customer, setCustomer] = useState('');
  const [service, setService] = useState('Dine in');
  if (order.paid || !['New', 'Preparing'].includes(order.status)) return null;
  const additionsOnly = order.status === 'Preparing';
  const items = menu
    .filter((item) => quantities[item.id] > 0)
    .map((item) => ({
      menuId: item.id,
      name: item.name,
      price: item.price,
      quantity: quantities[item.id],
    }));
  const hasChanges =
    items.some(
      (item) =>
        item.quantity !==
        (order.items.find((entry) => entry.menuId === item.menuId)?.quantity || 0),
    ) ||
    order.items.some((item) => !items.some((entry) => entry.menuId === item.menuId)) ||
    customer !== order.customer ||
    service !== order.type;
  async function save() {
    try {
      await update.mutateAsync((snapshot) =>
        editOrder(snapshot, order.id, items, { customer, type: service }),
      );
      setEditing(false);
      notify(
        additionsOnly ? 'Items added. Kitchen and stock updated.' : 'Order and stock updated.',
      );
    } catch {
      /* Shared error toast; keep the draft for retry. */
    }
  }
  async function cancel() {
    try {
      await update.mutateAsync((snapshot) => cancelOrder(snapshot, order.id));
      setCancelling(false);
      notify('Order cancelled. Reserved ingredients returned to stock.');
    } catch {
      /* Shared error toast. */
    }
  }
  return (
    <div className="order-change-actions">
      <Button
        variant="outline"
        size="sm"
        className={additionsOnly ? undefined : 'order-change-icon'}
        aria-label={additionsOnly ? 'Add items' : 'Edit order'}
        title={additionsOnly ? 'Add items' : 'Edit order'}
        disabled={update.isPending}
        onClick={() => {
          setQuantities(
            Object.fromEntries(order.items.map((item) => [item.menuId, item.quantity])),
          );
          setCustomer(order.customer);
          setService(order.type);
          setEditing(true);
        }}
      >
        {additionsOnly ? <Plus size={13} /> : <Pencil size={13} />}
        {additionsOnly && 'Add items'}
      </Button>
      {!additionsOnly && (
        <Button
          variant="outline"
          size="sm"
          className="order-change-icon"
          aria-label="Cancel order"
          title="Cancel order"
          disabled={update.isPending}
          onClick={() => setCancelling(true)}
        >
          <Trash2 size={13} />
        </Button>
      )}
      <Dialog
        open={editing}
        onOpenChange={(open) => {
          if (!update.isPending) setEditing(open);
        }}
        title={additionsOnly ? 'Add items to order' : 'Edit order'}
        description={`${order.id} · ${additionsOnly ? 'Preparation has started. Existing quantities cannot be reduced.' : 'Change items, quantities or guest details before preparation starts.'}`}
      >
        {!additionsOnly && (
          <div className="order-edit-details">
            <div className="field">
              <label htmlFor={`guest-${order.id}`}>Guest name or table</label>
              <input
                id={`guest-${order.id}`}
                value={customer}
                maxLength={80}
                disabled={update.isPending}
                onChange={(event) => setCustomer(event.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor={`service-${order.id}`}>Service type</label>
              <select
                id={`service-${order.id}`}
                value={service}
                disabled={update.isPending}
                onChange={(event) => setService(event.target.value)}
              >
                <option>Dine in</option>
                <option>Takeaway</option>
                <option>Drive-thru</option>
              </select>
            </div>
          </div>
        )}
        <div className="order-edit-items" role="region" aria-label="Edit order items" tabIndex={0}>
          {menu.map((item) => {
            const minimum = additionsOnly
              ? order.items.find((entry) => entry.menuId === item.id)?.quantity || 0
              : 0;
            const quantity = quantities[item.id] || 0;
            return (
              <div className="order-edit-item" key={item.id}>
                <div>
                  <strong>{item.name}</strong>
                  <span>{money(item.price)} each</span>
                </div>
                <div className="quantity-stepper">
                  <button
                    type="button"
                    aria-label={`Remove one ${item.name}`}
                    disabled={update.isPending || quantity <= minimum}
                    onClick={() =>
                      setQuantities((current) => ({ ...current, [item.id]: quantity - 1 }))
                    }
                  >
                    <Minus size={14} />
                  </button>
                  <input
                    aria-label={`${item.name} quantity`}
                    type="number"
                    min={minimum}
                    max={999}
                    step={1}
                    value={quantity}
                    disabled={update.isPending}
                    onChange={(event) =>
                      setQuantities((current) => ({
                        ...current,
                        [item.id]: Math.max(
                          minimum,
                          Math.min(999, Number(event.target.value) || 0),
                        ),
                      }))
                    }
                  />
                  <button
                    type="button"
                    aria-label={`Add one ${item.name}`}
                    disabled={update.isPending || quantity >= 999}
                    onClick={() =>
                      setQuantities((current) => ({ ...current, [item.id]: quantity + 1 }))
                    }
                  >
                    <Plus size={14} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
        <div className="order-edit-footer">
          <strong>Total {money(totals(items).total)}</strong>
          <Button
            disabled={update.isPending || !items.length || !hasChanges}
            onClick={() => void save()}
          >
            {additionsOnly ? 'Save added items' : 'Save order'}
          </Button>
        </div>
      </Dialog>
      <Dialog
        open={cancelling}
        onOpenChange={(open) => {
          if (!update.isPending) setCancelling(open);
        }}
        title="Cancel order?"
        description={`${order.id} · ${order.customer}`}
      >
        <p className="cancel-order-copy">
          Remove this order from the kitchen and return its reserved ingredients to stock?
        </p>
        <div className="order-edit-footer">
          <Button
            variant="outline"
            disabled={update.isPending}
            onClick={() => setCancelling(false)}
          >
            Keep order
          </Button>
          <Button disabled={update.isPending} onClick={() => void cancel()}>
            Confirm cancellation
          </Button>
        </div>
      </Dialog>
    </div>
  );
}
