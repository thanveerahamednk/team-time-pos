import { useState, type ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  Banknote,
  CalendarRange,
  ChefHat,
  CreditCard,
  Download,
  Layers,
  Package,
  ReceiptText,
  ShoppingBag,
  UtensilsCrossed,
  XCircle,
  type LucideIcon,
} from 'lucide-react';
import { Button } from '../components/ui/button';
import { useSnapshot } from '../lib/queries';
import { money } from '../lib/utils';
import { CURRENCY } from '../config';
import { useLocalDay } from '../lib/staff-queries';
import { SummaryCards, SectionTabs, EmptyState } from '../components/common/Workspace';
import { FilterMenu, DateRangeControl } from '../components/common/Filters';
import { DataTable, type DataColumn } from '../components/table/DataTable';
import {
  SERVICES,
  cancellations,
  categorySales,
  dailySales,
  downloadCsv,
  itemSales,
  normalizeRange,
  paymentSales,
  salesOrders,
  shiftDay,
  type CancellationRow,
  type CategoryRow,
  type DailyRow,
  type ItemRow,
  type PaymentRow,
} from '../lib/reports';
import type { Order } from '../types';
import '../dashboard-theme.css';

const TABS = ['orders', 'daily', 'items', 'categories', 'payments', 'cancellations'] as const;
type Tab = (typeof TABS)[number];
const TAB_INFO: Record<
  Tab,
  { label: string; title: string; exportName: string; icon: LucideIcon }
> = {
  orders: { label: 'Orders', title: 'Order report', exportName: 'orders', icon: ReceiptText },
  daily: {
    label: 'Daily sales',
    title: 'Daily sales',
    exportName: 'daily sales',
    icon: CalendarRange,
  },
  items: {
    label: 'Items',
    title: 'Item sales',
    exportName: 'item sales',
    icon: UtensilsCrossed,
  },
  categories: {
    label: 'Categories',
    title: 'Category sales',
    exportName: 'category sales',
    icon: Layers,
  },
  payments: {
    label: 'Payments',
    title: 'Payments',
    exportName: 'payments',
    icon: CreditCard,
  },
  cancellations: {
    label: 'Cancellations',
    title: 'Cancellations',
    exportName: 'cancellations',
    icon: XCircle,
  },
};

const shortDate = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' });
const longDate = new Intl.DateTimeFormat('en-GB', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});
const dateTime = (value: string) => new Date(value).toLocaleString('en-GB');
const dayLabel = (day: string) => longDate.format(new Date(`${day}T12:00:00`));
const percent = (value: number) => `${value.toFixed(1)}%`;
const amount = (value: number) => value.toFixed(CURRENCY.fractionDigits);

function Share({ value }: { value: number }) {
  return (
    <span className="report-share">
      <span className="report-share-track">
        <i style={{ width: `${Math.min(100, value)}%` }} />
      </span>
      <b>{percent(value)}</b>
    </span>
  );
}

const moneyColumn = <T,>(id: string, header: string, get: (row: T) => number): DataColumn<T> => ({
  id,
  header,
  accessorFn: get,
  size: 120,
  minSize: 95,
  meta: { align: 'right' },
  cell: ({ getValue }) => money(Number(getValue())),
});
const numberColumn = <T,>(id: string, header: string, get: (row: T) => number): DataColumn<T> => ({
  id,
  header,
  accessorFn: get,
  size: 95,
  minSize: 80,
  meta: { align: 'right' },
});

const orderColumns: DataColumn<Order>[] = [
  {
    accessorKey: 'id',
    header: 'Order',
    size: 165,
    minSize: 130,
    meta: { sticky: 'left' },
    cell: ({ row }) => (
      <Link className="table-action" to="/orders">
        #{row.original.id}
      </Link>
    ),
  },
  { accessorKey: 'type', header: 'Service', size: 105, minSize: 90 },
  moneyColumn<Order>('total', 'Total', (order) => order.total),
  {
    id: 'paid',
    accessorFn: (order) => (order.paid ? 'Paid' : 'Unpaid'),
    header: 'Payment',
    size: 100,
    minSize: 85,
    cell: ({ row }) => (
      <span className={`badge ${row.original.paid ? 'badge-green' : 'badge-orange'}`}>
        {row.original.paid ? row.original.payment : 'Unpaid'}
      </span>
    ),
  },
  { accessorKey: 'customer', header: 'Guest', size: 160 },
  {
    accessorKey: 'createdAt',
    header: 'Date and time',
    size: 185,
    cell: ({ row }) => dateTime(row.original.createdAt),
  },
  { accessorKey: 'status', header: 'Kitchen', size: 120 },
];

