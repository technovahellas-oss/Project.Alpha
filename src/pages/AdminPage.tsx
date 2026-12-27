import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AdminCategoriesTab } from '../components/admin/AdminCategoriesTab.tsx';
import { AdminDeliveryTab } from '../components/admin/AdminDeliveryTab.tsx';
import { AdminOrdersTab } from '../components/admin/AdminOrdersTab.tsx';
import { AdminProductsTab } from '../components/admin/AdminProductsTab.tsx';
import { useAuth } from '../contexts/AuthContext.tsx';
import { useStore } from '../contexts/StoreContext.tsx';
import { formatBDT } from '../lib/validation.ts';
import {
  fetchAllCustomersAdmin,
  fetchAllOrdersAdmin,
  seedStarterCatalogAdmin,
} from '../services/storeService.ts';
import type { Order, UserProfile } from '../types/ecommerce.ts';

type AdminTab = 'overview' | 'products' | 'categories' | 'orders' | 'delivery' | 'customers';

export function AdminPage() {
  const { user, authReady, isAdmin } = useAuth();
  const { products, categories, deliverySettings, deliveryZones, refreshStore } = useStore();
  const navigate = useNavigate();

  const [tab, setTab] = useState<AdminTab>('overview');
  const [orders, setOrders] = useState<Order[]>([]);
  const [customers, setCustomers] = useState<UserProfile[]>([]);
  const [loadingAdmin, setLoadingAdmin] = useState(true);
  const [seeding, setSeeding] = useState(false);
  const [seedMessage, setSeedMessage] = useState('');
  const [adminError, setAdminError] = useState('');

  useEffect(() => {
    if (authReady && !user) {
      navigate('/login?next=/admin', { replace: true });
    }
  }, [authReady, user, navigate]);

  const refreshAdminData = useCallback(async () => {
    if (!user || !isAdmin) return;
    setLoadingAdmin(true);
    setAdminError('');
    try {
      const [ordList, custList] = await Promise.all([
        fetchAllOrdersAdmin(),
        fetchAllCustomersAdmin(),
      ]);
      setOrders(ordList);
      setCustomers(custList);
    } catch (err) {
      console.error(err);
      setAdminError('Failed to load admin records.');
    } finally {
      setLoadingAdmin(false);
    }
  }, [user, isAdmin]);

  useEffect(() => {
    if (authReady && isAdmin) {
      void refreshAdminData();
    } else if (authReady) {
      setLoadingAdmin(false);
    }
  }, [authReady, isAdmin, refreshAdminData]);

  const refreshAll = async () => {
    await Promise.all([refreshStore(), refreshAdminData()]);
  };

  const handleSeedCatalog = async () => {
    setSeeding(true);
    setSeedMessage('');
    setAdminError('');
    try {
      const result = await seedStarterCatalogAdmin();
      await refreshAll();
      setSeedMessage(
        `Seeded ${result.categories} categories, ${result.products} products, and ${result.zones} Bangladesh delivery zones.`,
      );
    } catch (err) {
      setAdminError(err instanceof Error ? err.message : 'Failed to seed catalog.');
    } finally {
      setSeeding(false);
    }
  };

  const metrics = useMemo(() => {
    const activeOrders = orders.filter((o) => o.status !== 'CANCELLED');
    const revenue = activeOrders.reduce((sum, o) => sum + o.grandTotal, 0);
    const pendingCount = orders.filter((o) => o.status === 'PENDING').length;
    const lowStockCount = products.filter((p) => p.isActive && p.stock <= 5).length;
    return {
      totalOrders: orders.length,
      revenue,
      pendingCount,
      lowStockCount,
      customerCount: customers.length,
    };
  }, [orders, products, customers]);

  if (!authReady) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-20 text-center text-sm text-[#575752]">
        Verifying permissions...
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center">
        <div className="border border-[#E4E4E0] bg-white p-8">
          <h1 className="font-display text-3xl text-[#171717] mb-3">Admin access required</h1>
          <p className="text-sm text-[#575752] mb-6 leading-relaxed">
            This area is restricted to verified ADMIN accounts. Customers cannot view store
            management tools or other users' orders.
          </p>
          <Link to="/" className="inline-block px-6 py-2.5 bg-[#171717] text-white text-sm">
            Return to storefront
          </Link>
        </div>
      </div>
    );
  }

  const tabs: Array<{ id: AdminTab; label: string }> = [
    { id: 'overview', label: 'Overview' },
    { id: 'products', label: 'Products' },
    { id: 'categories', label: 'Categories' },
    { id: 'orders', label: 'Orders' },
    { id: 'delivery', label: 'Delivery' },
    { id: 'customers', label: 'Customers' },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="pb-6 border-b border-[#E4E4E0] mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl font-medium text-[#171717]">Admin dashboard</h1>
          <p className="text-xs text-[#575752] mt-1">
            Signed in as {user?.email} · Protected by backend role rules
          </p>
        </div>
        <button
          type="button"
          onClick={() => void refreshAll()}
          className="px-4 py-2 border border-[#E4E4E0] bg-white text-xs font-medium hover:border-[#171717]"
        >
          Refresh data
        </button>
      </div>

      {/* Tab Bar */}
      <div className="flex items-center gap-1 overflow-x-auto border-b border-[#E4E4E0] mb-10">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-4 py-3 text-xs font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors ${
              tab === t.id
                ? 'border-[#171717] text-[#171717]'
                : 'border-transparent text-[#575752] hover:text-[#171717]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {adminError && (
        <div className="mb-6 border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800">
          {adminError}
        </div>
      )}
      {seedMessage && (
        <div className="mb-6 border border-[#1E3A34]/30 bg-[#F3F6F5] px-4 py-3 text-xs text-[#1E3A34]">
          {seedMessage}
        </div>
      )}

      {loadingAdmin ? (
        <div className="h-40 bg-[#E4E4E0] animate-pulse" />
      ) : tab === 'overview' ? (
        <div className="space-y-10">
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <div className="border border-[#E4E4E0] bg-white p-6">
              <p className="text-xs text-[#575752] mb-2">Active order revenue</p>
              <p className="font-mono-num text-2xl font-medium text-[#171717]">
                {formatBDT(metrics.revenue)}
              </p>
            </div>
            <div className="border border-[#E4E4E0] bg-white p-6">
              <p className="text-xs text-[#575752] mb-2">Total orders</p>
              <p className="font-mono-num text-2xl font-medium text-[#171717]">
                {metrics.totalOrders}
              </p>
              <p className="text-xs text-[#575752] mt-1 tabular-nums">
                {metrics.pendingCount} pending confirmation
              </p>
            </div>
            <div className="border border-[#E4E4E0] bg-white p-6">
              <p className="text-xs text-[#575752] mb-2">Low stock items (≤ 5)</p>
              <p className="font-mono-num text-2xl font-medium text-[#171717]">
                {metrics.lowStockCount}
              </p>
            </div>
            <div className="border border-[#E4E4E0] bg-white p-6">
              <p className="text-xs text-[#575752] mb-2">Registered accounts</p>
              <p className="font-mono-num text-2xl font-medium text-[#171717]">
                {metrics.customerCount}
              </p>
            </div>
          </div>

          <div className="border border-[#E4E4E0] bg-white p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl text-[#171717] mb-1">
                Starter catalog & Bangladesh zones
              </h2>
              <p className="text-xs text-[#575752] max-w-xl leading-relaxed">
                Seeds the 6 approved categories (Electronics, Fashion, Home & Living, Beauty &
                Personal Care, Accessories, Sports & Lifestyle), 10 BDT products, delivery settings
                (৳60 / ৳120 / ৳3,000), and Bangladesh division/district/area zone records.
              </p>
            </div>
            <button
              type="button"
              disabled={seeding}
              onClick={() => void handleSeedCatalog()}
              className="px-5 py-2.5 bg-[#171717] text-white text-xs font-medium whitespace-nowrap shrink-0 hover:bg-[#2a2a28] disabled:opacity-50"
            >
              {seeding ? 'Seeding...' : 'Seed starter catalog'}
            </button>
          </div>
        </div>
      ) : tab === 'products' ? (
        <AdminProductsTab products={products} categories={categories} onRefresh={refreshAll} />
      ) : tab === 'categories' ? (
        <AdminCategoriesTab categories={categories} onRefresh={refreshAll} />
      ) : tab === 'orders' ? (
        <AdminOrdersTab orders={orders} adminUid={user!.uid} onRefresh={refreshAll} />
      ) : tab === 'delivery' ? (
        <AdminDeliveryTab
          settings={deliverySettings}
          zones={deliveryZones}
          onRefresh={refreshAll}
        />
      ) : (
        <div className="border border-[#E4E4E0] bg-white overflow-x-auto">
          <table className="w-full text-left text-sm min-w-[600px]">
            <thead className="border-b border-[#E4E4E0] bg-[#FAFAFA] text-xs text-[#575752]">
              <tr>
                <th className="py-3 px-4 font-medium">Name</th>
                <th className="py-3 px-4 font-medium">Email</th>
                <th className="py-3 px-4 font-medium">Mobile</th>
                <th className="py-3 px-4 font-medium">Role</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E4E0]">
              {customers.map((c) => (
                <tr key={c.uid}>
                  <td className="py-3 px-4 font-medium text-[#171717]">{c.displayName}</td>
                  <td className="py-3 px-4 text-xs text-[#575752]">{c.email}</td>
                  <td className="py-3 px-4 font-mono-num text-xs text-[#575752]">
                    {c.phone || '—'}
                  </td>
                  <td className="py-3 px-4 text-xs">{c.role}</td>
                </tr>
              ))}
              {customers.length === 0 && (
                <tr>
                  <td colSpan={4} className="py-10 text-center text-sm text-[#575752]">
                    No registered accounts yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
