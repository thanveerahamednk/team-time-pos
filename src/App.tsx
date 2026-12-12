import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2 } from 'lucide-react';
import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { Shell } from './components/Shell';
import { Login } from './pages/Login';
import { useStore } from './store';
import { PwaUpdateNotice } from './components/PwaUpdateNotice';
const POS = lazy(() => import('./pages/POS').then((m) => ({ default: m.POS })));
const Inventory = lazy(() => import('./pages/Inventory').then((m) => ({ default: m.Inventory })));
const Orders = lazy(() => import('./pages/Orders').then((m) => ({ default: m.Orders })));
const Kitchen = lazy(() => import('./pages/Orders').then((m) => ({ default: m.Kitchen })));
const Dashboard = lazy(() => import('./pages/Dashboard').then((m) => ({ default: m.Dashboard })));
const Reports = lazy(() => import('./pages/Reports').then((m) => ({ default: m.Reports })));
const Employees = lazy(() => import('./pages/Employees').then((m) => ({ default: m.Employees })));
export function App() {
  const session = useStore((s) => s.session);
  const toast = useStore((s) => s.toast);
  return (
    <>
      <PwaUpdateNotice />
      <Suspense fallback={<div className="loading-workspace">Getting your workspace ready…</div>}>
        <Routes>
          <Route path="/login" element={session ? <Navigate to="/pos" replace /> : <Login />} />
          <Route element={session ? <Shell /> : <Navigate to="/login" replace />}>
            <Route index element={<Navigate to="/pos" replace />} />
            <Route path="/pos" element={<POS />} />
            <Route path="/overview" element={<Dashboard />} />
            <Route path="/reports" element={<Reports />} />
            <Route path="/inventory" element={<Inventory />} />
            <Route path="/employees" element={<Employees />} />
            <Route path="/orders" element={<Orders />} />
            <Route path="/cashier" element={<Navigate to="/orders" replace />} />
            <Route path="/kitchen" element={<Kitchen />} />
            <Route path="/manager" element={<Navigate to="/overview" replace />} />
          </Route>
          <Route path="*" element={<Navigate to={session ? '/pos' : '/login'} replace />} />
        </Routes>
      </Suspense>
      <AnimatePresence>
        {toast && (
          <motion.div
            className="toast"
            role="status"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
          >
            <CheckCircle2 size={19} />
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
