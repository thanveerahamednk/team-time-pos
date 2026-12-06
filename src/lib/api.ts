import axios from 'axios';
import { io } from 'socket.io-client';
import { Capacitor } from '@capacitor/core';
import { Preferences } from '@capacitor/preferences';
import { useStore } from '../store';
export const isDemo = !import.meta.env.VITE_API_URL;
export const api = axios.create({ baseURL: import.meta.env.VITE_API_URL, timeout: 15000 });
api.interceptors.request.use((config) => {
  const token = useStore.getState().session?.token;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});
export async function signIn(email: string, password: string, remember: boolean) {
  if (isDemo) {
    if (email !== 'admin@teatimegroup.com' || password !== 'TeaTime@123')
      throw new Error('Use admin@teatimegroup.com and password TeaTime@123.');
    return { email, name: 'Outlet Manager' };
  }
  const { data } = await api.post('/auth/login', { email, password, remember });
  return data as { email: string; name: string; token: string };
}
export async function restoreSession() {
  const { value } = await Preferences.get({ key: 'teatime-remembered-session' });
  if (value) {
    try {
      const saved = JSON.parse(value);
      if (saved.expiresAt > Date.now()) useStore.getState().login(saved.session);
      else await Preferences.remove({ key: 'teatime-remembered-session' });
    } catch {
      await Preferences.remove({ key: 'teatime-remembered-session' });
    }
  }
}
export function connectRealtime(onChange: () => void) {
  if (!import.meta.env.VITE_SOCKET_URL) return () => {};
  const socket = io(import.meta.env.VITE_SOCKET_URL, {
    auth: { token: useStore.getState().session?.token },
  });
  socket.on('orders:updated', onChange);
  socket.on('inventory:updated', onChange);
  return () => {
    socket.disconnect();
  };
}
export async function enablePush() {
  if (!Capacitor.isNativePlatform()) return false;
  const { PushNotifications } = await import('@capacitor/push-notifications');
  const permission = await PushNotifications.requestPermissions();
  if (permission.receive !== 'granted') return false;
  await PushNotifications.addListener('registration', async (token) => {
    if (!isDemo)
      await api.post('/devices', { token: token.value, platform: Capacitor.getPlatform() });
  });
  await PushNotifications.register();
  return true;
}
