import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import {
  LayoutDashboard,
  UtensilsCrossed,
  ReceiptText,
  ChefHat,
  Package,
  ChartNoAxesCombined,
  LogOut,
  Bell,
  Menu,
  X,
  MapPin,
  Wifi,
  WifiOff,
  HelpCircle,
  ArrowUpRight,
} from 'lucide-react';
import { Preferences } from '@capacitor/preferences';
import { Brand } from './Brand';
import { Button } from './ui/button';
import { Dialog } from './ui/dialog';
import { useStore } from '../store';
import { connectRealtime, enablePush, isDemo } from '../lib/api';
import { useSnapshot } from '../lib/queries';
const navigation = [
  { to: '/overview', label: 'Overview', icon: LayoutDashboard },
  { to: '/pos', label: 'Point of sale', icon: UtensilsCrossed },
  { to: '/orders', label: 'Orders & cashier', icon: ReceiptText },
  { to: '/kitchen', label: 'Kitchen display', icon: ChefHat },
  { to: '/inventory', label: 'Inventory', icon: Package },
  { to: '/reports', label: 'Sales reports', icon: ChartNoAxesCombined },
];
export function Shell() {
  const [mobile, setMobile] = useState(false);
  const [help, setHelp] = useState(false);
  const [notifications, setNotifications] = useState(false);
  const [online, setOnline] = useState(navigator.onLine);
  const location = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data, error, isPending, refetch } = useSnapshot();
  const session = useStore((s) => s.session);
  const notify = useStore((s) => s.notify);
  useEffect(
    () =>
      connectRealtime(() => {
        void queryClient.invalidateQueries({ queryKey: ['snapshot'] });
      }),
    [queryClient],
  );
  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    return () => {
      window.removeEventListener('online', update);
      window.removeEventListener('offline', update);
    };
  }, []);
  useEffect(() => {
    setMobile(false);
  }, [location.pathname]);
  async function logout() {
    await Preferences.remove({ key: 'teatime-remembered-session' });
    useStore.getState().logout();
    queryClient.clear();
    navigate('/login');
  }
  const current = navigation.find((n) => location.pathname.startsWith(n.to));
  const lowStock = data?.inventory.filter((i) => i.qty < i.min) || [];
  return (
    <div className="app-shell">
      {mobile && (
        <button
          aria-label="Close navigation"
          className="sidebar-backdrop"
          onClick={() => setMobile(false)}
        />
      )}
      <aside className={`sidebar ${mobile ? 'sidebar-open' : ''}`}>
        <div className="sidebar-brand">
          <Brand compact />
          <button className="mobile-close" onClick={() => setMobile(false)} aria-label="Close menu">
            <X size={20} />
          </button>
        </div>
        <div className="outlet-switch">
          <span className="outlet-icon">
            <MapPin size={18} />
          </span>
          <div>
            <strong>Mumbai Central</strong>
            <span>Outlet #TT-001</span>
          </div>
        </div>
        <p className="nav-section-label">WORKSPACE</p>
        <nav>
          {navigation.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            >
              <Icon size={19} />
              <span>{label}</span>
              {to === '/kitchen' &&
                !!data?.orders.filter((o) => o.status !== 'Completed').length && (
                  <span className="nav-count">
                    {data.orders.filter((o) => o.status !== 'Completed').length}
                  </span>
                )}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="shift-note">
            <span className="status-dot" />
            <span>Ready for a great service</span>
          </div>
          <button className="nav-link" onClick={() => setHelp(true)}>
            <HelpCircle size={19} />
            Help & support
            <ArrowUpRight size={15} />
          </button>
          <div className="user-profile">
            <span className="avatar">OM</span>
            <div>
              <strong>{session?.name}</strong>
              <span>{session?.email}</span>
            </div>
            <button onClick={() => void logout()} aria-label="Sign out" title="Sign out">
              <LogOut size={18} />
            </button>
          </div>
        </div>
      </aside>
      <div className="app-main">
        <header className="topbar">
          <div className="topbar-left">
            <button className="mobile-menu" onClick={() => setMobile(true)} aria-label="Open menu">
              <Menu size={22} />
            </button>
            <span className="breadcrumb">
              Workspace <span>/</span> <strong>{current?.label}</strong>
            </span>
          </div>
          <div className="topbar-right">
            <span className={`connection ${!online ? 'offline' : ''}`}>
              {online ? <Wifi size={14} /> : <WifiOff size={14} />}{' '}
              {isDemo ? 'Local workspace' : online ? 'Connected' : 'Offline'}
            </span>
            <span className="topbar-divider" />
            <button
              className="notification-button"
              aria-label="Notifications"
              onClick={() => setNotifications(true)}
            >
              <Bell size={19} />
              {lowStock.length > 0 && <span />}
            </button>
            <span className="avatar avatar-small">OM</span>
          </div>
        </header>
        <main className="workspace">
          {error ? (
            <div className="empty-state">
              <Package size={32} />
              <h2>We couldn’t load your workspace.</h2>
              <p>Check your connection, then try again.</p>
              <Button onClick={() => void refetch()}>Try again</Button>
            </div>
          ) : isPending ? (
            <div className="loading-workspace">Getting your workspace ready…</div>
          ) : (
            <Outlet />
          )}
        </main>
        <footer className="app-footer">
          <span>
            TeaTime Restaurant <span>·</span> Mumbai Central
          </span>
          <span>
            {isDemo
              ? 'Demo workspace · Data saved on this device'
              : 'Restaurant operations, in one place'}
          </span>
        </footer>
      </div>
      <Dialog
        open={help}
        onOpenChange={setHelp}
        title="Here to help"
        description="A quick guide to your TeaTime workspace."
      >
        <div className="help-content">
          <p>
            <strong>Point of sale</strong>Add items, choose a service type, and send an order to the
            kitchen or record a payment.
          </p>
          <p>
            <strong>Kitchen display</strong>Move orders from new to preparing, ready, then
            completed.
          </p>
          <p>
            <strong>Inventory</strong>Request stock and confirm received quantities to update your
            stock list.
          </p>
          <p className="muted">
            Payments are recorded in this workspace. A payment terminal or gateway must confirm
            funds separately.
          </p>
        </div>
      </Dialog>
      <Dialog
        open={notifications}
        onOpenChange={setNotifications}
        title="Notifications"
        description="Keep an eye on what needs your attention."
      >
        <div className="notification-list">
          {lowStock.length ? (
            lowStock.map((i) => (
              <div key={i.id}>
                <span className="stock-icon">
                  <Package size={18} />
                </span>
                <div>
                  <strong>{i.name} is running low</strong>
                  <p>
                    {i.qty} {i.unit} on hand · Minimum {i.min} {i.unit}
                  </p>
                </div>
              </div>
            ))
          ) : (
            <p className="muted">You’re all caught up. Stock levels look good.</p>
          )}
        </div>
        <Button
          variant="outline"
          className="w-full"
          onClick={() => {
            void enablePush()
              .then((enabled) =>
                notify(
                  enabled
                    ? 'Push notifications enabled.'
                    : 'Push notifications require an installed mobile app and permission.',
                ),
              )
              .catch(() => notify('Could not enable notifications. Check your device settings.'));
          }}
        >
          <Bell size={16} />
          Enable device notifications
        </Button>
      </Dialog>
    </div>
  );
}
