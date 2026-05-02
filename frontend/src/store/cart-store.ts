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
  receiverTableId?: number;
  receiverTableNumber?: string | number;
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

// Scoped localStorage helpers — key includes tableId when available
function getCartKey(tableId: number | null): string {
  return tableId ? `qrmenu_cart_${tableId}` : 'qrmenu_cart';
}

function getLangKey(tableId: number | null): string {
  return tableId ? `qrmenu_lang_${tableId}` : 'qrmenu_lang';
}

function saveCart(items: CartItem[], tableId: number | null) {
  try {
    localStorage.setItem(getCartKey(tableId), JSON.stringify(items));
  } catch {}
}

function loadCart(tableId: number | null): CartItem[] {
  try {
    const stored = localStorage.getItem(getCartKey(tableId));
    if (stored) return JSON.parse(stored);
  } catch {}
  return [];
}

function loadLanguage(tableId: number | null): string {
  try {
    return localStorage.getItem(getLangKey(tableId)) || 'en';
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
    const { tableId } = get();
    set({
      items: loadCart(tableId),
      language: loadLanguage(tableId),
      _hydrated: true,
    });
  },

  addItem: (item) => {
    set((state) => {
      const existing = state.items.find(
        (i) => i.productId === item.productId &&
          !i.isGift && !item.isGift &&
          i.notes === item.notes
      );

      let newItems;
      if (existing && !item.isGift) {
        newItems = state.items.map((i) =>
          i.productId === item.productId && !i.isGift && i.notes === item.notes
            ? { ...i, quantity: i.quantity + 1 }
            : i
        );
      } else {
        newItems = [...state.items, { ...item, quantity: 1 }];
      }
      saveCart(newItems, state.tableId);
      return { items: newItems };
    });
  },

  removeItem: (productId) => {
    set((state) => {
      const newItems = state.items.filter((i) => i.productId !== productId);
      saveCart(newItems, state.tableId);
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
      saveCart(newItems, state.tableId);
      return { items: newItems };
    });
  },

  updateItemNotes: (productId, notes) => {
    set((state) => {
      const newItems = state.items.map((i) =>
        i.productId === productId ? { ...i, notes } : i
      );
      saveCart(newItems, state.tableId);
      return { items: newItems };
    });
  },

  clearCart: () => {
    const { tableId } = get();
    saveCart([], tableId);
    set({ items: [] });
  },

  setTableId: (id) => {
    // When tableId is set, re-load scoped cart and language
    const items = loadCart(id);
    const language = loadLanguage(id);
    set({ tableId: id, items, language, _hydrated: true });
  },

  setTableSession: (tableNumber: string) => {
    const sessionId = getOrCreateSessionId(tableNumber);
    set({ tableNumber, sessionId });
  },

  setLanguage: (lang) => {
    const { tableId } = get();
    try { localStorage.setItem(getLangKey(tableId), lang); } catch {}
    set({ language: lang });
  },

  getTotal: () => {
    return get().items.reduce((total, item) => total + item.price * item.quantity, 0);
  },

  getItemCount: () => {
    return get().items.reduce((count, item) => count + item.quantity, 0);
  },
}));
