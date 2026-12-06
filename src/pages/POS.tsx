import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  Coffee,
  Plus,
  Minus,
  ShoppingBag,
  UtensilsCrossed,
  CarFront,
  ArrowRight,
  ArrowUpRight,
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
import { totals, placeOrder as saveOrder } from '../lib/domain';
import { CURRENCY, OUTLET } from '../config';
import { PanelHeader, SearchField, SectionTabs, EmptyState } from '../components/common/Workspace';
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
      await update.mutateAsync((s) => saveOrder(s, order));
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
      <h1 className="sr-only">Point of sale</h1>
      <div className="pos-layout">
        <section className="menu-section">
          <PanelHeader title="Menu">
            <Button asChild variant="outline" size="sm" className="order-shortcut">
              <Link to="/orders">
                See all orders
                <ArrowUpRight size={15} />
              </Link>
            </Button>
            <SearchField
              ref={searchRef}
              value={search}
              onChange={setSearch}
              label="Search menu"
              placeholder="Search menu…"
              shortcut
            />
          </PanelHeader>
          <SectionTabs
            label="Menu categories"
            value={category}
            onChange={setCategory}
            tabs={categories.map((value) => ({ value, label: value }))}
          />
          <div className="menu-grid" role="region" aria-label="Menu items" tabIndex={0}>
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
            <EmptyState
              icon={Search}
              title="No dishes found"
              description="Try a different search or category."
            />
          )}
        </section>
        <aside className="order-panel">
          <div className="order-panel-header">
            <div>
              <h2>Current order</h2>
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
          <div className="cart-items" role="region" aria-label="Bill items" tabIndex={0}>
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
                <h3>No items in this order</h3>
                <p>Select menu items to begin.</p>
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
            <Button
              variant="outline"
              className="send-kitchen"
              disabled={!cart.length || update.isPending}
              onClick={() => void placeOrder(false)}
            >
              <ChefHat size={15} />
              Send to kitchen · Pay later
            </Button>
            <p className="order-summary-note">
              Prices are in {CURRENCY.code}. GST added at checkout.
            </p>
          </div>
        </aside>
      </div>
      <Dialog
        open={checkout}
        onOpenChange={setCheckout}
        title="Record payment"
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
              <p>
                {OUTLET.name} · Outlet #{OUTLET.id}
              </p>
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
