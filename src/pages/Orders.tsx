import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, ReceiptText, ChefHat, Clock3, ArrowRight, Check, CreditCard } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Dialog } from '../components/ui/dialog';
import { useSnapshot, useUpdateSnapshot } from '../lib/queries';
import { useStore } from '../store';
import { money } from '../lib/utils';
import { nextStatus } from '../lib/domain';
import type { Order } from '../types';
import {
  ScreenToolbar,
  SummaryCards,
  SectionTabs,
  EmptyState,
} from '../components/common/Workspace';
import { DataTable, type DataColumn } from '../components/table/DataTable';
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
  const columns: DataColumn<Order>[] = [
    {
      accessorKey: 'id',
      header: 'Order',
      size: 210,
      minSize: 160,
      meta: { sticky: 'left' },
      cell: ({ row }) => (
        <button className="table-action" onClick={() => setDetails(row.original)}>
          #{row.original.id}
        </button>
      ),
    },
    { accessorKey: 'customer', header: 'Guest', size: 170 },
    { accessorKey: 'type', header: 'Service', size: 130 },
    {
      accessorKey: 'createdAt',
      header: 'Time',
      size: 125,
      cell: ({ row }) =>
        new Date(row.original.createdAt).toLocaleTimeString('en-IN', {
          hour: '2-digit',
          minute: '2-digit',
        }),
    },
    {
      accessorKey: 'total',
      header: 'Total',
      size: 125,
      meta: { align: 'right' },
      cell: ({ row }) => <strong>{money(row.original.total)}</strong>,
    },
    {
      accessorKey: 'status',
      header: 'Kitchen',
      size: 130,
      cell: ({ row }) => (
        <span
          className={`badge ${row.original.status === 'Ready' || row.original.status === 'Completed' ? 'badge-green' : 'badge-orange'}`}
        >
          {row.original.status}
        </span>
      ),
    },
    {
      id: 'payment',
      accessorFn: (order) => (order.paid ? `Paid · ${order.payment}` : 'Unpaid'),
      header: 'Payment',
      size: 140,
      cell: ({ row }) => (
        <span className={`badge ${row.original.paid ? 'badge-green' : 'badge-neutral'}`}>
          {row.original.paid ? `Paid · ${row.original.payment}` : 'Unpaid'}
        </span>
      ),
    },
    {
      id: 'actions',
      header: 'Action',
      size: 120,
      enableSorting: false,
      enableHiding: false,
      meta: { sticky: 'right' },
      cell: ({ row }) =>
        !row.original.paid && (
          <Button
            size="sm"
            variant="outline"
            disabled={update.isPending}
            onClick={() => {
              setMethod('UPI');
              setSelected(row.original);
            }}
          >
            Collect
            <ArrowRight size={13} />
          </Button>
        ),
    },
  ];
  return (
    <>
      <ScreenToolbar title="Orders & cashier">
        <Button asChild>
          <Link to="/pos">
            <Plus size={15} />
            New order
          </Link>
        </Button>
      </ScreenToolbar>
      <SummaryCards
        items={[
          {
            label: 'Total orders',
            value: data.orders.length,
            detail: 'All service types',
            icon: ReceiptText,
            tone: 'red',
          },
          {
            label: 'Payments to collect',
            value: money(
              data.orders
                .filter((order) => !order.paid)
                .reduce((sum, order) => sum + order.total, 0),
            ),
            detail: `${data.orders.filter((order) => !order.paid).length} unpaid orders`,
            icon: CreditCard,
            tone: 'amber',
          },
          {
            label: 'In the kitchen',
            value: data.orders.filter((order) => order.status !== 'Completed').length,
            detail: 'Active orders',
            icon: ChefHat,
            tone: 'blue',
          },
        ]}
      />
      <section className="panel listing-panel">
        <DataTable
          id="orders"
          label="Orders and cashier"
          data={orders}
          columns={columns}
          getRowId={(row) => row.id}
          search={{
            value: search,
            onChange: setSearch,
            label: 'Search orders',
            placeholder: 'Search order or guest…',
          }}
          filters={
            <SectionTabs
              label="Payment filters"
              value={filter}
              onChange={setFilter}
              tabs={['All orders', 'Unpaid', 'Paid'].map((value) => ({ value, label: value }))}
            />
          }
          emptyMessage={
            <EmptyState
              icon={ReceiptText}
              title={data.orders.length ? 'No matching orders.' : 'No orders yet'}
              description={
                data.orders.length
                  ? 'Try a different search or filter.'
                  : 'Create an order to get started.'
              }
            >
              {!data.orders.length && (
                <Button asChild variant="outline">
                  <Link to="/pos">
                    Create an order
                    <ArrowRight size={14} />
                  </Link>
                </Button>
              )}
            </EmptyState>
          }
        />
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
      <ScreenToolbar title="Kitchen display">
        <span className="workspace-state">
          <span className="status-dot" />
          {orders.length} {filter === 'Completed' ? 'completed' : 'active'} orders
        </span>
      </ScreenToolbar>
      <SummaryCards
        items={[
          {
            label: 'New orders',
            value: data.orders.filter((order) => order.status === 'New').length,
            detail: 'Waiting to prepare',
            icon: ReceiptText,
            tone: 'red',
          },
          {
            label: 'Preparing',
            value: data.orders.filter((order) => order.status === 'Preparing').length,
            detail: 'In progress',
            icon: ChefHat,
            tone: 'amber',
          },
          {
            label: 'Ready to serve',
            value: data.orders.filter((order) => order.status === 'Ready').length,
            detail: 'Awaiting collection',
            icon: Check,
            tone: 'green',
          },
        ]}
      />
      <SectionTabs
        label="Kitchen order status"
        value={filter}
        onChange={setFilter}
        tabs={['Active orders', 'Completed'].map((value) => ({ value, label: value }))}
      />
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
                  Order completed
                </div>
              )}
            </article>
          ))}
        </div>
      ) : (
        <section className="panel">
          <EmptyState
            icon={ChefHat}
            title={filter === 'Completed' ? 'No completed orders' : 'No active orders'}
            description={
              filter === 'Completed'
                ? 'Completed kitchen orders will appear here.'
                : 'New orders will appear here when sent from the POS.'
            }
          >
            <Button asChild variant="outline">
              <Link to="/pos">
                Go to point of sale
                <ArrowRight size={14} />
              </Link>
            </Button>
          </EmptyState>
        </section>
      )}
    </>
  );
}
