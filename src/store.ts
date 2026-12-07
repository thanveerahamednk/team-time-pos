import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { Preferences } from '@capacitor/preferences';
import type { CartItem } from './types';
type Session = { email: string; name: string; token?: string };
type State = {
  session: Session | null;
  cart: CartItem[];
  login: (session: Session) => void;
  logout: () => void;
  addItem: (item: Omit<CartItem, 'quantity'>) => void;
  changeQuantity: (id: string, delta: number) => void;
  clearCart: () => void;
  toast: string;
  notify: (message: string) => void;
};
let toastTimer: ReturnType<typeof setTimeout>;
export const useStore = create<State>()(
  persist(
    (set) => ({
      session: null,
      cart: [],
      toast: '',
      login: (session) => set({ session }),
      logout: () => set({ session: null, cart: [] }),
      addItem: (item) =>
        set((state) => ({
          cart: state.cart.some((i) => i.menuId === item.menuId)
            ? state.cart.map((i) =>
                i.menuId === item.menuId ? { ...i, quantity: i.quantity + 1 } : i,
              )
            : [...state.cart, { ...item, quantity: 1 }],
        })),
      changeQuantity: (id, delta) =>
        set((state) => ({
          cart: state.cart
            .map((i) => (i.menuId === id ? { ...i, quantity: i.quantity + delta } : i))
            .filter((i) => i.quantity > 0),
        })),
      clearCart: () => set({ cart: [] }),
      notify: (toast) => {
        clearTimeout(toastTimer);
        set({ toast });
        toastTimer = setTimeout(() => set({ toast: '' }), 4500);
      },
    }),
    {
      name: 'teatime-session',
      skipHydration: true,
      storage: createJSONStorage(() => ({
        getItem: async (name) => (await Preferences.get({ key: name })).value,
        setItem: async (name, value) => {
          await Preferences.set({ key: name, value });
        },
        removeItem: async (name) => {
          await Preferences.remove({ key: name });
        },
      })),
      partialize: (state) => ({ cart: state.cart }),
    },
  ),
);
