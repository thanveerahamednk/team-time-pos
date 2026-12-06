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
  RefreshCw,
  UsersRound,
} from 'lucide-react';
import { Preferences } from '@capacitor/preferences';
import { Brand } from './Brand';
import { Button } from './ui/button';
import { Dialog } from './ui/dialog';
import { useStore } from '../store';
import { connectRealtime, enablePush, isDemo } from '../lib/api';
import { useSnapshot } from '../lib/queries';
const navigation = [
  { to: '/overview', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/pos', label: 'Point of sale', icon: UtensilsCrossed },
  { to: '/orders', label: 'Orders & cashier', icon: ReceiptText },
  { to: '/kitchen', label: 'Kitchen display', icon: ChefHat },
  { to: '/inventory', label: 'Inventory', icon: Package },
  { to: '/reports', label: 'Sales reports', icon: ChartNoAxesCombined },
];
export function Shell() {
  const [mobile, setMobile] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [account, setAccount] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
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
    setExpanded(false);
  }, [location.pathname]);
  useEffect(() => {
    const closeMenu = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobile(false);
        setExpanded(false);
      }
    };
    window.addEventListener('keydown', closeMenu);
    return () => window.removeEventListener('keydown', closeMenu);
  }, []);
  async function logout() {
    await Preferences.remove({ key: 'teatime-remembered-session' });
    useStore.getState().logout();
    queryClient.clear();
    navigate('/login');
  }
  const lowStock = data?.inventory.filter((i) => i.qty < i.min) || [];
  const dashboard = ['/overview', '/reports'].includes(location.pathname);
  async function refresh() {
    setRefreshing(true);
    try {
      await queryClient.invalidateQueries({ queryKey: ['snapshot'] });
    } finally {
      setRefreshing(false);
    }
  }
  return (
    <div className={`app-shell ${expanded ? 'navigation-expanded' : ''}`}>
      <header className="topbar">
        <div className="topbar-left">
          <button
            className="rail-toggle desktop-rail-toggle"
            onClick={() => setExpanded(!expanded)}
            aria-label={expanded ? 'Collapse sidebar' : 'Expand sidebar'}
            aria-expanded={expanded}
            aria-controls="workspace-navigation"
          >
            <Menu size={20} />
          </button>
          <button
            className="rail-toggle mobile-rail-toggle"
            onClick={() => setMobile(!mobile)}
            aria-label={mobile ? 'Close menu' : 'Open menu'}
            aria-expanded={mobile}
            aria-controls="workspace-navigation"
          >
            <Menu size={20} />
          </button>
          <NavLink to="/overview" className="appbar-brand" aria-label="TeaTime dashboard">
            <Brand compact />
          </NavLink>
        </div>
        <div className="topbar-right">
          <span
            className={`connection ${!online ? 'offline' : ''}`}
            title={isDemo ? 'Data saved on this device' : online ? 'Connected' : 'Offline'}
          >
            {online ? <Wifi size={14} /> : <WifiOff size={14} />}
            <span>{isDemo ? 'Local workspace' : online ? 'Connected' : 'Offline'}</span>
          </span>
          <button
            className="appbar-action"
            aria-label="Refresh workspace"
            onClick={() => void refresh()}
            disabled={refreshing}
            title="Refresh workspace"
          >
            <RefreshCw size={19} className={refreshing ? 'spin' : ''} />
          </button>
          <button
            className="appbar-action account-action"
            aria-label="Account"
            onClick={() => setAccount(true)}
            title="Account"
          >
            <UsersRound size={20} />
          </button>
          <button
            className="notification-button appbar-action"
            aria-label="Notifications"
            onClick={() => setNotifications(true)}
            title="Notifications"
          >
            <Bell size={20} />
            {lowStock.length > 0 && <span className="notification-count">{lowStock.length}</span>}
          </button>
          <span className="topbar-divider" />
          <button
            className="profile-button"
            aria-label="Profile"
            onClick={() => setAccount(true)}
            title={session?.name}
          >
            <span className="avatar avatar-small">OM</span>
          </button>
        </div>
      </header>
      {mobile && (
        <button
          aria-label="Close navigation"
          className="sidebar-backdrop"
          onClick={() => setMobile(false)}
        />
      )}
      <aside
        id="workspace-navigation"
        aria-label="Workspace navigation"
        className={`sidebar ${mobile ? 'sidebar-open' : ''}`}
      >
        <div className="sidebar-mobile-heading">
          <span>Workspace</span>
          <button className="mobile-close" onClick={() => setMobile(false)} aria-label="Close menu">
            <X size={20} />
          </button>
        </div>
        <nav>
          {navigation.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              aria-label={label}
              title={label}
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            >
              <Icon size={19} />
              <span className="nav-link-label">{label}</span>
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
          <button
            className="nav-link"
            onClick={() => setHelp(true)}
            aria-label="Help & support"
            title="Help & support"
          >
            <HelpCircle size={19} />
            <span className="nav-link-label">Help & support</span>
          </button>
          <button
            className="nav-link"
            onClick={() => void logout()}
            aria-label="Sign out"
            title="Sign out"
          >
            <LogOut size={18} />
            <span className="nav-link-label">Sign out</span>
          </button>
        </div>
      </aside>
      <div className="app-main">
        <main className={`workspace ${dashboard ? 'workspace-dashboard' : ''}`}>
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
        open={account}
        onOpenChange={setAccount}
        title="Your account"
        description="Your TeaTime restaurant workspace."
      >
        <div className="account-details">
          <span className="avatar">OM</span>
          <div>
            <strong>{session?.name}</strong>
            <p>{session?.email}</p>
          </div>
        </div>
        <div className="account-outlet">
          <MapPin size={18} />
          <div>
            <strong>Mumbai Central</strong>
            <p>Outlet #TT-001</p>
          </div>
        </div>
        <Button
          variant="outline"
          className="w-full"
          onClick={() => {
            setAccount(false);
            void logout();
          }}
        >
          <LogOut size={16} />
          Sign out of workspace
        </Button>
      </Dialog>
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
