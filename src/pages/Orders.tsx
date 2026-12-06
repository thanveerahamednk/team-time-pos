import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  Plus,
  ReceiptText,
  ChefHat,
  Clock3,
  ArrowRight,
  Check,
  CreditCard,
} from 'lucide-react';
import { Button } from '../components/ui/button';
import { Dialog } from '../components/ui/dialog';
import { useSnapshot, useUpdateSnapshot } from '../lib/queries';
import { useStore } from '../store';
import { money } from '../lib/utils';
import { nextStatus } from '../lib/domain';
import type { Order } from '../types';
export function Orders() {
  const { data } = useSnapshot();
  const update = useUpdateSnapshot();
  const notify = useStore((s) => s.notify);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('All orders');
  const [selected, setSelected] = useState<Order | null>(null);
  const [method, setMethod] = useState('UPI');
  const [details, setDetails] = useState<Order | null>(null);
  if (!data) return null;
  const orders = data.orders.filter(
    (o) =>
      (filter === 'All orders' || (filter === 'Unpaid' ? !o.paid : o.paid)) &&
      `${o.id} ${o.customer}`.toLowerCase().includes(search.toLowerCase()),
  );
  async function collect() {
    if (!selected) return;
    try {
      await update.mutateAsync((s) => ({
        ...s,
        orders: s.orders.map((o) =>
          o.id === selected.id ? { ...o, paid: true, payment: method } : o,
        ),
      }));
      setSelected(null);
      notify('Payment recorded. Thank you!');
    } catch {
      /* Shared error toast. */
    }
  }
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="page-kicker">FROM FIRST BITE TO LAST SIP</div>
          <h1>
            Orders & cashier<span className="heading-dot">.</span>
          </h1>
          <p>Every order, every payment, all in one place.</p>
        </div>
        <Button asChild>
          <Link to="/pos">
            <Plus size={17} />
            New order
          </Link>
        </Button>
      </div>
      <div className="stats-grid">
        <div className="stat-card">
          <div>
            <span>Total orders</span>
            <ReceiptText size={18} />
          </div>
          <strong>{data.orders.length.toString().padStart(2, '0')}</strong>
          <p>Across all service types</p>
        </div>
        <div className="stat-card">
          <div>
            <span>Payments to collect</span>
            <CreditCard size={18} />
          </div>
          <strong>
            {money(data.orders.filter((o) => !o.paid).reduce((s, o) => s + o.total, 0))}
          </strong>
          <p>{data.orders.filter((o) => !o.paid).length} unpaid orders</p>
        </div>
        <div className="stat-card">
          <div>
            <span>In the kitchen</span>
            <ChefHat size={18} />
          </div>
          <strong>
            {data.orders
              .filter((o) => o.status !== 'Completed')
              .length.toString()
              .padStart(2, '0')}
          </strong>
          <p>Freshly made, on the way</p>
        </div>
      </div>
      <section className="panel">
        <div className="panel-toolbar">
          <h2>
            Order history <span>{orders.length} orders</span>
          </h2>
          <div className="search-input">
            <Search size={16} />
            <input
              aria-label="Search orders"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search order or guest…"
            />
          </div>
        </div>
        <div className="table-filters">
          {['All orders', 'Unpaid', 'Paid'].map((f) => (
            <button className={filter === f ? 'active' : ''} onClick={() => setFilter(f)} key={f}>
              {f}
            </button>
          ))}
        </div>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Order</th>
                <th>Guest / service</th>
                <th>Time</th>
                <th>Total</th>
                <th>Kitchen</th>
                <th>Payment</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id}>
                  <td>
                    <button className="table-action" onClick={() => setDetails(o)}>
                      #{o.id}
                    </button>
                    <small className="block muted">
                      {o.items.reduce((s, i) => s + i.quantity, 0)} items
                    </small>
                  </td>
                  <td>
                    <div className="stacked-cell">
                      <strong>{o.customer}</strong>
                      <span>{o.type}</span>
                    </div>
                  </td>
                  <td>
                    {new Date(o.createdAt).toLocaleTimeString('en-IN', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </td>
                  <td>
                    <strong>{money(o.total)}</strong>
                  </td>
                  <td>
                    <span
                      className={`badge ${o.status === 'Ready' || o.status === 'Completed' ? 'badge-green' : 'badge-orange'}`}
                    >
                      {o.status}
                    </span>
                  </td>
                  <td>
                    <span className={`badge ${o.paid ? 'badge-green' : 'badge-neutral'}`}>
                      {o.paid ? `Paid · ${o.payment}` : 'Unpaid'}
                    </span>
                  </td>
                  <td>
                    {!o.paid && (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={update.isPending}
                        onClick={() => {
                          setMethod('UPI');
                          setSelected(o);
                        }}
                      >
                        Collect
                        <ArrowRight size={14} />
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!orders.length && (
            <div className="empty-state">
              <ReceiptText size={34} strokeWidth={1.3} />
              <h3>
                {data.orders.length
                  ? 'No matching orders.'
                  : 'Your first order is waiting to happen.'}
              </h3>
              <p>
                {data.orders.length
                  ? 'Try a different search or filter.'
                  : 'Head to the menu and make someone’s day.'}
              </p>
              {!data.orders.length && (
                <Button asChild variant="outline">
                  <Link to="/pos">
                    Create an order
                    <ArrowRight size={16} />
                  </Link>
                </Button>
              )}
            </div>
          )}
        </div>
      </section>
      <Dialog
        open={!!selected}
        onOpenChange={(open) => {
          if (!open) setSelected(null);
        }}
        title="Collect payment"
        description={`Record payment for ${selected?.id || 'this order'}.`}
      >
        <div className="checkout-total">
          <span>Amount to collect</span>
          <strong>{money(selected?.total || 0)}</strong>
        </div>
        <div className="field">
          <label htmlFor="collect-method">Payment method</label>
          <select id="collect-method" value={method} onChange={(e) => setMethod(e.target.value)}>
            <option>UPI</option>
            <option>Card</option>
            <option>Cash</option>
          </select>
        </div>
        <p className="payment-note">Verify funds have been received before confirming.</p>
        <Button className="w-full" disabled={update.isPending} onClick={() => void collect()}>
          <Check size={16} />
          Confirm payment received
        </Button>
      </Dialog>
      <Dialog
        open={!!details}
        onOpenChange={(open) => {
          if (!open) setDetails(null);
        }}
        title={details?.id || 'Order details'}
        description={`${details?.customer} · ${details?.type}`}
      >
        <div className="order-detail-list">
          {details?.items.map((i) => (
            <div key={i.menuId}>
              <span>
                {i.quantity} × {i.name}
              </span>
              <strong>{money(i.price * i.quantity)}</strong>
            </div>
          ))}
          <div>
            <strong>Total including GST</strong>
            <strong>{money(details?.total || 0)}</strong>
          </div>
        </div>
      </Dialog>
    </>
  );
}
export function Kitchen() {
  const { data } = useSnapshot();
  const update = useUpdateSnapshot();
  const notify = useStore((s) => s.notify);
  const [filter, setFilter] = useState('Active orders');
  if (!data) return null;
  const orders = data.orders.filter((o) =>
    filter === 'Completed' ? o.status === 'Completed' : o.status !== 'Completed',
  );
  async function advance(id: string) {
    try {
      await update.mutateAsync((s) => ({
        ...s,
        orders: s.orders.map((o) => (o.id === id ? { ...o, status: nextStatus(o.status) } : o)),
      }));
      notify('Kitchen status updated.');
    } catch {
      /* Shared error toast. */
    }
  }
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="page-kicker">A LITTLE HUSTLE. A LOT OF HEART.</div>
          <h1>
            Kitchen display<span className="heading-dot">.</span>
          </h1>
          <p>Fresh orders in. Happy customers out.</p>
        </div>
        <span className="heading-date">
          <span className="status-dot" />
          {orders.length} {filter === 'Completed' ? 'completed' : 'active'} orders
        </span>
      </div>
      <div className="section-tabs">
        {['Active orders', 'Completed'].map((f) => (
          <button className={filter === f ? 'active' : ''} key={f} onClick={() => setFilter(f)}>
            {f}
          </button>
        ))}
      </div>
      {orders.length ? (
        <div className="kitchen-grid">
          {orders.map((o) => (
            <article key={o.id} className={`kitchen-card kitchen-${o.status.toLowerCase()}`}>
              <div className="kitchen-card-head">
                <span
                  className={`badge ${o.status === 'Ready' || o.status === 'Completed' ? 'badge-green' : 'badge-orange'}`}
                >
                  {o.status}
                </span>
                <span>
                  <Clock3 size={13} />
                  {new Date(o.createdAt).toLocaleTimeString('en-IN', {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </div>
              <h2>#{o.id}</h2>
              <p>
                {o.type} · {o.customer}
              </p>
              <div className="kitchen-items">
                {o.items.map((i) => (
                  <div key={i.menuId}>
                    <span>{i.quantity}</span>
                    <strong>{i.name}</strong>
                  </div>
                ))}
              </div>
              {o.status !== 'Completed' ? (
                <Button
                  className="w-full"
                  variant={o.status === 'Ready' ? 'outline' : 'default'}
                  disabled={update.isPending}
                  onClick={() => void advance(o.id)}
                >
                  {o.status === 'New'
                    ? 'Start preparing'
                    : o.status === 'Preparing'
                      ? 'Mark as ready'
                      : 'Complete order'}
                  <ArrowRight size={16} />
                </Button>
              ) : (
                <div className="completed-note">
                  <Check size={16} />
                  Served with a smile
                </div>
              )}
            </article>
          ))}
        </div>
      ) : (
        <section className="panel empty-state kitchen-empty">
          <ChefHat size={48} strokeWidth={1} />
          <h2>
            {filter === 'Completed'
              ? 'Good things take a little time.'
              : 'A calm kitchen, for now.'}
          </h2>
          <p>
            {filter === 'Completed'
              ? 'Completed orders will appear here.'
              : 'Orders from the POS will appear here, ready for your team.'}
          </p>
          <Button asChild variant="outline">
            <Link to="/pos">
              Go to point of sale
              <ArrowRight size={16} />
            </Link>
          </Button>
        </section>
      )}
    </>
  );
}
