import { useEffect, useRef, useState } from 'react';
import {
  Search,
  Plus,
  Minus,
  ShoppingBag,
  Coffee,
  UtensilsCrossed,
  CarFront,
  ArrowRight,
  Trash2,
  Banknote,
  CreditCard,
  Smartphone,
  Check,
  ReceiptText,
  Printer,
  ChefHat,
} from 'lucide-react';
import { Button } from '../components/ui/button';
import { Dialog } from '../components/ui/dialog';
import { menu } from '../data';
import { useStore } from '../store';
import { useUpdateSnapshot } from '../lib/queries';
import { money } from '../lib/utils';
import { totals } from '../lib/domain';
import type { Order } from '../types';
const categories = ['All items', 'Tea & coffee', 'Quick bites', 'Meals', 'Coolers', 'Sweet treats'];
export function POS() {
  const searchRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const focusSearch = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      if (event.key === '/' && !target.closest('input, textarea, select, [contenteditable]')) {
        event.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener('keydown', focusSearch);
    return () => window.removeEventListener('keydown', focusSearch);
  }, []);
  const [category, setCategory] = useState('All items');
  const [search, setSearch] = useState('');
  const [type, setType] = useState('Dine in');
  const [customer, setCustomer] = useState('');
  const [checkout, setCheckout] = useState(false);
  const [payment, setPayment] = useState('UPI');
  const [receipt, setReceipt] = useState<Order | null>(null);
  const cart = useStore((s) => s.cart);
  const addItem = useStore((s) => s.addItem);
  const change = useStore((s) => s.changeQuantity);
  const clear = useStore((s) => s.clearCart);
  const notify = useStore((s) => s.notify);
  const update = useUpdateSnapshot();
  const amount = totals(cart);
  const count = cart.reduce((s, i) => s + i.quantity, 0);
  async function placeOrder(paid: boolean) {
    if (!cart.length || update.isPending) return;
    const order: Order = {
      id: `TT-${Date.now().toString().slice(-7)}-${Math.random().toString(36).slice(2, 5).toUpperCase()}`,
      items: structuredClone(cart),
      total: amount.total,
      type,
      customer: customer.trim() || 'Walk-in guest',
      payment: paid ? payment : 'Unpaid',
      paid,
      status: 'New',
      createdAt: new Date().toISOString(),
    };
    try {
      await update.mutateAsync((s) => ({ ...s, orders: [order, ...s.orders] }));
      clear();
      setCustomer('');
      setCheckout(false);
      setReceipt(order);
      notify(
        paid
          ? 'Payment recorded. Order sent to the kitchen.'
          : 'Order sent to the kitchen. Collect payment at the cashier.',
      );
    } catch {
      /* The mutation displays a recoverable error. */
    }
  }
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="page-kicker">LET’S MAKE SOMEONE’S DAY</div>
          <h1>
            Point of sale<span className="heading-dot">.</span>
          </h1>
          <p>Good food. Great service. One order at a time.</p>
        </div>
        <div className="heading-date">
          <span className="status-dot" />
          Accepting orders
        </div>
      </div>
      <div className="pos-layout">
        <section className="menu-section">
          <div className="menu-toolbar">
            <h2>
              Our menu <span>{menu.length} items</span>
            </h2>
            <div className="search-input">
              <Search size={17} />
              <input
                ref={searchRef}
                aria-label="Search menu"
                placeholder="Search something delicious…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <kbd>/</kbd>
            </div>
          </div>
          <div className="category-tabs" aria-label="Menu categories">
            {categories.map((c) => (
              <button
                key={c}
                onClick={() => setCategory(c)}
                className={category === c ? 'selected' : ''}
              >
                {c === 'All items' && <UtensilsCrossed size={15} />}
                {c}
              </button>
            ))}
          </div>
          <div className="menu-grid">
            {menu
              .filter(
                (i) =>
                  (category === 'All items' || i.category === category) &&
                  i.name.toLowerCase().includes(search.toLowerCase()),
              )
              .map((item) => {
                const quantity = cart.find((i) => i.menuId === item.id)?.quantity;
                return (
                  <button
                    className={`menu-card ${quantity ? 'in-cart' : ''}`}
                    key={item.id}
                    onClick={() => addItem({ menuId: item.id, name: item.name, price: item.price })}
                    aria-label={`Add ${item.name}`}
                  >
                    <div className="menu-image-wrap">
                      <img
                        src={item.image}
                        alt={item.name}
                        loading="lazy"
                        onError={(e) => {
                          e.currentTarget.src = '/images/teatime-login.png';
                        }}
                      />
                      <span className="veg-mark">
                        <i />
                      </span>
                      {quantity && <span className="item-quantity">{quantity} in order</span>}
                    </div>
                    <div className="menu-card-body">
                      <span className="menu-item-category">{item.category}</span>
                      <h3>{item.name}</h3>
                      <p>{item.description}</p>
                      <div>
                        <strong>{money(item.price)}</strong>
                        <span className="add-item">
                          <Plus size={18} />
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
          </div>
          {!menu.some(
            (i) =>
              (category === 'All items' || i.category === category) &&
              i.name.toLowerCase().includes(search.toLowerCase()),
          ) && (
            <div className="empty-state">
              <Search size={28} />
              <h3>No dishes found</h3>
              <p>Try a different search or category.</p>
            </div>
          )}
          <div className="menu-footnote">
            <Coffee size={16} />
            Every order is a chance to make someone feel at home.
          </div>
        </section>
        <aside className="order-panel">
          <div className="order-panel-header">
            <div>
              <h2>Current order</h2>
              <p>A little happiness, coming right up.</p>
            </div>
            <span className="order-count">{count.toString().padStart(2, '0')}</span>
          </div>
          <div className="service-types">
            {[
              { label: 'Dine in', icon: UtensilsCrossed },
              { label: 'Takeaway', icon: ShoppingBag },
              { label: 'Drive-thru', icon: CarFront },
            ].map(({ label, icon: Icon }) => (
              <button
                key={label}
                className={type === label ? 'selected' : ''}
                onClick={() => setType(label)}
              >
                <Icon size={16} />
                {label}
              </button>
            ))}
          </div>
          <div className="customer-field">
            <input
              aria-label="Guest name or table"
              placeholder={
                type === 'Dine in'
                  ? 'Guest name / table number (optional)'
                  : type === 'Drive-thru'
                    ? 'Lane / vehicle number (optional)'
                    : 'Guest name (optional)'
              }
              value={customer}
              maxLength={80}
              onChange={(e) => setCustomer(e.target.value)}
            />
          </div>
          <div className="cart-items">
            {cart.length ? (
              cart.map((item) => (
                <div className="cart-item" key={item.menuId}>
                  <div className="cart-item-top">
                    <strong>{item.name}</strong>
                    <span>{money(item.price * item.quantity)}</span>
                  </div>
                  <div className="cart-item-bottom">
                    <span>{money(item.price)} each</span>
                    <div className="quantity-stepper">
                      <button
                        onClick={() => change(item.menuId, -1)}
                        aria-label={`Remove one ${item.name}`}
                      >
                        <Minus size={13} />
                      </button>
                      <span>{item.quantity}</span>
                      <button
                        onClick={() => change(item.menuId, 1)}
                        aria-label={`Add one ${item.name}`}
                      >
                        <Plus size={13} />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="empty-cart">
                <span>
                  <ShoppingBag size={30} strokeWidth={1.3} />
                </span>
                <h3>A fresh start.</h3>
                <p>
                  Add something delicious
                  <br />
                  to begin your order.
                </p>
              </div>
            )}
          </div>
          <div className="order-summary">
            {cart.length > 0 && (
              <button className="clear-cart" onClick={clear}>
                <Trash2 size={13} />
                Clear order
              </button>
            )}
            <div>
              <span>Subtotal</span>
              <span>{money(amount.subtotal)}</span>
            </div>
            <div>
              <span>GST (5%)</span>
              <span>{money(amount.tax)}</span>
            </div>
            <div className="order-total">
              <strong>Total amount</strong>
              <strong>{money(amount.total)}</strong>
            </div>
            <Button
              className="w-full checkout-btn"
              disabled={!cart.length || update.isPending}
              onClick={() => setCheckout(true)}
            >
              Proceed to payment
              <ArrowRight size={18} />
            </Button>
            <button
              className="send-kitchen"
              disabled={!cart.length || update.isPending}
              onClick={() => void placeOrder(false)}
            >
              <ChefHat size={15} />
              Send to kitchen · Pay later
            </button>
            <p className="order-summary-note">Prices are in INR. GST added at checkout.</p>
          </div>
        </aside>
      </div>
      <Dialog
        open={checkout}
        onOpenChange={setCheckout}
        title="A great order, almost ready."
        description="Choose how your guest is paying."
      >
        <div className="checkout-total">
          <span>Total to collect</span>
          <strong>{money(amount.total)}</strong>
          <p>
            {count} items · {type}
          </p>
        </div>
        <div className="payment-options">
          {[
            { name: 'UPI', icon: Smartphone },
            { name: 'Card', icon: CreditCard },
            { name: 'Cash', icon: Banknote },
          ].map(({ name, icon: Icon }) => (
            <button
              key={name}
              className={payment === name ? 'selected' : ''}
              onClick={() => setPayment(name)}
            >
              <Icon size={24} />
              {name}
              {payment === name && <Check size={14} />}
            </button>
          ))}
        </div>
        <p className="payment-note">
          Confirm the payment on your terminal or with your guest before recording it here.
        </p>
        <Button
          className="w-full"
          disabled={update.isPending}
          onClick={() => void placeOrder(true)}
        >
          {update.isPending ? 'Saving order…' : `Record ${payment} payment`}
          <ArrowRight size={17} />
        </Button>
      </Dialog>
      <Dialog
        open={!!receipt}
        onOpenChange={(open) => {
          if (!open) setReceipt(null);
        }}
        title={receipt?.paid ? 'Payment recorded' : 'Order placed'}
        description="Thank you for making someone’s day."
      >
        {receipt && (
          <>
            <div className="receipt" id="printable-receipt">
              <Coffee size={28} />
              <h2>TeaTime Restaurant</h2>
              <p>Mumbai Central · Outlet #TT-001</p>
              <p>
                {receipt.id} · {new Date(receipt.createdAt).toLocaleString('en-IN')}
              </p>
              <hr />
              {receipt.items.map((i) => (
                <div key={i.menuId}>
                  <span>
                    {i.quantity} × {i.name}
                  </span>
                  <span>{money(i.quantity * i.price)}</span>
                </div>
              ))}
              <hr />
              <div>
                <span>Subtotal</span>
                <span>{money(totals(receipt.items).subtotal)}</span>
              </div>
              <div>
                <span>GST (5%)</span>
                <span>{money(totals(receipt.items).tax)}</span>
              </div>
              <div className="receipt-total">
                <strong>Total</strong>
                <strong>{money(receipt.total)}</strong>
              </div>
              <p>
                {receipt.paid ? `Paid via ${receipt.payment}` : 'Payment pending'} · {receipt.type}
              </p>
              <p>Made with love. Served with a smile.</p>
            </div>
            <div className="receipt-actions">
              <Button variant="outline" onClick={() => window.print()}>
                <Printer size={16} />
                Print receipt
              </Button>
              <Button onClick={() => setReceipt(null)}>
                <ReceiptText size={16} />
                Next order
              </Button>
            </div>
          </>
        )}
      </Dialog>
    </>
  );
}
