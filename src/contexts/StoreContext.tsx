import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { DEFAULT_DELIVERY_SETTINGS } from '../lib/bangladesh.ts';
import {
  fetchCategories,
  fetchDeliverySettings,
  fetchDeliveryZones,
  fetchProducts,
} from '../services/storeService.ts';
import type { Category, DeliverySettings, DeliveryZone, Product } from '../types/ecommerce.ts';

interface StoreContextValue {
  categories: Category[];
  products: Product[];
  deliverySettings: DeliverySettings;
  deliveryZones: DeliveryZone[];
  loading: boolean;
  error: string;
  refreshStore: () => Promise<void>;
}

const StoreContext = createContext<StoreContextValue | undefined>(undefined);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [deliverySettings, setDeliverySettings] =
    useState<DeliverySettings>(DEFAULT_DELIVERY_SETTINGS);
  const [deliveryZones, setDeliveryZones] = useState<DeliveryZone[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const refreshStore = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [cats, prods, settings, zones] = await Promise.all([
        fetchCategories(),
        fetchProducts(),
        fetchDeliverySettings(),
        fetchDeliveryZones(),
      ]);
      setCategories(cats);
      setProducts(prods);
      setDeliverySettings(settings);
      setDeliveryZones(zones);
    } catch (err) {
      console.error('Failed to load store data:', err);
      setError('Unable to load the catalog right now. Please refresh.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshStore();
  }, [refreshStore]);

  return (
    <StoreContext.Provider
      value={{
        categories,
        products,
        deliverySettings,
        deliveryZones,
        loading,
        error,
        refreshStore,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error('useStore must be used inside StoreProvider');
  }
  return ctx;
}
