import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { formatOrderStatus } from '../components/OrderTimeline.tsx';
import { useAuth } from '../contexts/AuthContext.tsx';
import { formatBDT } from '../lib/validation.ts';
import { fetchUserOrders } from '../services/storeService.ts';
import type { Order } from '../types/ecommerce.ts';

function formatTimestamp(ts: unknown): string {
  const secs = (ts as { seconds?: number } | undefined)?.seconds;
  if (!secs) return 'Just now';
  return new Date(secs * 1000).toLocaleDateString('en-BD', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function OrdersPage() {
  const { user, authReady } = useAuth();
  const navigate = useNavigate();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (authReady && !user) {
      navigate('/login?next=/orders', { replace: true });
    }
  }, [authReady, user, navigate]);

  useEffect(() => {
    if (!user) return;
    let active = true;
    const load = async () => {
      setLoading(true);
      setError('');
      try {
        const list = await fetchUserOrders(user.uid);
        if (active) setOrders(list);
      } catch {
        if (active) setError('Could not load your orders right now.');
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [user]);

  if (!authReady || !user) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center text-sm text-[#575752]">
        Loading orders...
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
      <div className="pb-6 border-b border-[#E4E4E0] mb-10 flex items-baseline justify-between">
        <h1 className="font-display text-4xl font-medium text-[#171717]">Order history</h1>
        <span className="text-sm text-[#575752] tabular-nums">{orders.length} orders</span>
      </div>

      {error && (
        <div className="mb-6 p-4 border border-red-200 bg-red-50 text-sm text-red-800">{error}</div>
      )}

      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-24 bg-[#E4E4E0] animate-pulse" />
          ))}
        </div>
      ) : orders.length === 0 ? (
        <div className="border border-[#E4E4E0] bg-white px-6 py-16 text-center">
          <p className="font-display text-2xl text-[#171717] mb-2">No orders yet</p>
          <p className="text-sm text-[#575752] mb-6">
            Orders you place with Cash on Delivery will appear here with tracking timelines.
          </p>
          <Link to="/shop" className="inline-block px-6 py-2.5 bg-[#171717] text-white text-sm">
            Start shopping
          </Link>
        </div>
      ) : (
        <div className="divide-y divide-[#E4E4E0] border-y border-[#E4E4E0] bg-white">
          {orders.map((order) => (
            <Link
              key={order.id}
              to={`/orders/${order.id}`}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 hover:bg-[#FAFAFA] transition-colors"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#575752] mb-1">
                  <span className="font-mono-num font-medium text-[#171717]">
                    {order.orderNumber}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{formatTimestamp(order.createdAt)}</span>
                  <span aria-hidden="true">·</span>
                  <span>{order.itemsCount} item(s)</span>
                </div>
                <p className="text-sm text-[#171717]">
                  {order.shippingAddress.area}, {order.shippingAddress.district} · Cash on Delivery
                </p>
              </div>
              <div className="flex sm:flex-col items-baseline sm:items-end justify-between gap-1 shrink-0">
                <span className="font-mono-num text-base font-medium text-[#171717]">
                  {formatBDT(order.grandTotal)}
                </span>
                <span
                  className={`text-xs font-medium ${
                    order.status === 'CANCELLED' ? 'text-red-700' : 'text-[#575752]'
                  }`}
                >
                  {formatOrderStatus(order.status)}
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
