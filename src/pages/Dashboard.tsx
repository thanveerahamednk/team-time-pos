import { Link } from 'react-router-dom';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import {
  ArrowUpRight,
  ArrowRight,
  Download,
  IndianRupee,
  ReceiptText,
  ShoppingBag,
  Package,
  Coffee,
} from 'lucide-react';
import { Button } from '../components/ui/button';
import { useSnapshot } from '../lib/queries';
import { money } from '../lib/utils';
export function Dashboard({ reports = false }: { reports?: boolean }) {
  const { data } = useSnapshot();
  if (!data) return null;
  const today = new Date().toLocaleDateString('en-CA');
  const todaysOrders = data.orders.filter(
    (o) => new Date(o.createdAt).toLocaleDateString('en-CA') === today,
  );
  const paid = todaysOrders.filter((o) => o.paid);
  const sales = paid.reduce((s, o) => s + o.total, 0);
  const chart = Array.from({ length: 12 }, (_, i) => ({
    hour: `${String(i * 2).padStart(2, '0')}:00`,
    sales: paid
      .filter((o) => Math.floor(new Date(o.createdAt).getHours() / 2) === i)
      .reduce((s, o) => s + o.total, 0),
  }));
  const low = data.inventory.filter((i) => i.qty < i.min);
  const bestSellers = Object.values(
    paid
      .flatMap((o) => o.items)
      .reduce<Record<string, { name: string; quantity: number; total: number }>>((acc, i) => {
        const prev = acc[i.menuId] || { name: i.name, quantity: 0, total: 0 };
        acc[i.menuId] = {
          name: i.name,
          quantity: prev.quantity + i.quantity,
          total: prev.total + i.quantity * i.price,
        };
        return acc;
      }, {}),
  )
    .sort((a, b) => b.quantity - a.quantity)
    .slice(0, 5);
  function exportCSV() {
    const rows = [
      ['Order ID', 'Created', 'Guest', 'Service', 'Total INR', 'Payment', 'Paid', 'Kitchen status'],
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
      .map((r) =>
        r
          .map(
            (v) =>
              `"${String(v)
                .replace(/^[=+@-]/, "'$&")
                .replaceAll('"', '""')}"`,
          )
          .join(','),
      )
      .join('\r\n');
    const url = URL.createObjectURL(new Blob([content], { type: 'text/csv;charset=utf-8;' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `teatime-orders-${today}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="page-kicker">
            {reports ? 'THE STORY BEHIND YOUR SERVICE' : 'HERE’S TO A GOOD DAY'}
          </div>
          <h1>
            {reports ? 'Sales reports' : 'Your daily overview'}
            <span className="heading-dot">.</span>
          </h1>
          <p>
            {reports
              ? 'A clearer picture of what’s working.'
              : 'A fresh look at your restaurant, before the next rush.'}
          </p>
        </div>
        <Button variant="outline" onClick={exportCSV}>
          <Download size={16} />
          Export orders
        </Button>
      </div>
      <div className="overview-date">
        <span className="status-dot" />
        Today,{' '}
        {new Date().toLocaleDateString('en-IN', {
          weekday: 'long',
          day: 'numeric',
          month: 'long',
          year: 'numeric',
        })}
        <span>Mumbai Central</span>
      </div>
      <div className="stats-grid dashboard-stats">
        <div className="stat-card">
          <div>
            <span>Today’s collected sales</span>
            <IndianRupee size={18} />
          </div>
          <strong>{money(sales)}</strong>
          <p>Including 5% GST</p>
        </div>
        <div className="stat-card">
          <div>
            <span>Orders today</span>
            <ReceiptText size={18} />
          </div>
          <strong>{todaysOrders.length.toString().padStart(2, '0')}</strong>
          <p>
            {paid.length} paid · {todaysOrders.length - paid.length} awaiting payment
          </p>
        </div>
        <div className="stat-card">
          <div>
            <span>Average paid order</span>
            <ShoppingBag size={18} />
          </div>
          <strong>{money(paid.length ? sales / paid.length : 0)}</strong>
          <p>Little orders. Lasting impressions.</p>
        </div>
        <div className="stat-card">
          <div>
            <span>Stock to watch</span>
            <Package size={18} />
          </div>
          <strong>{low.length.toString().padStart(2, '0')}</strong>
          <Link className="stat-link" to="/inventory">
            View inventory
            <ArrowUpRight size={14} />
          </Link>
        </div>
      </div>
      <div className="dashboard-grid">
        <section className="panel sales-chart">
          <div className="panel-toolbar">
            <div>
              <h2>Sales through the day</h2>
              <p className="muted">Collected payments, including GST</p>
            </div>
            <span className="chart-legend">
              <i />
              Sales
            </span>
          </div>
          <div className="chart-container">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chart} margin={{ top: 16, right: 16, left: 8, bottom: 0 }}>
                <defs>
                  <linearGradient id="sales-fill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#ed262a" stopOpacity={0.16} />
                    <stop offset="100%" stopColor="#ed262a" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 5" vertical={false} stroke="#eee9e6" />
                <XAxis
                  dataKey="hour"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: '#99918c' }}
                  minTickGap={32}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: '#99918c' }}
                  tickFormatter={(v) => `₹${v}`}
                  width={60}
                />
                <Tooltip
                  formatter={(value) => [money(Number(value)), 'Sales']}
                  contentStyle={{ borderRadius: 10, border: '1px solid #eee9e6', fontSize: 12 }}
                />
                <Area
                  type="monotone"
                  dataKey="sales"
                  stroke="#ed262a"
                  strokeWidth={2.5}
                  fill="url(#sales-fill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          {!paid.length && (
            <p className="chart-empty-note">Your sales story starts with your first paid order.</p>
          )}
        </section>
        <section className="panel bestsellers">
          <div className="panel-toolbar">
            <h2>Today’s favourites</h2>
            <Coffee size={19} />
          </div>
          {bestSellers.length ? (
            <div className="bestseller-list">
              {bestSellers.map((i, index) => (
                <div key={i.name}>
                  <span className="rank">{String(index + 1).padStart(2, '0')}</span>
                  <div>
                    <strong>{i.name}</strong>
                    <p>{i.quantity} sold</p>
                  </div>
                  <strong>{money(i.total)}</strong>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <Coffee size={32} strokeWidth={1.2} />
              <h3>What will be today’s favourite?</h3>
              <p>Your bestselling dishes will appear here as paid orders come in.</p>
              <Link className="text-link inline-link" to="/pos">
                Take an order
                <ArrowRight size={14} />
              </Link>
            </div>
          )}
        </section>
      </div>
      <div className="dashboard-grid dashboard-bottom">
        <section className="panel">
          <div className="panel-toolbar">
            <h2>Recent orders</h2>
            <Link className="table-action" to="/orders">
              View all
              <ArrowUpRight size={14} />
            </Link>
          </div>
          {data.orders.length ? (
            <div className="recent-order-list">
              {data.orders.slice(0, 5).map((o) => (
                <div key={o.id}>
                  <span className="stock-icon">
                    <ReceiptText size={18} />
                  </span>
                  <div>
                    <strong>#{o.id}</strong>
                    <p>
                      {o.type} · {o.items.reduce((s, i) => s + i.quantity, 0)} items
                    </p>
                  </div>
                  <span className={`badge ${o.paid ? 'badge-green' : 'badge-neutral'}`}>
                    {o.paid ? 'Paid' : 'Unpaid'}
                  </span>
                  <strong>{money(o.total)}</strong>
                </div>
              ))}
            </div>
          ) : (
            <div className="small-empty">
              <ReceiptText size={23} />
              <p>Fresh orders will find their home here.</p>
            </div>
          )}
        </section>
        <section className="panel">
          <div className="panel-toolbar">
            <h2>A little attention needed</h2>
            <span className="badge badge-orange">{low.length} items</span>
          </div>
          <div className="stock-watch">
            {low.map((i) => (
              <div key={i.id}>
                <span className="warning-dot" />
                <div>
                  <strong>{i.name}</strong>
                  <p>
                    {i.qty} {i.unit} left · Minimum {i.min}
                  </p>
                </div>
                <Link to="/inventory" className="table-action">
                  Restock
                  <ArrowUpRight size={13} />
                </Link>
              </div>
            ))}
            {!low.length && (
              <div className="small-empty">
                <Package size={24} />
                <p>Your shelves are in good shape.</p>
              </div>
            )}
          </div>
        </section>
      </div>
    </>
  );
}
