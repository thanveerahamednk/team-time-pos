import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, ChefHat, LoaderCircle, Send } from 'lucide-react';
import { SearchField, SectionTabs } from '../components/common/Workspace';
import { Button } from '../components/ui/button';
import { SaleMenu } from '../components/pos/SaleMenu';
import { CurrentOrder } from '../components/pos/CurrentOrder';
import { Checkout } from '../components/pos/Checkout';
import { menu } from '../data';
import { useStore } from '../store';
import { useSnapshot, useUpdateSnapshot } from '../lib/queries';
import { totals, placeOrder as saveOrder } from '../lib/domain';
import { localDay } from '../lib/employees';
import { useLocalDay } from '../lib/staff-queries';
import { money } from '../lib/utils';
import type { Order } from '../types';
import '../pos.css';

const categories = ['All items', ...new Set(menu.map((item) => item.category))].map((value) => ({
  value,
  label: value,
}));
const dateFormat = new Intl.DateTimeFormat('en-US', {
  weekday: 'long',
  month: 'long',
  day: 'numeric',
});

function ServiceOverview({ orders }: { orders: Order[] }) {
  const [day] = useLocalDay();
  const stats = useMemo(() => {
    let today = 0,
      kitchen = 0,
      ready = 0,
      unpaid = 0;
    for (const order of orders) {
      if (order.status === 'Cancelled') continue;
      if (localDay(new Date(order.createdAt)) === day) today++;
      if (order.status === 'New' || order.status === 'Preparing') kitchen++;
      if (order.status === 'Ready') ready++;
      if (!order.paid) unpaid += order.total;
    }
    return { today, kitchen, ready, unpaid };
  }, [day, orders]);

  return (
    <>
      <div className="sale-title">
        <h1>Point of sale</h1>
        <p>{dateFormat.format(new Date(`${day}T12:00:00`))}</p>
      </div>
      <dl className="sale-stats">
        <div>
          <dt>Orders today</dt>
          <dd>{stats.today}</dd>
        </div>
        <div>
          <dt>In kitchen</dt>
          <dd>{stats.kitchen}</dd>
        </div>
        <div>
          <dt>Ready</dt>
          <dd>{stats.ready}</dd>
        </div>
        <div>
          <dt>To collect</dt>
          <dd>{money(stats.unpaid)}</dd>
        </div>
      </dl>
    </>
  );
}

export function POS() {
  const searchRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const focusSearch = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      if (
        event.key === '/' &&
        !event.ctrlKey &&
        !event.metaKey &&
        !document.querySelector('[role="dialog"]') &&
        !target.closest('input, textarea, select, [contenteditable]')
      ) {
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
  const clear = useStore((s) => s.clearCart);
  const notify = useStore((s) => s.notify);
  const { data } = useSnapshot();
  const update = useUpdateSnapshot();
  const saving = useRef(false);
  const canSubmit = cart.length > 0 && !update.isPending;

  async function placeOrder(paid: boolean) {
    if (!canSubmit || saving.current) return;
    const order: Order = {
      id: `TT-${Date.now().toString().slice(-7)}-${Math.random().toString(36).slice(2, 5).toUpperCase()}`,
      items: structuredClone(cart),
      total: totals(cart).total,
      type,
      customer: customer.trim() || 'Walk-in guest',
      payment: paid ? payment : 'Unpaid',
      paid,
      status: 'New',
      createdAt: new Date().toISOString(),
    };
    saving.current = true;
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
    } finally {
      saving.current = false;
    }
  }

  return (
    <>
      <section className="sale-toolbar">
        <ServiceOverview orders={data?.orders ?? []} />
        <SearchField
          ref={searchRef}
          value={search}
          onChange={setSearch}
          label="Search menu"
          placeholder="Search menu…"
          shortcut
        />
        <Button asChild size="sm" className="sale-orders-link">
          <Link to="/orders" aria-label="See all orders">
            See all orders <ArrowUpRight size={15} />
          </Link>
        </Button>
      </section>
      <SectionTabs
        label="Menu categories"
        value={category}
        onChange={setCategory}
        tabs={categories}
      />
      <div className="sale-layout">
        <SaleMenu
          orders={data?.orders ?? []}
          category={category}
          search={search}
          disabled={update.isPending}
          onReset={() => {
            setCategory('All items');
            setSearch('');
          }}
        />
        <CurrentOrder
          service={type}
          onServiceChange={setType}
          customer={customer}
          onCustomerChange={setCustomer}
          disabled={update.isPending}
        />
      </div>
      <div className="sale-actions">
        <Button
          variant="ghost"
          aria-label="Send to kitchen · Pay later"
          disabled={!canSubmit}
          onClick={() => void placeOrder(false)}
        >
          {update.isPending && !checkout ? (
            <LoaderCircle className="spin" size={16} />
          ) : (
            <ChefHat size={17} />
          )}
          <span>
            Send to kitchen <span>Pay later</span>
          </span>
        </Button>
        <Button disabled={!canSubmit} onClick={() => setCheckout(true)}>
          Proceed to payment{' '}
          <span>
            <Send size={15} />
          </span>
        </Button>
      </div>
      <Checkout
        open={checkout}
        onOpenChange={setCheckout}
        cart={cart}
        service={type}
        customer={customer}
        payment={payment}
        onPaymentChange={setPayment}
        onConfirm={() => void placeOrder(true)}
        pending={update.isPending}
        receipt={receipt}
        onDismissReceipt={() => setReceipt(null)}
      />
    </>
  );
}
