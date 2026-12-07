import { useEffect, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { registerSW } from 'virtual:pwa-register';
import { Button } from './ui/button';
import { useStore } from '../store';

export function PwaUpdateNotice() {
  const [available, setAvailable] = useState(false);
  const [updating, setUpdating] = useState(false);
  const applyUpdate = useRef<ReturnType<typeof registerSW> | undefined>(undefined);
  const reloadRequested = useRef(false);
  const notify = useStore((state) => state.notify);
  useEffect(() => {
    if (!import.meta.env.PROD || Capacitor.isNativePlatform() || !('serviceWorker' in navigator))
      return;
    const onControllerChange = () => {
      if (reloadRequested.current) window.location.reload();
    };
    navigator.serviceWorker.addEventListener('controllerchange', onControllerChange);
    applyUpdate.current = registerSW({
      immediate: true,
      onNeedRefresh: () => setAvailable(true),
      // Another open window may activate an update; this window still chooses when to reload.
      onNeedReload: () => setAvailable(true),
      onRegisterError: (error) => console.warn('Offline app registration failed.', error),
    });
    return () =>
      navigator.serviceWorker.removeEventListener('controllerchange', onControllerChange);
  }, []);
  async function reload() {
    setUpdating(true);
    try {
      const registration = await navigator.serviceWorker.getRegistration();
      if (!registration?.waiting) {
        window.location.reload();
        return;
      }
      reloadRequested.current = true;
      await applyUpdate.current?.(true);
    } catch {
      reloadRequested.current = false;
      setUpdating(false);
      notify('Could not update the app. Please try again.');
    }
  }
  if (!available) return null;
  return (
    <aside className="pwa-update-notice" role="status" aria-label="App update">
      <div>
        <strong>Update available</strong>
        <p>Reload when you’re ready to use the new version.</p>
      </div>
      <div className="pwa-update-actions">
        <Button variant="outline" size="sm" disabled={updating} onClick={() => setAvailable(false)}>
          Later
        </Button>
        <Button size="sm" disabled={updating} onClick={() => void reload()}>
          {updating ? 'Reloading…' : 'Reload'}
        </Button>
      </div>
    </aside>
  );
}
