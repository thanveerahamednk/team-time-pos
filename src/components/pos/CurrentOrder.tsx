import {
  CarFront,
  ReceiptText,
  ShoppingBag,
  Trash2,
  UserRound,
  UtensilsCrossed,
} from 'lucide-react';
import { totals } from '../../lib/domain';
import { money } from '../../lib/utils';
import { useStore } from '../../store';
import { AnimatedMoney } from './AnimatedMoney';
import { QuantityEditor } from './QuantityEditor';

const services = [
  { label: 'Dine in', icon: UtensilsCrossed, placeholder: 'Guest name or table number' },
  { label: 'Takeaway', icon: ShoppingBag, placeholder: 'Guest name' },
  { label: 'Drive-thru', icon: CarFront, placeholder: 'Lane or vehicle number' },
];

type OrderProps = {
  service: string;
  onServiceChange: (service: string) => void;
  customer: string;
  onCustomerChange: (customer: string) => void;
  disabled: boolean;
};

export function CurrentOrder({
  service,
  onServiceChange,
  customer,
  onCustomerChange,
  disabled,
}: OrderProps) {
  const cart = useStore((s) => s.cart);
  const clear = useStore((s) => s.clearCart);
  const amount = totals(cart);
  const count = cart.reduce((sum, item) => sum + item.quantity, 0);
  return (
    <aside className="sale-order" aria-label="Current order">
      <header>
        <h2>
          <span className="sale-icon">
            <ReceiptText size={16} />
          </span>
          Current order
        </h2>
        <span className="sale-count" aria-live="polite">
          {count} {count === 1 ? 'item' : 'items'}
        </span>
        <button
          className="sale-clear"
          aria-label="Clear order"
          title="Clear order"
          onClick={clear}
          disabled={disabled || !count}
        >
          <Trash2 size={16} />
        </button>
      </header>
      <div className="sale-services" role="group" aria-label="Service type">
        {services.map(({ label, icon: Icon }) => (
          <button
            key={label}
            aria-pressed={service === label}
            disabled={disabled}
            onClick={() => onServiceChange(label)}
          >
            <Icon size={15} />
            {label}
          </button>
        ))}
      </div>
      <label className="sale-customer">
        <UserRound size={15} />
        <input
          aria-label="Guest name or table"
          maxLength={80}
          value={customer}
          disabled={disabled}
          placeholder={services.find((option) => option.label === service)?.placeholder}
          onChange={(e) => onCustomerChange(e.target.value)}
        />
      </label>
      <div className="sale-lines" role="region" aria-label="Bill items" tabIndex={0}>
        {cart.length === 0 ? (
          <div className="sale-empty">
            <span>
              <ShoppingBag size={26} strokeWidth={1.5} />
            </span>
            <strong>No items in this order</strong>
            <p>Select menu items to begin.</p>
          </div>
        ) : (
          cart.map((item) => (
            <div className="cart-item" key={item.menuId}>
              <div>
                <strong>{item.name}</strong>
                <span>{money(item.price)} each</span>
              </div>
              <QuantityEditor item={item} disabled={disabled} />
              <strong key={item.quantity}>{money(item.price * item.quantity)}</strong>
            </div>
          ))
        )}
      </div>
      <section className="sale-summary" aria-label="Order summary">
        <div>
          <span>Subtotal</span>
          <span>{money(amount.subtotal)}</span>
        </div>
        <div>
          <span>GST (5%)</span>
          <span>{money(amount.tax)}</span>
        </div>
        <div className="order-total" aria-live="polite" aria-atomic="true">
          <span>Total amount</span>
          <AnimatedMoney value={amount.total} />
        </div>
      </section>
    </aside>
  );
}
