import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Package,
  Plus,
  ArrowUpRight,
  Truck,
  TriangleAlert,
  Check,
  ArrowDownToLine,
} from 'lucide-react';
import { Button } from '../components/ui/button';
import { OUTLET } from '../config';
import { Dialog } from '../components/ui/dialog';
import { useSnapshot, useUpdateSnapshot } from '../lib/queries';
import { useStore } from '../store';
import { receiveShipment } from '../lib/domain';
import { SummaryCards, SectionTabs, EmptyState } from '../components/common/Workspace';
import { DataTable, type DataColumn } from '../components/table/DataTable';
import type { InventoryItem, Shipment } from '../types';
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
      supplier: `${OUTLET.name} Central Kitchen`,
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
  const inventoryColumns: DataColumn<InventoryItem>[] = [
    {
      accessorKey: 'name',
      header: 'Item name',
      size: 260,
      minSize: 170,
      meta: { sticky: 'left' },
      cell: ({ row }) => <strong>{row.original.name}</strong>,
    },
    { accessorKey: 'category', header: 'Category', size: 150 },
    {
      accessorKey: 'qty',
      header: 'On hand',
      size: 130,
      meta: { align: 'right' },
      cell: ({ row }) => (
        <>
          <strong>{row.original.qty}</strong>{' '}
          <span className="cell-muted">{row.original.unit}</span>
        </>
      ),
    },
    {
      accessorKey: 'min',
      header: 'Minimum stock',
      size: 140,
      meta: { align: 'right' },
      cell: ({ row }) => (
        <>
          {row.original.min} {row.original.unit}
        </>
      ),
    },
    {
      id: 'status',
      accessorFn: (item) => (item.qty < item.min ? 'Low stock' : 'In stock'),
      header: 'Status',
      size: 140,
      cell: ({ row }) => (
        <span
          className={`badge ${row.original.qty < row.original.min ? 'badge-orange' : 'badge-green'}`}
        >
          {row.original.qty < row.original.min ? 'Low stock' : 'In stock'}
        </span>
      ),
    },
    {
      id: 'actions',
      header: 'Action',
      size: 110,
      minSize: 100,
      enableSorting: false,
      enableHiding: false,
      meta: { sticky: 'right' },
      cell: ({ row }) => (
        <button className="table-action" onClick={() => openRequest(row.original.id)}>
          Restock
          <ArrowUpRight size={13} />
        </button>
      ),
    },
  ];
  const shipmentColumns: DataColumn<Shipment>[] = [
    {
      accessorKey: 'id',
      header: 'Request',
      size: 160,
      meta: { sticky: 'left' },
      cell: ({ row }) => <strong>#{row.original.id}</strong>,
    },
    {
      id: 'item',
      accessorFn: (shipment) =>
        data.inventory.find((item) => item.id === shipment.itemId)?.name || '',
      header: 'Inventory item',
      size: 220,
    },
    { accessorKey: 'supplier', header: 'Supplier', size: 220 },
    {
      accessorKey: 'quantity',
      header: 'Requested',
      size: 130,
      meta: { align: 'right' },
      cell: ({ row }) => (
        <>
          {row.original.quantity}{' '}
          {data.inventory.find((item) => item.id === row.original.itemId)?.unit}
        </>
      ),
    },
    {
      accessorKey: 'receivedQuantity',
      header: 'Received',
      size: 120,
      meta: { align: 'right' },
      cell: ({ row }) => row.original.receivedQuantity ?? '—',
    },
    { accessorKey: 'priority', header: 'Priority', size: 110 },
    {
      accessorKey: 'status',
      header: 'Status',
      size: 130,
      cell: ({ row }) => (
        <span
          className={`badge ${row.original.status === 'Received' ? 'badge-green' : 'badge-orange'}`}
        >
          {row.original.status}
        </span>
      ),
    },
    {
      id: 'actions',
      header: 'Action',
      size: 130,
      enableSorting: false,
      enableHiding: false,
      meta: { sticky: 'right' },
      cell: ({ row }) =>
        row.original.status === 'Pending' ? (
          <Button
            size="sm"
            variant="outline"
            disabled={update.isPending}
            onClick={() => {
              setReceive(row.original.id);
              setReceivedQuantity(String(row.original.quantity));
            }}
          >
            <ArrowDownToLine size={13} />
            Receive
          </Button>
        ) : (
          <span className="received-label">
            <Check size={13} />
            Received
          </span>
        ),
    },
  ];
  return (
    <>
      <h1 className="sr-only">Inventory</h1>
      <SummaryCards
        items={[
          {
            label: 'Inventory items',
            value: data.inventory.length,
            detail: `${new Set(data.inventory.map((item) => item.category)).size} categories`,
            icon: Package,
            tone: 'red',
          },
          {
            label: 'Low stock alerts',
            value: critical,
            detail: critical ? 'Restock required' : 'Stock levels healthy',
            icon: TriangleAlert,
            tone: 'amber',
          },
          {
            label: 'Incoming shipments',
            value: incoming.length,
            detail: 'Awaiting delivery',
            icon: Truck,
            tone: 'blue',
          },
        ]}
      />
      <SectionTabs
        label="Inventory sections"
        value={tab}
        onChange={setTab}
        tabs={[
          { value: 'Stock list', label: 'Stock list' },
          { value: 'Stock requests', label: 'Stock requests' },
          { value: 'Incoming shipments', label: 'Incoming shipments', count: incoming.length },
        ]}
      />
      <section className="panel listing-panel">
        {tab === 'Stock list' ? (
          <DataTable
            id="inventory"
            actions={
              <Button onClick={() => openRequest()}>
                <Plus size={15} />
                Request stock
              </Button>
            }
            label="Inventory stock"
            data={rows}
            columns={inventoryColumns}
            getRowId={(row) => row.id}
            search={{
              value: search,
              onChange: setSearch,
              label: 'Search inventory',
              placeholder: 'Search inventory…',
            }}
            filters={
              <SectionTabs
                label="Stock status"
                value={filter}
                onChange={setFilter}
                tabs={['All items', 'Low stock', 'In stock'].map((value) => ({
                  value,
                  label: value,
                  count: value === 'Low stock' ? critical : undefined,
                }))}
              />
            }
            emptyMessage={
              <EmptyState
                icon={Package}
                title="No inventory matches"
                description="Try another search or filter."
              />
            }
          />
        ) : (
          <DataTable
            key={tab}
            actions={
              <Button onClick={() => openRequest()}>
                <Plus size={15} />
                Request stock
              </Button>
            }
            id={tab === 'Stock requests' ? 'stock-requests' : 'incoming-shipments'}
            label={tab}
            data={data.shipments.filter(
              (shipment) => tab === 'Stock requests' || shipment.status === 'Pending',
            )}
            columns={shipmentColumns}
            getRowId={(row) => row.id}
            emptyMessage={
              <EmptyState
                icon={Truck}
                title="All deliveries are accounted for."
                description="New stock requests will appear here."
              />
            }
          />
        )}
      </section>
      <Dialog
        open={request}
        onOpenChange={setRequest}
        title="Request stock"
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
              <option>{OUTLET.name} Central Kitchen</option>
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
        title="Receive stock"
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