const dailyColumns: DataColumn<DailyRow>[] = [
  {
    accessorKey: 'day',
    header: 'Date',
    size: 150,
    minSize: 120,
    meta: { sticky: 'left', exportValue: (value) => String(value) },
    cell: ({ row }) => dayLabel(row.original.day),
  },
  numberColumn<DailyRow>('orders', 'Orders', (row) => row.orders),
  numberColumn<DailyRow>('items', 'Items sold', (row) => row.items),
  moneyColumn<DailyRow>('net', 'Net sales', (row) => row.net),
  moneyColumn<DailyRow>('tax', 'Tax (5%)', (row) => row.tax),
  moneyColumn<DailyRow>('total', 'Total', (row) => row.total),
  moneyColumn<DailyRow>('collected', 'Collected', (row) => row.collected),
  moneyColumn<DailyRow>('unpaid', 'Unpaid', (row) => row.unpaid),
  moneyColumn<DailyRow>('average', 'Avg order', (row) => row.average),
  numberColumn<DailyRow>('cancelled', 'Cancelled', (row) => row.cancelled),
];

const itemColumns: DataColumn<ItemRow>[] = [
  {
    accessorKey: 'name',
    header: 'Item',
    size: 220,
    minSize: 170,
    meta: { sticky: 'left' },
    cell: ({ row }) => (
      <span className="report-item">
        {row.original.image && <img src={row.original.image} alt="" loading="lazy" />}
        <strong>{row.original.name}</strong>
      </span>
    ),
  },
  { accessorKey: 'category', header: 'Category', size: 130 },
  numberColumn<ItemRow>('quantity', 'Qty sold', (row) => row.quantity),
  numberColumn<ItemRow>('orders', 'Orders', (row) => row.orders),
  moneyColumn<ItemRow>('average', 'Avg price', (row) => row.average),
  moneyColumn<ItemRow>('net', 'Net sales', (row) => row.net),
  {
    id: 'share',
    header: 'Share',
    accessorFn: (row) => row.share,
    size: 150,
    minSize: 120,
    cell: ({ row }) => <Share value={row.original.share} />,
  },
];

const categoryColumns: DataColumn<CategoryRow>[] = [
  { accessorKey: 'category', header: 'Category', size: 160, meta: { sticky: 'left' } },
  numberColumn<CategoryRow>('quantity', 'Items sold', (row) => row.quantity),
  numberColumn<CategoryRow>('orders', 'Orders', (row) => row.orders),
  moneyColumn<CategoryRow>('net', 'Net sales', (row) => row.net),
  {
    id: 'share',
    header: 'Share',
    accessorFn: (row) => row.share,
    size: 150,
    minSize: 120,
    cell: ({ row }) => <Share value={row.original.share} />,
  },
  {
    id: 'top',
    header: 'Top item',
    accessorFn: (row) => `${row.topItem} (${row.topQuantity})`,
    size: 210,
  },
];

const paymentColumns: DataColumn<PaymentRow>[] = [
  {
    accessorKey: 'method',
    header: 'Method',
    size: 120,
    meta: { sticky: 'left' },
    cell: ({ row }) => (
      <span
        className={`badge ${row.original.method === 'Unpaid' ? 'badge-orange' : 'badge-green'}`}
      >
        {row.original.method}
      </span>
    ),
  },
  numberColumn<PaymentRow>('orders', 'Orders', (row) => row.orders),
  moneyColumn<PaymentRow>('total', 'Total', (row) => row.total),
  {
    id: 'share',
    header: 'Share',
    accessorFn: (row) => row.share,
    size: 150,
    minSize: 120,
    cell: ({ row }) => <Share value={row.original.share} />,
  },
  moneyColumn<PaymentRow>('average', 'Avg order', (row) => row.average),
  ...SERVICES.map((service) =>
    moneyColumn<PaymentRow>(service, service, (row) => row.services[service] ?? 0),
  ),
];

