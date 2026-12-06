import { useEffect, useRef, useState } from 'react';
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
  HelpCircle,
  RefreshCw,
  UsersRound,
} from 'lucide-react';
import { Preferences } from '@capacitor/preferences';
import { Brand } from './Brand';
import { AppbarClock } from './AppbarClock';
import { Button } from './ui/button';
import { Dialog } from './ui/dialog';
import { useStore } from '../store';
import { connectRealtime, enablePush } from '../lib/api';
import { OUTLET } from '../config';
import { useSnapshot } from '../lib/queries';
const navigation = [
  { to: '/overview', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/pos', label: 'Point of sale', icon: UtensilsCrossed },
  { to: '/orders', label: 'Orders & cashier', icon: ReceiptText },
  { to: '/kitchen', label: 'Kitchen display', icon: ChefHat },
  { to: '/inventory', label: 'Inventory', icon: Package },
  { to: '/employees', label: 'Employees', icon: UsersRound },
  { to: '/reports', label: 'Sales reports', icon: ChartNoAxesCombined },
];
export function Shell() {
  const [mobile, setMobile] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [account, setAccount] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [help, setHelp] = useState(false);
  const [notifications, setNotifications] = useState(false);
  const sidebarRef = useRef<HTMLElement>(null);
  const sidebarToggleRef = useRef<HTMLButtonElement>(null);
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
    setMobile(false);
    setExpanded(false);
  }, [location.pathname]);
  useEffect(() => {
    if (!expanded) return;
    const closeOutside = (event: PointerEvent) => {
      if (
        event.target instanceof Node &&
        !sidebarRef.current?.contains(event.target) &&
        !sidebarToggleRef.current?.contains(event.target)
      ) {
        setExpanded(false);
      }
    };
    document.addEventListener('pointerdown', closeOutside);
    return () => document.removeEventListener('pointerdown', closeOutside);
  }, [expanded]);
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
  const listing = ['/orders', '/inventory', '/employees', '/reports'].includes(location.pathname);
  async function refresh() {
    setRefreshing(true);
    try {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['snapshot'] }),
        queryClient.invalidateQueries({ queryKey: ['employees'] }),
      ]);
    } finally {
      setRefreshing(false);
    }
  }
  return (
    <div className={`app-shell ${expanded ? 'navigation-expanded' : ''}`}>
      <header className="topbar">
        <div className="topbar-left">
          <button
            ref={sidebarToggleRef}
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
          <span className="appbar-outlet">
            <MapPin size={13} aria-hidden="true" />
            {OUTLET.name}
          </span>
        </div>
        <div className="topbar-right">
          <AppbarClock />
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
            <img className="avatar avatar-small" src="/images/avatar.svg" alt="" />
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
        ref={sidebarRef}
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
                !!data?.orders.filter((o) => !['Completed', 'Cancelled'].includes(o.status))
                  .length && (
                  <span className="nav-count">
                    {
                      data.orders.filter((o) => !['Completed', 'Cancelled'].includes(o.status))
                        .length
                    }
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
        <main
          className={`workspace ${dashboard ? 'workspace-dashboard' : ''} ${listing ? 'workspace-listing' : ''} ${location.pathname === '/pos' ? 'workspace-pos' : ''}`}
        >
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
      </div>
      <Dialog
        open={account}
        onOpenChange={setAccount}
        title="Your account"
        description="Your TeaTime restaurant workspace."
      >
        <div className="account-details">
          <img className="avatar" src="/images/avatar.svg" alt="" />
          <div>
            <strong>{session?.name}</strong>
            <p>{session?.email}</p>
          </div>
        </div>
        <div className="account-outlet">
          <MapPin size={18} />
          <div>
            <strong>{OUTLET.name}</strong>
            <p>Outlet #{OUTLET.id}</p>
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
