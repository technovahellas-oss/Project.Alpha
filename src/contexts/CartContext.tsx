import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  fetchUserCart,
  removeUserCartItem,
  upsertUserCartItem,
} from '../services/storeService.ts';
import type { CartEntry, Product } from '../types/ecommerce.ts';
import { useAuth } from './AuthContext.tsx';
import { useStore } from './StoreContext.tsx';

const GUEST_CART_KEY = 'project_alpha_guest_cart';

function loadGuestCart(): CartEntry[] {
  try {
    const raw = window.localStorage.getItem(GUEST_CART_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item) =>
          item &&
          typeof item.productId === 'string' &&
          typeof item.quantity === 'number' &&
          item.quantity >= 1,
      )
      .map((item) => ({
        productId: item.productId,
        quantity: Math.min(99, Math.floor(item.quantity)),
      }));
  } catch {
    return [];
  }
}

function saveGuestCart(items: CartEntry[]) {
  try {
    window.localStorage.setItem(GUEST_CART_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota issues gracefully.
  }
}

export interface HydratedCartItem {
  productId: string;
  quantity: number;
  product: Product;
  lineTotal: number;
}

interface CartContextValue {
  entries: CartEntry[];
  items: HydratedCartItem[];
  itemCount: number;
  subtotal: number;
  drawerOpen: boolean;
  setDrawerOpen: (open: boolean) => void;
  addToCart: (productId: string, quantity?: number) => Promise<void>;
  updateQuantity: (productId: string, quantity: number) => Promise<void>;
  removeItem: (productId: string) => Promise<void>;
  clearLocalState: () => void;
  syncError: string;
}

const CartContext = createContext<CartContextValue | undefined>(undefined);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const { user, authReady } = useAuth();
  const { products } = useStore();
  const [entries, setEntries] = useState<CartEntry[]>(() => loadGuestCart());
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [syncError, setSyncError] = useState('');

  useEffect(() => {
    if (!authReady) return;

    if (!user) {
      setEntries(loadGuestCart());
      return;
    }

    let active = true;
    const syncGuestCart = async () => {
      try {
        const remote = await fetchUserCart(user.uid);
        const guest = loadGuestCart();
        if (guest.length > 0) {
          const mergedMap = new Map<string, number>();
          for (const r of remote) mergedMap.set(r.productId, r.quantity);
          for (const g of guest) {
            const existsInCatalog = products.some((p) => p.id === g.productId);
            if (!existsInCatalog) continue;
            mergedMap.set(g.productId, Math.min(99, (mergedMap.get(g.productId) ?? 0) + g.quantity));
          }
          for (const [productId, qty] of mergedMap.entries()) {
            await upsertUserCartItem(user.uid, productId, qty);
          }
          saveGuestCart([]);
          const refreshed = await fetchUserCart(user.uid);
          if (active) setEntries(refreshed);
        } else if (active) {
          setEntries(remote);
        }
        setSyncError('');
      } catch (err) {
        console.error('Cart sync error:', err);
        if (active) setSyncError('Could not sync your cart right now.');
      }
    };

    void syncGuestCart();
    return () => {
      active = false;
    };
  }, [authReady, user, products]);

  const addToCart = useCallback(
    async (productId: string, quantity = 1) => {
      setSyncError('');
      const product = products.find((p) => p.id === productId);
      if (!product || !product.isActive || product.stock <= 0) {
        throw new Error('This product is currently out of stock.');
      }
      const existing = entries.find((e) => e.productId === productId);
      const nextQty = Math.min(
        Math.min(product.stock, 99),
        (existing?.quantity ?? 0) + Math.max(1, Math.floor(quantity)),
      );

      const nextEntries = existing
        ? entries.map((e) => (e.productId === productId ? { ...e, quantity: nextQty } : e))
        : [...entries, { productId, quantity: nextQty }];

      setEntries(nextEntries);
      setDrawerOpen(true);

      if (user) {
        try {
          await upsertUserCartItem(user.uid, productId, nextQty);
        } catch (err) {
          console.error(err);
          setSyncError('Failed to save item to your account cart.');
        }
      } else {
        saveGuestCart(nextEntries);
      }
    },
    [entries, products, user],
  );

  const updateQuantity = useCallback(
    async (productId: string, quantity: number) => {
      setSyncError('');
      const product = products.find((p) => p.id === productId);
      const maxAllowed = product ? Math.min(product.stock, 99) : 99;
      if (quantity < 1) {
        const nextEntries = entries.filter((e) => e.productId !== productId);
        setEntries(nextEntries);
        if (user) {
          await removeUserCartItem(user.uid, productId);
        } else {
          saveGuestCart(nextEntries);
        }
        return;
      }

      const nextQty = Math.min(maxAllowed, Math.floor(quantity));
      const nextEntries = entries.map((e) =>
        e.productId === productId ? { ...e, quantity: nextQty } : e,
      );
      setEntries(nextEntries);

      if (user) {
        try {
          await upsertUserCartItem(user.uid, productId, nextQty);
        } catch (err) {
          console.error(err);
          setSyncError('Could not update cart quantity.');
        }
      } else {
        saveGuestCart(nextEntries);
      }
    },
    [entries, products, user],
  );

  const removeItem = useCallback(
    async (productId: string) => {
      setSyncError('');
      const nextEntries = entries.filter((e) => e.productId !== productId);
      setEntries(nextEntries);
      if (user) {
        try {
          await removeUserCartItem(user.uid, productId);
        } catch (err) {
          console.error(err);
          setSyncError('Could not remove item from your cart.');
        }
      } else {
        saveGuestCart(nextEntries);
      }
    },
    [entries, user],
  );

  const clearLocalState = useCallback(() => {
    setEntries([]);
    saveGuestCart([]);
  }, []);

  const items = useMemo<HydratedCartItem[]>(() => {
    return entries
      .map((entry) => {
        const product = products.find((p) => p.id === entry.productId);
        if (!product) return null;
        return {
          productId: entry.productId,
          quantity: entry.quantity,
          product,
          lineTotal: product.price * entry.quantity,
        };
      })
      .filter((x): x is HydratedCartItem => x !== null);
  }, [entries, products]);

  const itemCount = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items],
  );

  const subtotal = useMemo(
    () => items.reduce((sum, item) => sum + item.lineTotal, 0),
    [items],
  );

  return (
    <CartContext.Provider
      value={{
        entries,
        items,
        itemCount,
        subtotal,
        drawerOpen,
        setDrawerOpen,
        addToCart,
        updateQuantity,
        removeItem,
        clearLocalState,
        syncError,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart must be used inside CartProvider');
  }
  return ctx;
}