const cancellationColumns: DataColumn<CancellationRow>[] = [
  {
    accessorKey: 'id',
    header: 'Order',
    size: 165,
    minSize: 130,
    meta: { sticky: 'left' },
    cell: ({ row }) => <strong>#{row.original.id}</strong>,
  },
  {
    accessorKey: 'createdAt',
    header: 'Created',
    size: 180,
    cell: ({ row }) => dateTime(row.original.createdAt),
  },
  {
    id: 'cancelledAt',
    header: 'Cancelled',
    accessorFn: (row) => row.cancelledAt ?? '',
    size: 180,
    cell: ({ row }) => (row.original.cancelledAt ? dateTime(row.original.cancelledAt) : '—'),
  },
  {
    id: 'minutes',
    header: 'Minutes to cancel',
    accessorFn: (row) => row.minutes ?? -1,
    size: 130,
    meta: { align: 'right', exportValue: (value) => (Number(value) < 0 ? '' : String(value)) },
    cell: ({ row }) => row.original.minutes ?? '—',
  },
  { accessorKey: 'type', header: 'Service', size: 105 },
  { accessorKey: 'customer', header: 'Guest', size: 150 },
  { accessorKey: 'itemsLabel', header: 'Items', size: 260, enableSorting: false },
  moneyColumn<CancellationRow>('total', 'Value lost', (row) => row.total),
];

