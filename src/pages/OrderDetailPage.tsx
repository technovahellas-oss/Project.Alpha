import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { formatOrderStatus, OrderTimeline } from '../components/OrderTimeline.tsx';
import { ProductImage } from '../components/ProductImage.tsx';
import { useAuth } from '../contexts/AuthContext.tsx';
import { useStore } from '../contexts/StoreContext.tsx';
import { canCustomerCancelOrder, formatBDT } from '../lib/validation.ts';
import {
  cancelOrderWithStockRestore,
  fetchOrderByIdWithItems,
} from '../services/storeService.ts';
import type { Order } from '../types/ecommerce.ts';

function formatDateTime(ts: unknown): string {
  const secs = (ts as { seconds?: number } | undefined)?.seconds;
  if (!secs) return '—';
  return new Date(secs * 1000).toLocaleString('en-BD', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function OrderDetailPage() {
  const { orderId } = useParams<{ orderId: string }>();
  const [searchParams] = useSearchParams();
  const justPlaced = searchParams.get('placed') === '1';
  const { user, authReady } = useAuth();
  const { refreshStore } = useStore();
  const navigate = useNavigate();

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cancelOpen, setCancelOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    if (authReady && !user) {
      navigate(`/login?next=/orders/${orderId ?? ''}`, { replace: true });
    }
  }, [authReady, user, orderId, navigate]);

  const loadOrder = async () => {
    if (!orderId) return;
    setLoading(true);
    setError('');
    try {
      const data = await fetchOrderByIdWithItems(orderId);
      setOrder(data);
    } catch {
      setError('You do not have permission to view this order, or it does not exist.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!user || !orderId) return;
    void loadOrder();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, orderId]);

  const handleCancel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !order) return;
    setCancelling(true);
    setError('');
    try {
      await cancelOrderWithStockRestore({
        orderId: order.id,
        actor: 'CUSTOMER',
        actorUid: user.uid,
        reason,
      });
      setCancelOpen(false);
      setReason('');
      await Promise.all([loadOrder(), refreshStore()]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to cancel order.');
    } finally {
      setCancelling(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16">
        <div className="h-48 bg-[#E4E4E0] animate-pulse" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center">
        <h1 className="font-display text-3xl text-[#171717] mb-3">Order unavailable</h1>
        <p className="text-sm text-[#575752] mb-6">{error || 'Order not found.'}</p>
        <Link to="/orders" className="inline-block px-6 py-2.5 bg-[#171717] text-white text-sm">
          Back to orders
        </Link>
      </div>
    );
  }

  const canCancel = user?.uid === order.userId && canCustomerCancelOrder(order.status);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
      <Link
        to="/orders"
        className="inline-flex items-center gap-2 text-xs text-[#575752] hover:text-[#171717] mb-6"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>Back to order history</span>
      </Link>

      {justPlaced && (
        <div className="mb-6 border border-[#1E3A34] bg-[#F3F6F5] px-5 py-4 text-sm text-[#1E3A34]">
          Order <strong className="font-mono-num">{order.orderNumber}</strong> placed — Cash on
          Delivery confirmed and stock reserved.
        </div>
      )}

      {error && (
        <div className="mb-6 border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 mb-6">
        <div>
          <h1 className="font-display text-4xl font-medium text-[#171717]">
            Order <span className="font-mono-num text-3xl">{order.orderNumber}</span>
          </h1>
          <p className="text-xs text-[#575752] mt-1">
            Placed {formatDateTime(order.createdAt)} · Status: {formatOrderStatus(order.status)} ·
            Cash on Delivery
          </p>
        </div>
        <p className="font-mono-num text-2xl text-[#171717]">{formatBDT(order.grandTotal)}</p>
      </div>

      <OrderTimeline status={order.status} />

      {order.status === 'CANCELLED' && (
        <div className="mt-6 border border-red-200 bg-red-50 p-5 text-sm text-red-900 space-y-1">
          <p>
            <strong>Cancelled by:</strong> {order.cancelledBy || 'System'}
          </p>
          <p>
            <strong>Cancelled at:</strong> {formatDateTime(order.cancelledAt)}
          </p>
          {order.cancellationReason && (
            <p>
              <strong>Reason:</strong> {order.cancellationReason}
            </p>
          )}
        </div>
      )}

      <div className="grid md:grid-cols-12 gap-8 mt-8">
        <div className="md:col-span-7 border border-[#E4E4E0] bg-white p-6">
          <h2 className="font-display text-2xl text-[#171717] mb-4">Items snapshot</h2>
          <ul className="divide-y divide-[#E4E4E0]">
            {(order.items ?? []).map((item) => (
              <li key={item.id} className="py-4 flex gap-4">
                <div className="w-16 h-16 bg-[#F2F2EF] shrink-0 overflow-hidden">
                  <ProductImage src={item.productImage} alt={item.productTitle} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-[#171717]">{item.productTitle}</p>
                  <p className="font-mono-num text-xs text-[#575752] mt-0.5">
                    {formatBDT(item.unitPrice)} × {item.quantity}
                  </p>
                </div>
                <span className="font-mono-num text-sm text-[#171717] shrink-0">
                  {formatBDT(item.lineTotal)}
                </span>
              </li>
            ))}
          </ul>

          <dl className="border-t border-[#E4E4E0] pt-4 mt-2 space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-[#575752]">Subtotal</dt>
              <dd className="font-mono-num">{formatBDT(order.subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[#575752]">Delivery ({order.deliveryZone.replace('_', ' ')})</dt>
              <dd className="font-mono-num">{formatBDT(order.deliveryCharge)}</dd>
            </div>
            <div className="flex justify-between font-semibold pt-2 border-t border-[#E4E4E0]">
              <dt>Grand total</dt>
              <dd className="font-mono-num">{formatBDT(order.grandTotal)}</dd>
            </div>
          </dl>
        </div>

        <div className="md:col-span-5 space-y-6">
          <div className="border border-[#E4E4E0] bg-white p-6 text-sm space-y-1.5">
            <h2 className="font-display text-2xl text-[#171717] mb-3">Shipping address</h2>
            <p className="font-semibold text-[#171717]">{order.shippingAddress.label}</p>
            <p className="text-[#171717]">{order.shippingAddress.recipientName}</p>
            <p className="font-mono-num text-[#575752]">{order.shippingAddress.phone}</p>
            <p className="text-[#575752]">{order.shippingAddress.fullAddress}</p>
            <p className="text-xs text-[#575752]">
              {order.shippingAddress.area}, {order.shippingAddress.district},{' '}
              {order.shippingAddress.division}
            </p>
            {order.shippingAddress.deliveryNote && (
              <p className="text-xs text-[#575752] pt-2">
                Note: {order.shippingAddress.deliveryNote}
              </p>
            )}
          </div>

          {canCancel ? (
            <div className="border border-[#E4E4E0] bg-white p-6">
              <h3 className="text-sm font-semibold text-[#171717] mb-1">Cancel this order</h3>
              <p className="text-xs text-[#575752] mb-4 leading-relaxed">
                Because your order is still Pending, you may cancel it now. Ordered stock will be
                restored automatically.
              </p>
              {!cancelOpen ? (
                <button
                  type="button"
                  onClick={() => setCancelOpen(true)}
                  className="px-4 py-2 border border-red-700 text-red-700 text-xs font-medium hover:bg-red-700 hover:text-white transition-colors"
                >
                  Cancel order
                </button>
              ) : (
                <form onSubmit={handleCancel} className="space-y-3">
                  <textarea
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    rows={3}
                    required
                    minLength={3}
                    maxLength={300}
                    placeholder="Reason for cancellation (required)"
                    className="w-full px-3 py-2 border border-[#E4E4E0] text-sm"
                  />
                  <div className="flex items-center gap-2">
                    <button
                      type="submit"
                      disabled={cancelling}
                      className="px-4 py-2 bg-red-700 text-white text-xs font-medium hover:bg-red-800 disabled:opacity-50"
                    >
                      {cancelling ? 'Cancelling...' : 'Confirm cancellation'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setCancelOpen(false)}
                      className="px-4 py-2 text-xs text-[#575752] hover:text-[#171717]"
                    >
                      Keep order
                    </button>
                  </div>
                </form>
              )}
            </div>
          ) : order.status !== 'CANCELLED' && order.status !== 'DELIVERED' ? (
            <div className="border border-[#E4E4E0] bg-white p-5 text-xs text-[#575752] leading-relaxed">
              This order has already progressed past Pending. To request a cancellation, please
              contact store support or an Admin.
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
