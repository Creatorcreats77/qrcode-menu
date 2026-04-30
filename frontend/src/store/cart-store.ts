import { create } from 'zustand';

export interface CartItem {
  productId: number;
  name: Record<string, string>;
  price: number;
  quantity: number;
  image?: string;
  notes?: string;
  isGift?: boolean;
  giftFrom?: string;
}

function generateSessionId(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
  let result = '';
  for (let i = 0; i < 8; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

function getOrCreateSessionId(tableNumber: string): string {
  const storageKey = `session_${tableNumber}`;
  const existing = sessionStorage.getItem(storageKey);
  if (existing) return existing;
  const sessionId = generateSessionId();
  sessionStorage.setItem(storageKey, sessionId);
  return sessionId;
}

// Persist cart to localStorage
function saveCart(items: CartItem[]) {
  try {
    localStorage.setItem('qrmenu_cart', JSON.stringify(items));
  } catch {}
}

function loadCart(): CartItem[] {
  try {
    const stored = localStorage.getItem('qrmenu_cart');
    if (stored) return JSON.parse(stored);
  } catch {}
  return [];
}

function loadLanguage(): string {
  try {
    return localStorage.getItem('qrmenu_lang') || 'en';
  } catch {
    return 'en';
  }
}

interface CartState {
  items: CartItem[];
  tableId: number | null;
  tableNumber: string | null;
  sessionId: string | null;
  language: string;
  _hydrated: boolean;
  hydrate: () => void;
  addItem: (item: Omit<CartItem, 'quantity'>) => void;
  removeItem: (productId: number) => void;
  updateQuantity: (productId: number, quantity: number) => void;
  updateItemNotes: (productId: number, notes: string) => void;
  clearCart: () => void;
  setTableId: (id: number) => void;
  setTableSession: (tableNumber: string) => void;
  setLanguage: (lang: string) => void;
  getTotal: () => number;
  getItemCount: () => number;
}

export const useCartStore = create<CartState>((set, get) => ({
  items: [],
  tableId: null,
  tableNumber: null,
  sessionId: null,
  language: 'en',
  _hydrated: false,

  hydrate: () => {
    if (get()._hydrated) return;
    set({
      items: loadCart(),
      language: loadLanguage(),
      _hydrated: true,
    });
  },

  addItem: (item) => {
    set((state) => {
      const existing = state.items.find(
        (i) => i.productId === item.productId && !i.isGift && !(item.isGift)
      );
      let newItems;
      if (existing) {
        newItems = state.items.map((i) =>
          i.productId === item.productId && !i.isGift
            ? { ...i, quantity: i.quantity + 1 }
            : i
        );
      } else {
        newItems = [...state.items, { ...item, quantity: 1 }];
      }
      saveCart(newItems);
      return { items: newItems };
    });
  },

  removeItem: (productId) => {
    set((state) => {
      const newItems = state.items.filter((i) => i.productId !== productId);
      saveCart(newItems);
      return { items: newItems };
    });
  },

  updateQuantity: (productId, quantity) => {
    set((state) => {
      let newItems;
      if (quantity <= 0) {
        newItems = state.items.filter((i) => i.productId !== productId);
      } else {
        newItems = state.items.map((i) =>
          i.productId === productId ? { ...i, quantity } : i
        );
      }
      saveCart(newItems);
      return { items: newItems };
    });
  },

  updateItemNotes: (productId, notes) => {
    set((state) => {
      const newItems = state.items.map((i) =>
        i.productId === productId ? { ...i, notes } : i
      );
      saveCart(newItems);
      return { items: newItems };
    });
  },

  clearCart: () => {
    saveCart([]);
    set({ items: [] });
  },

  setTableId: (id) => set({ tableId: id }),

  setTableSession: (tableNumber: string) => {
    const sessionId = getOrCreateSessionId(tableNumber);
    set({ tableNumber, sessionId });
  },

  setLanguage: (lang) => {
    try { localStorage.setItem('qrmenu_lang', lang); } catch {}
    set({ language: lang });
  },

  getTotal: () => {
    return get().items.reduce((total, item) => total + item.price * item.quantity, 0);
  },

  getItemCount: () => {
    return get().items.reduce((count, item) => count + item.quantity, 0);
  },
}));