export function Reports() {
  const { data } = useSnapshot();
  const [params, setParams] = useSearchParams();
  const requested = params.get('tab') as Tab;
  const tab: Tab = TABS.includes(requested) ? requested : 'orders';
  const [today] = useLocalDay();
  const [range, setRange] = useState(() => ({ from: shiftDay(today, -6), to: today }));
  const [service, setService] = useState('All services');
  const [payment, setPayment] = useState('All payments');
  const [query, setQuery] = useState('');
  if (!data) return null;

  const filters = { ...range, service, payment };
  const orders = salesOrders(data.orders, filters);
  const paid = orders.filter((order) => order.paid);
  const sales = paid.reduce((sum, order) => sum + order.total, 0);
  const active = orders.filter((order) => order.status !== 'Completed').length;
  const low = data.inventory.filter((item) => item.qty < item.min);
  const cancelled = cancellations(data.orders, filters);
  const search = query.trim().toLowerCase();
  const matches = (...values: string[]) =>
    !search || values.some((value) => value.toLowerCase().includes(search));
  const filtered = service !== 'All services' || payment !== 'All payments';
  const info = TAB_INFO[tab];

  const presets = [
    { label: 'Today', from: today, to: today },
    { label: 'Yesterday', from: shiftDay(today, -1), to: shiftDay(today, -1) },
    { label: 'Last 7 days', from: shiftDay(today, -6), to: today },
    { label: 'Last 30 days', from: shiftDay(today, -29), to: today },
    { label: 'This month', from: `${today.slice(0, 7)}-01`, to: today },
  ];
  function changeTab(next: string) {
    setQuery('');
    setParams(next === 'orders' ? {} : { tab: next }, { replace: true });
  }

  const searchProps = (label: string, placeholder: string) => ({
    value: query,
    onChange: setQuery,
    label,
    placeholder,
  });
  const table = (() => {
    const title = (
      <h2 className="data-table-title">
        <info.icon size={15} />
        {info.title}
      </h2>
    );
    const empty = (description?: string) => (
      <EmptyState icon={info.icon} title="Nothing for this selection" description={description} />
    );
    const common = { label: info.title, toolbarTitle: title };
    switch (tab) {
      case 'daily': {
        const rows = dailySales(data.orders, filters);
        return {
          rows: [
            [
              'Date',
              'Orders',
              'Items sold',
              `Net sales ${CURRENCY.code}`,
              `Tax ${CURRENCY.code}`,
              `Total ${CURRENCY.code}`,
              `Collected ${CURRENCY.code}`,
              `Unpaid ${CURRENCY.code}`,
              `Avg order ${CURRENCY.code}`,
              'Cancelled',
            ],
            ...rows.map((row) => [
              row.day,
              row.orders,
              row.items,
              amount(row.net),
              amount(row.tax),
              amount(row.total),
              amount(row.collected),
              amount(row.unpaid),
              amount(row.average),
              row.cancelled,
            ]),
          ],
          node: (
            <DataTable
              {...common}
              id="report-daily"
              data={rows}
              columns={dailyColumns}
              getRowId={(row) => row.day}
              emptyMessage={empty()}
            />
          ),
        };
      }
      case 'items': {
        const rows = itemSales(data.orders, filters).filter((row) =>
          matches(row.name, row.category),
        );
        return {
          rows: [
            [
              'Item',
              'Category',
              'Qty sold',
              'Orders',
              `Avg price ${CURRENCY.code}`,
              `Net sales ${CURRENCY.code}`,
              'Share %',
            ],
            ...rows.map((row) => [
              row.name,
              row.category,
              row.quantity,
              row.orders,
              amount(row.average),
              amount(row.net),
              row.share.toFixed(1),
            ]),
          ],
          node: (
            <DataTable
              {...common}
              id="report-items"
              data={rows}
              columns={itemColumns}
              getRowId={(row) => row.menuId}
              search={searchProps('Search items', 'Search item or category…')}
              emptyMessage={empty('No items were sold in this range.')}
            />
          ),
        };
      }
      case 'categories': {
        const rows = categorySales(data.orders, filters);
        return {
          rows: [
            [
              'Category',
              'Items sold',
              'Orders',
              `Net sales ${CURRENCY.code}`,
              'Share %',
              'Top item',
            ],
            ...rows.map((row) => [
              row.category,
              row.quantity,
              row.orders,
              amount(row.net),
              row.share.toFixed(1),
              `${row.topItem} (${row.topQuantity})`,
            ]),
          ],
          node: (
            <DataTable
              {...common}
              id="report-categories"
              data={rows}
              columns={categoryColumns}
              getRowId={(row) => row.category}
              emptyMessage={empty('No items were sold in this range.')}
            />
          ),
        };
      }
      case 'payments': {
        const rows = paymentSales(data.orders, filters);
        return {
          rows: [
            [
              'Method',
              'Orders',
              `Total ${CURRENCY.code}`,
              'Share %',
              `Avg order ${CURRENCY.code}`,
              ...SERVICES.map((service) => `${service} ${CURRENCY.code}`),
            ],
            ...rows.map((row) => [
              row.method,
              row.orders,
              amount(row.total),
              row.share.toFixed(1),
              amount(row.average),
              ...SERVICES.map((service) => amount(row.services[service] ?? 0)),
            ]),
          ],
          node: (
            <DataTable
              {...common}
              id="report-payments"
              data={rows}
              columns={paymentColumns}
              getRowId={(row) => row.method}
              emptyMessage={empty()}
            />
          ),
        };
      }
      case 'cancellations': {
        const rows = cancelled.filter((row) => matches(row.id, row.customer));
        return {
          rows: [
            [
              'Order ID',
              'Created',
              'Cancelled',
              'Minutes to cancel',
              'Service',
              'Guest',
              'Items',
              `Value lost ${CURRENCY.code}`,
            ],
            ...rows.map((row) => [
              row.id,
              row.createdAt,
              row.cancelledAt ?? '',
              row.minutes ?? '',
              row.type,
              row.customer,
              row.itemsLabel,
              amount(row.total),
            ]),
          ],
          node: (
            <DataTable
              {...common}
              id="report-cancellations"
              data={rows}
              columns={cancellationColumns}
              getRowId={(row) => row.id}
              search={searchProps('Search cancellations', 'Search order or guest…')}
              emptyMessage={empty('No orders were cancelled in this range.')}
            />
          ),
        };
      }
      default: {
        const rows = orders.filter((order) => matches(order.id, order.customer));
        return {
          rows: [
            [
              'Order ID',
              'Created',
              'Guest',
              'Service',
              `Total ${CURRENCY.code}`,
              'Payment',
              'Paid',
              'Kitchen status',
            ],
            ...rows.map((order) => [
              order.id,
              order.createdAt,
              order.customer,
              order.type,
              amount(order.total),
              order.payment,
              order.paid ? 'Yes' : 'No',
              order.status,
            ]),
          ],
          node: (
            <DataTable
              {...common}
              id="order-report"
              data={rows}
              columns={orderColumns}
              getRowId={(row) => row.id}
              search={searchProps('Search orders', 'Search order or guest…')}
              emptyMessage={empty()}
            />
          ),
        };
      }
    }
  })() as { rows: (string | number)[][]; node: ReactNode };

  const heading =
    range.from === range.to
      ? longDate.format(new Date(`${range.from}T12:00:00`))
      : `${shortDate.format(new Date(`${range.from}T12:00:00`))} – ${longDate.format(new Date(`${range.to}T12:00:00`))}`;

  return (
    <div className="dashboard-view reports-view">
      <div className="dashboard-header">
        <div className="sale-title">
          <h1>Sales reports</h1>
          <p>{heading}</p>
        </div>
        <div className="dashboard-controls">
          <FilterMenu
            active={filtered}
            onReset={() => {
              setService('All services');
              setPayment('All payments');
            }}
            fields={[
              {
                key: 'service',
                label: 'Service type',
                value: service,
                onChange: setService,
                options: ['All services', ...SERVICES],
              },
              {
                key: 'payment',
                label: 'Payment status',
                value: payment,
                onChange: setPayment,
                options: ['All payments', 'Paid', 'Unpaid'],
              },
            ]}
          />
          <div className="dashboard-controls-right">
            <DateRangeControl
              value={range}
              onChange={(next) => setRange(normalizeRange(next.from, next.to))}
              today={today}
              presets={presets}
              label="Report dates"
            />
            <Button
              variant="outline"
              size="sm"
              className="dashboard-export"
              onClick={() =>
                downloadCsv(`teatime-${tab}-${range.from}-to-${range.to}.csv`, table.rows)
              }
              title={`Export ${info.exportName}`}
              aria-label={`Export ${info.exportName}`}
            >
              <Download size={15} />
              <span>Export</span>
            </Button>
          </div>
        </div>

        <SummaryCards
          items={[
            {
              label: 'Collected sales',
              value: money(sales),
              detail: 'Including 5% GST',
              icon: Banknote,
              tone: 'red',
            },
            {
              label: 'Orders',
              value: orders.length,
              detail: (
                <>
                  <span className="metric-good">Paid {paid.length}</span>
                  <span>Unpaid {orders.length - paid.length}</span>
                </>
              ),
              icon: ReceiptText,
              tone: 'amber',
            },
            {
              label: 'Average order value',
              value: money(paid.length ? sales / paid.length : 0),
              detail: 'Per paid order',
              icon: ShoppingBag,
              tone: 'green',
            },
            {
              label: 'Active orders',
              value: active,
              detail: `Completed ${orders.length - active}`,
              icon: ChefHat,
              tone: 'blue',
            },
            {
              label: 'Low stock items',
              value: low.length,
              detail: (
                <Link to="/inventory">
                  View inventory
                  <ArrowRight size={10} />
                </Link>
              ),
              icon: Package,
              tone: 'orange',
            },
          ]}
        />
      </div>

      <SectionTabs
        label="Report type"
        value={tab}
        onChange={changeTab}
        tabs={TABS.map((value) => ({
          value,
          label: TAB_INFO[value].label,
          icon: TAB_INFO[value].icon,
          ...(value === 'orders' ? { count: orders.length } : {}),
          ...(value === 'cancellations' ? { count: cancelled.length } : {}),
        }))}
      />

      <section className="panel listing-panel" key={tab}>
        {table.node}
      </section>
    </div>
  );
}
