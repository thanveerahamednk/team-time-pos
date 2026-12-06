import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Package,
  Search,
  Plus,
  ArrowUpRight,
  Truck,
  TriangleAlert,
  Check,
  ArrowDownToLine,
} from 'lucide-react';
import { Button } from '../components/ui/button';
import { Dialog } from '../components/ui/dialog';
import { useSnapshot, useUpdateSnapshot } from '../lib/queries';
import { useStore } from '../store';
import { receiveShipment } from '../lib/domain';
const requestSchema = z.object({
  itemId: z.string().min(1),
  quantity: z.number().positive('Enter a quantity greater than zero.').max(100000),
  supplier: z.string().min(1),
  priority: z.string(),
  note: z.string().max(300),
});
type RequestFields = z.infer<typeof requestSchema>;
export function Inventory() {
  const { data } = useSnapshot();
  const update = useUpdateSnapshot();
  const notify = useStore((s) => s.notify);
  const [tab, setTab] = useState('Stock list');
  const [filter, setFilter] = useState('All items');
  const [search, setSearch] = useState('');
  const [request, setRequest] = useState(false);
  const [receive, setReceive] = useState<string | null>(null);
  const [receivedQuantity, setReceivedQuantity] = useState('');
  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = useForm<RequestFields>({
    resolver: zodResolver(requestSchema),
    defaultValues: {
      itemId: 'coffee-base',
      quantity: 20,
      supplier: 'Mumbai Central Kitchen',
      priority: 'Standard',
      note: '',
    },
  });
  if (!data) return null;
  const critical = data.inventory.filter((i) => i.qty < i.min).length;
  const incoming = data.shipments.filter((s) => s.status === 'Pending');
  const rows = data.inventory.filter(
    (i) =>
      i.name.toLowerCase().includes(search.toLowerCase()) &&
      (filter === 'All items' || (filter === 'Low stock' ? i.qty < i.min : i.qty >= i.min)),
  );
  function openRequest(itemId?: string) {
    reset();
    if (itemId) setValue('itemId', itemId);
    setRequest(true);
  }
  async function requestStock(values: RequestFields) {
    try {
      await update.mutateAsync((s) => ({
        ...s,
        shipments: [
          { ...values, id: `INV-${Date.now().toString().slice(-8)}`, status: 'Pending' },
          ...s.shipments,
        ],
      }));
      setRequest(false);
      notify('Stock request created. Track it in incoming shipments.');
    } catch {
      /* Shared error toast. */
    }
  }
  async function confirmReceive() {
    const quantity = Number(receivedQuantity);
    if (!Number.isFinite(quantity) || quantity <= 0) {
      notify('Enter a received quantity greater than zero.');
      return;
    }
    try {
      await update.mutateAsync((s) => receiveShipment(s, receive!, quantity));
      setReceive(null);
      notify('Stock received. Your inventory is up to date.');
    } catch {
      /* Shared error toast. */
    }
  }
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="page-kicker">EVERYTHING IN ITS PLACE</div>
          <h1>
            Inventory<span className="heading-dot">.</span>
          </h1>
          <p>Keep your shelves stocked and your service flowing.</p>
        </div>
        <Button onClick={() => openRequest()}>
          <Plus size={17} />
          Request stock
        </Button>
      </div>
      <div className="section-tabs">
        {['Stock list', 'Stock requests', 'Incoming shipments'].map((t) => (
          <button key={t} className={tab === t ? 'active' : ''} onClick={() => setTab(t)}>
            {t}
            {t === 'Incoming shipments' && <span>{incoming.length}</span>}
          </button>
        ))}
      </div>
      <div className="stats-grid inventory-stats">
        <div className="stat-card">
          <div>
            <span>Inventory items</span>
            <Package size={18} />
          </div>
          <strong>{data.inventory.length.toString().padStart(2, '0')}</strong>
          <p>Across {new Set(data.inventory.map((i) => i.category)).size} categories</p>
        </div>
        <div className="stat-card">
          <div>
            <span>Low stock alerts</span>
            <TriangleAlert size={18} />
          </div>
          <strong>{critical.toString().padStart(2, '0')}</strong>
          <p className={critical ? 'text-warning' : ''}>
            {critical ? 'A little restock goes a long way' : 'All stock levels are healthy'}
          </p>
        </div>
        <div className="stat-card">
          <div>
            <span>Incoming shipments</span>
            <Truck size={18} />
          </div>
          <strong>{incoming.length.toString().padStart(2, '0')}</strong>
          <p>Waiting to be received</p>
        </div>
      </div>
      {tab === 'Stock list' ? (
        <section className="panel">
          <div className="panel-toolbar">
            <h2>
              Your stock <span>{rows.length} items</span>
            </h2>
            <div className="search-input">
              <Search size={16} />
              <input
                aria-label="Search inventory"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search inventory…"
              />
            </div>
          </div>
          <div className="table-filters">
            {['All items', 'Low stock', 'In stock'].map((f) => (
              <button key={f} className={filter === f ? 'active' : ''} onClick={() => setFilter(f)}>
                {f}
                {f === 'Low stock' && <span>{critical}</span>}
              </button>
            ))}
          </div>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Item name</th>
                  <th>Category</th>
                  <th>On hand</th>
                  <th>Minimum stock</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {rows.map((i) => (
                  <tr key={i.id}>
                    <td>
                      <div className="item-cell">
                        <span className="stock-icon">
                          <Package size={20} />
                        </span>
                        <strong>{i.name}</strong>
                      </div>
                    </td>
                    <td>{i.category}</td>
                    <td>
                      <strong>{i.qty}</strong> <span className="muted">{i.unit}</span>
                    </td>
                    <td>
                      {i.min} {i.unit}
                    </td>
                    <td>
                      <span className={`badge ${i.qty < i.min ? 'badge-orange' : 'badge-green'}`}>
                        <i />
                        {i.qty < i.min ? 'Low stock' : 'In stock'}
                      </span>
                    </td>
                    <td>
                      <button className="table-action" onClick={() => openRequest(i.id)}>
                        Restock
                        <ArrowUpRight size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!rows.length && (
              <div className="empty-state">
                <Search size={28} />
                <h3>No inventory matches</h3>
                <p>Try another search or filter.</p>
              </div>
            )}
          </div>
          <div className="table-footer">
            Showing {rows.length} of {data.inventory.length} items
            <span>Stock quantities update when shipments are received.</span>
          </div>
        </section>
      ) : (
        <section className="panel">
          <div className="panel-toolbar">
            <div>
              <h2>{tab === 'Stock requests' ? 'Stock requests' : 'Incoming shipments'}</h2>
              <p className="muted">
                {tab === 'Stock requests'
                  ? 'A clear view of what’s on the way.'
                  : 'Verify quantities before adding them to your stock.'}
              </p>
            </div>
            <Truck size={22} />
          </div>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Request</th>
                  <th>Item / supplier</th>
                  <th>Quantity</th>
                  <th>Priority</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {data.shipments
                  .filter((s) => tab === 'Stock requests' || s.status === 'Pending')
                  .map((s) => (
                    <tr key={s.id}>
                      <td>
                        <strong>#{s.id}</strong>
                      </td>
                      <td>
                        <div className="stacked-cell">
                          <strong>{data.inventory.find((i) => i.id === s.itemId)?.name}</strong>
                          <span>{s.supplier}</span>
                        </div>
                      </td>
                      <td>
                        {s.quantity} {data.inventory.find((i) => i.id === s.itemId)?.unit}
                        {s.receivedQuantity !== undefined && (
                          <small className="block muted">Received: {s.receivedQuantity}</small>
                        )}
                      </td>
                      <td>{s.priority}</td>
                      <td>
                        <span
                          className={`badge ${s.status === 'Received' ? 'badge-green' : 'badge-orange'}`}
                        >
                          {s.status}
                        </span>
                      </td>
                      <td>
                        {s.status === 'Pending' ? (
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={update.isPending}
                            onClick={() => {
                              setReceive(s.id);
                              setReceivedQuantity(String(s.quantity));
                            }}
                          >
                            <ArrowDownToLine size={14} />
                            Receive
                          </Button>
                        ) : (
                          <span className="received-label">
                            <Check size={15} />
                            Received
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
            {tab === 'Incoming shipments' && !incoming.length && (
              <div className="empty-state">
                <Truck size={32} />
                <h3>All deliveries are accounted for.</h3>
                <p>New stock requests will appear here.</p>
              </div>
            )}
          </div>
        </section>
      )}
      <div className="inventory-hint">
        <TriangleAlert size={16} />
        <p>
          Keep a little extra on hand. Items below their minimum stock are marked for attention.
        </p>
      </div>
      <Dialog
        open={request}
        onOpenChange={setRequest}
        title="A little restock."
        description="Request supplies from your central kitchen or supplier."
      >
        <form onSubmit={handleSubmit(requestStock)} className="request-form">
          <div className="field">
            <label htmlFor="stock-item">Inventory item</label>
            <select id="stock-item" {...register('itemId')}>
              {data.inventory.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.name} ({i.unit})
                </option>
              ))}
            </select>
          </div>
          <div className="form-row">
            <div className="field">
              <label htmlFor="stock-quantity">Quantity</label>
              <input
                id="stock-quantity"
                type="number"
                step="any"
                {...register('quantity', { valueAsNumber: true })}
              />
              {errors.quantity && <p className="field-error">{errors.quantity.message}</p>}
            </div>
            <div className="field">
              <label htmlFor="stock-priority">Priority</label>
              <select id="stock-priority" {...register('priority')}>
                <option>Standard</option>
                <option>Urgent</option>
              </select>
            </div>
          </div>
          <div className="field">
            <label htmlFor="stock-supplier">Supplier</label>
            <select id="stock-supplier" {...register('supplier')}>
              <option>Mumbai Central Kitchen</option>
              <option>Metro Dairy Supply</option>
              <option>FreshBake Distributors</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="stock-note">
              Note <span className="muted">(optional)</span>
            </label>
            <textarea
              id="stock-note"
              placeholder="Anything the supplier should know?"
              maxLength={300}
              {...register('note')}
            />
          </div>
          <Button className="w-full" disabled={update.isPending} type="submit">
            {update.isPending ? 'Creating request…' : 'Submit stock request'}
            <ArrowUpRight size={16} />
          </Button>
        </form>
      </Dialog>
      <Dialog
        open={!!receive}
        onOpenChange={(open) => {
          if (!open) setReceive(null);
        }}
        title="Delivery, checked."
        description="Enter the quantity actually received. This will update your inventory."
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void confirmReceive();
          }}
        >
          <div className="field mt-6">
            <label htmlFor="received-qty">Received quantity</label>
            <input
              id="received-qty"
              type="number"
              step="any"
              min="0.01"
              required
              value={receivedQuantity}
              onChange={(e) => setReceivedQuantity(e.target.value)}
            />
          </div>
          <Button className="w-full" type="submit" disabled={update.isPending}>
            <Check size={16} />
            {update.isPending ? 'Updating stock…' : 'Confirm received'}
          </Button>
        </form>
      </Dialog>
    </>
  );
}
