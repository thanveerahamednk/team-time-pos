import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BarChart,
  Bar,
  Cell,
  PieChart,
  Pie,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LabelList,
} from 'recharts';
import {
  ArrowRight,
  Download,
  Banknote,
  ReceiptText,
  ShoppingBag,
  Package,
  ChefHat,
  Layers,
  ChartNoAxesColumnIncreasing,
  TriangleAlert,
  UsersRound,
} from 'lucide-react';
import { Button } from '../components/ui/button';
import { useSnapshot } from '../lib/queries';
import { money } from '../lib/utils';
import { CURRENCY } from '../config';
import { useLocalDay, useStaffWorkspace } from '../lib/staff-queries';
import { menu } from '../data';
import {
  SummaryCards,
  PanelHeader,
  EmptyState,
  type SummaryItem,
} from '../components/common/Workspace';
import { FilterMenu, DateControl } from '../components/common/Filters';
import { DataTable, type DataColumn } from '../components/table/DataTable';
import type { Order } from '../types';

const colors = ['#ff1234', '#ff8b13', '#ffc329', '#0da3dc', '#a73bea'];
const localDate = (value: Date) =>
  `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}-${String(value.getDate()).padStart(2, '0')}`;

export function Dashboard({ reports = false }: { reports?: boolean }) {
  const { data } = useSnapshot();
  const staff = useStaffWorkspace(!reports);
  const [today] = useLocalDay();
  const [date, setDate] = useState(today);
  const [service, setService] = useState('All services');
  const [payment, setPayment] = useState('All payments');
  const present = staff.data?.employees.filter(
    (employee) => staff.data?.attendance[employee.id]?.[today]?.status === 'Present',
  ).length;
  const absent = staff.data?.employees.filter(
    (employee) => staff.data?.attendance[employee.id]?.[today]?.status === 'Absent',
  ).length;
  const employeesCard: SummaryItem = {
    label: 'Employees',
    value: staff.data?.employees.length ?? '—',
    detail: staff.isError ? (
      'Attendance unavailable'
    ) : (
      <>
        <span className="metric-good">Present {present ?? '—'}</span>
        <span>Absent {absent ?? '—'}</span>
      </>
    ),
    icon: UsersRound,
    tone: 'blue',
  };
  if (!data) return null;
  const orders = data.orders.filter(
    (o) =>
      o.status !== 'Cancelled' &&
      localDate(new Date(o.createdAt)) === date &&
      (service === 'All services' || o.type === service) &&
      (payment === 'All payments' || (payment === 'Paid' ? o.paid : !o.paid)),
  );
  const paid = orders.filter((o) => o.paid);
  const sales = paid.reduce((sum, o) => sum + o.total, 0);
  const low = data.inventory.filter((i) => i.qty < i.min);
  const active = orders.filter((o) => o.status !== 'Completed').length;
  const chart = Array.from({ length: 12 }, (_, i) => ({
    hour: `${String(i * 2).padStart(2, '0')}:00`,
    orders: orders.filter((o) => Math.floor(new Date(o.createdAt).getHours() / 2) === i).length,
  }));
  const peak = Math.max(...chart.map((item) => item.orders), 1);
  const bestSellers = Object.values(
    paid
      .flatMap((o) => o.items)
      .reduce<Record<string, { name: string; quantity: number; total: number }>>((acc, item) => {
        const previous = acc[item.menuId] || { name: item.name, quantity: 0, total: 0 };
        acc[item.menuId] = {
          name: item.name,
          quantity: previous.quantity + item.quantity,
          total: previous.total + item.quantity * item.price,
        };
        return acc;
      }, {}),
  )
    .sort((a, b) => b.quantity - a.quantity)
    .slice(0, 5);
  const mix = Object.values(
    paid
      .flatMap((o) => o.items)
      .reduce<Record<string, { name: string; value: number }>>((acc, item) => {
        const name = menu.find((m) => m.id === item.menuId)?.category || 'Other';
        acc[name] = { name, value: (acc[name]?.value || 0) + item.price * item.quantity };
        return acc;
      }, {}),
  ).sort((a, b) => b.value - a.value);
  const mixTotal = mix.reduce((sum, item) => sum + item.value, 0);
  const filtered = service !== 'All services' || payment !== 'All payments';

  function exportCSV() {
    const rows = [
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
      ...data!.orders.map((o) => [
        o.id,
        o.createdAt,
        o.customer,
        o.type,
        String(o.total),
        o.payment,
        o.paid ? 'Yes' : 'No',
        o.status,
      ]),
    ];
    const content = rows
      .map((row) =>
        row
          .map(
            (value) =>
              `"${String(value)
                .replace(/^[=+@-]/, "'$&")
                .replaceAll('"', '""')}"`,
          )
          .join(','),
      )
      .join('\r\n');
    const url = URL.createObjectURL(new Blob([content], { type: 'text/csv;charset=utf-8;' }));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `teatime-orders-${today}.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  const recentColumns: DataColumn<Order>[] = [
    {
      accessorKey: 'id',
      header: 'Order',
      size: 165,
      minSize: 130,
      cell: ({ row }) => (
        <Link className="table-action" to="/orders">
          #{row.original.id}
        </Link>
      ),
    },
    { accessorKey: 'type', header: 'Service', size: 105, minSize: 90 },
    {
      accessorKey: 'total',
      header: 'Total',
      size: 110,
      minSize: 90,
      meta: { align: 'right' },
      cell: ({ row }) => money(row.original.total),
    },
    {
      id: 'paid',
      accessorFn: (order) => (order.paid ? 'Paid' : 'Unpaid'),
      header: 'Payment',
      size: 100,
      minSize: 85,
      cell: ({ row }) => (
        <span className={`badge ${row.original.paid ? 'badge-green' : 'badge-orange'}`}>
          {row.original.paid ? 'Paid' : 'Unpaid'}
        </span>
      ),
    },
  ];
  const reportColumns: DataColumn<Order>[] = [
    ...recentColumns,
    { accessorKey: 'customer', header: 'Guest', size: 160 },
    {
      accessorKey: 'createdAt',
      header: 'Date and time',
      size: 185,
      cell: ({ row }) => new Date(row.original.createdAt).toLocaleString('en-IN'),
    },
    { accessorKey: 'status', header: 'Kitchen', size: 120 },
  ];
  return (
    <div className={`dashboard-view ${reports ? 'reports-view' : ''}`}>
      <h1 className="sr-only">{reports ? 'Sales reports' : 'Dashboard'}</h1>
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
              options: ['All services', 'Dine in', 'Takeaway', 'Drive-thru'],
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
          <Button
            variant="outline"
            size="sm"
            className="dashboard-export"
            onClick={exportCSV}
            title="Export orders"
            aria-label="Export orders"
          >
            <Download size={15} />
            <span>Export orders</span>
          </Button>
          <DateControl value={date} onChange={setDate} today={today} label="Dashboard date" />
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
          ...(!reports ? [employeesCard] : []),
        ]}
      />

      {!reports && (
        <>
          <div className="dashboard-summary-grid">
            <section className="panel dashboard-orders-panel">
              <PanelHeader title="Recent orders" icon={ReceiptText}>
                <Link to="/orders">
                  View all
                  <ArrowRight size={12} />
                </Link>
              </PanelHeader>
              <DataTable
                id="dashboard-recent"
                label="Recent orders"
                data={orders.slice(0, 5)}
                columns={recentColumns}
                getRowId={(row) => row.id}
                compact
                showPagination={false}
                showToolbar={false}
                emptyMessage={
                  <EmptyState
                    icon={ReceiptText}
                    title="No orders for this selection"
                    description="New orders will appear here."
                  >
                    <Link className="table-action" to="/pos">
                      Create order
                      <ArrowRight size={12} />
                    </Link>
                  </EmptyState>
                }
              />
            </section>

            <section className="panel dashboard-mix-panel">
              <PanelHeader title="Sales mix" icon={Layers} />
              <div className="sales-mix-content">
                <div className="sales-donut">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={mix.length ? mix : [{ name: 'No sales', value: 1 }]}
                        dataKey="value"
                        innerRadius="68%"
                        outerRadius="92%"
                        startAngle={90}
                        endAngle={-270}
                        stroke="#fff"
                        strokeWidth={2}
                        isAnimationActive={false}
                      >
                        {(mix.length ? mix : [{ name: 'No sales', value: 1 }]).map(
                          (item, index) => (
                            <Cell
                              key={item.name}
                              fill={mix.length ? colors[index % colors.length] : '#eceff2'}
                            />
                          ),
                        )}
                      </Pie>
                      {mix.length > 0 && (
                        <Tooltip
                          formatter={(value) => [money(Number(value)), 'Sales before GST']}
                          contentStyle={{ fontSize: 11, borderRadius: 4, borderColor: '#e4e9ef' }}
                        />
                      )}
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="donut-label">
                    <span>{CURRENCY.code}</span>
                    <strong>
                      {mixTotal >= 1000
                        ? `${(mixTotal / 1000).toFixed(1)}k`
                        : mixTotal.toLocaleString(CURRENCY.locale, {
                            minimumFractionDigits: CURRENCY.fractionDigits,
                            maximumFractionDigits: CURRENCY.fractionDigits,
                          })}
                    </strong>
                    <small>Sales before GST</small>
                  </div>
                </div>
                <div className="mix-legend">
                  {mix.length ? (
                    mix.map((item, index) => (
                      <div key={item.name}>
                        <i style={{ background: colors[index % colors.length] }} />
                        <span>{item.name}</span>
                        <strong>{Math.round((item.value / mixTotal) * 100)}%</strong>
                      </div>
                    ))
                  ) : (
                    <p>No paid sales for this selection.</p>
                  )}
                </div>
              </div>
            </section>

            <section className="panel dashboard-alerts-panel">
              <PanelHeader title="Stock alerts" icon={TriangleAlert}>
                <span>{low.length}</span>
              </PanelHeader>
              <div className="dashboard-stock-alerts">
                {low.length ? (
                  low.map((item) => (
                    <Link className="dashboard-stock-alert" to="/inventory" key={item.id}>
                      <TriangleAlert size={15} />
                      <div>
                        <strong>{item.name}</strong>
                        <p>
                          {item.qty} {item.unit} left · Minimum {item.min}
                        </p>
                      </div>
                      <ArrowRight size={12} />
                    </Link>
                  ))
                ) : (
                  <div className="dashboard-empty">
                    <Package size={24} />
                    <strong>Stock levels are healthy</strong>
                    <span>No low stock alerts.</span>
                  </div>
                )}
              </div>
            </section>
          </div>

          <section className="panel dashboard-hourly-panel">
            <PanelHeader title="Hourly order volume" icon={ChartNoAxesColumnIncreasing}>
              <span>{orders.length} orders</span>
            </PanelHeader>
            <div className="dashboard-hourly-chart">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={chart}
                  margin={{ top: 22, right: 16, left: 0, bottom: 0 }}
                  barCategoryGap="16%"
                >
                  <CartesianGrid vertical={false} stroke="#edf0f5" />
                  <XAxis
                    dataKey="hour"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 10, fill: '#6e7d8e' }}
                    minTickGap={16}
                  />
                  <YAxis
                    allowDecimals={false}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 10, fill: '#6e7d8e' }}
                    width={38}
                    domain={[0, 'auto']}
                  />
                  <Tooltip
                    cursor={{ fill: '#f7f8fa' }}
                    formatter={(value) => [Number(value), 'Orders']}
                    contentStyle={{ fontSize: 11, borderRadius: 4, borderColor: '#e4e9ef' }}
                  />
                  <Bar dataKey="orders" radius={[5, 5, 0, 0]} maxBarSize={92}>
                    {chart.map((item) => (
                      <Cell
                        key={item.hour}
                        fill={item.orders >= peak * 0.75 ? '#ff273c' : '#d3dce5'}
                      />
                    ))}
                    <LabelList
                      dataKey="orders"
                      position="top"
                      formatter={(value) => (Number(value) > 0 ? String(value) : '')}
                      style={{ fontSize: 10, fill: '#e91d35' }}
                    />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>
        </>
      )}

      {reports && (
        <section className="panel listing-panel">
          <DataTable
            id="order-report"
            label="Order report"
            toolbarTitle={
              <h2 className="data-table-title">
                <ReceiptText size={15} />
                Order report
              </h2>
            }
            data={orders}
            columns={reportColumns}
            getRowId={(row) => row.id}
            emptyMessage={<EmptyState icon={ReceiptText} title="No orders for this selection" />}
          />
        </section>
      )}
      {bestSellers.length > 0 && (
        <section className="panel dashboard-favourites-panel">
          <PanelHeader title="Top selling items" icon={ShoppingBag}>
            <span>Paid orders only</span>
          </PanelHeader>
          <div className="dashboard-favourites">
            {bestSellers.map((item, index) => (
              <div key={item.name}>
                <span className="favourite-rank">{index + 1}</span>
                <strong>{item.name}</strong>
                <span>{item.quantity} sold</span>
                <b>{money(item.total)}</b>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
