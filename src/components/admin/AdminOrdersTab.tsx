import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { formatOrderStatus } from '../OrderTimeline.tsx';
import { canAdminCancelOrder, formatBDT } from '../../lib/validation.ts';
import {
  cancelOrderWithStockRestore,
  updateOrderStatusAdmin,
} from '../../services/storeService.ts';
import type { Order, OrderStatus } from '../../types/ecommerce.ts';

interface Props {
  orders: Order[];
  adminUid: string;
  onRefresh: () => Promise<void>;
}

const NON_CANCEL_STATUSES: Array<Exclude<OrderStatus, 'CANCELLED'>> = [
  'PENDING',
  'CONFIRMED',
  'PACKED',
  'SHIPPED',
  'DELIVERED',
];

export function AdminOrdersTab({ orders, adminUid, onRefresh }: Props) {
  const [filter, setFilter] = useState<'ALL' | OrderStatus>('ALL');
  const [cancelOrderId, setCancelOrderId] = useState<string | null>(null);
  const [cancelReason, setCancelReason] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const filtered = useMemo(
    () => (filter === 'ALL' ? orders : orders.filter((o) => o.status === filter)),
    [orders, filter],
  );

  const handleStatusChange = async (
    orderId: string,
    status: Exclude<OrderStatus, 'CANCELLED'>,
  ) => {
    setBusyId(orderId);
    setError('');
    setNotice('');
    try {
      await updateOrderStatusAdmin(orderId, status);
      await onRefresh();
      setNotice(`Order updated to ${formatOrderStatus(status)}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update order status.');
    } finally {
      setBusyId(null);
    }
  };

  const handleAdminCancel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cancelOrderId) return;
    setBusyId(cancelOrderId);
    setError('');
    setNotice('');
    try {
      await cancelOrderWithStockRestore({
        orderId: cancelOrderId,
        actor: 'ADMIN',
        actorUid: adminUid,
        reason: cancelReason,
      });
      setCancelOrderId(null);
      setCancelReason('');
      await onRefresh();
      setNotice('Order cancelled and stock restored atomically.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to cancel order.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="font-display text-2xl text-[#171717]">Order management</h2>
        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value as 'ALL' | OrderStatus)}
          className="h-10 px-3 border border-[#E4E4E0] bg-white text-xs"
          aria-label="Filter orders by status"
        >
          <option value="ALL">All statuses ({orders.length})</option>
          {[...NON_CANCEL_STATUSES, 'CANCELLED' as const].map((s) => (
            <option key={s} value={s}>
              {formatOrderStatus(s)}
            </option>
          ))}
        </select>
      </div>

      {notice && <p className="text-xs text-[#1E3A34] bg-[#F3F6F5] border border-[#1E3A34]/30 px-4 py-2.5">{notice}</p>}
      {error && <p className="text-xs text-red-800 bg-red-50 border border-red-200 px-4 py-2.5">{error}</p>}

      {cancelOrderId && (
        <form onSubmit={handleAdminCancel} className="border border-red-700 bg-white p-5 space-y-3">
          <p className="text-sm font-semibold text-[#171717]">Cancel order & restore stock</p>
          <textarea
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
            required
            minLength={3}
            maxLength={300}
            rows={2}
            placeholder="Reason for admin cancellation (required)"
            className="w-full px-3 py-2 border border-[#E4E4E0] text-sm"
          />
          <div className="flex items-center gap-3">
            <button
              type="submit"
              disabled={busyId === cancelOrderId}
              className="px-4 py-2 bg-red-700 text-white text-xs font-medium"
            >
              Confirm cancellation
            </button>
            <button
              type="button"
              onClick={() => {
                setCancelOrderId(null);
                setCancelReason('');
              }}
              className="text-xs text-[#575752]"
            >
              Dismiss
            </button>
          </div>
        </form>
      )}

      <div className="border border-[#E4E4E0] bg-white overflow-x-auto">
        <table className="w-full text-left text-sm min-w-[780px]">
          <thead className="border-b border-[#E4E4E0] bg-[#FAFAFA] text-xs text-[#575752]">
            <tr>
              <th className="py-3 px-4 font-medium">Order</th>
              <th className="py-3 px-4 font-medium">Customer</th>
              <th className="py-3 px-4 font-medium">Zone</th>
              <th className="py-3 px-4 font-medium text-right">Total</th>
              <th className="py-3 px-4 font-medium">Status</th>
              <th className="py-3 px-4 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E4E4E0]">
            {filtered.map((o) => {
              const terminal = o.status === 'CANCELLED' || o.status === 'DELIVERED';
              return (
                <tr key={o.id}>
                  <td className="py-3 px-4">
                    <Link
                      to={`/orders/${o.id}`}
                      className="font-mono-num text-xs font-semibold text-[#171717] hover:underline"
                    >
                      {o.orderNumber}
                    </Link>
                    <p className="text-xs text-[#575752]">{o.itemsCount} item(s)</p>
                  </td>
                  <td className="py-3 px-4">
                    <p className="text-xs font-medium text-[#171717]">{o.customerName}</p>
                    <p className="text-xs text-[#575752]">{o.shippingAddress.area}, {o.shippingAddress.district}</p>
                  </td>
                  <td className="py-3 px-4 text-xs text-[#575752]">
                    {o.deliveryZone.replace('_', ' ')} ({formatBDT(o.deliveryCharge)})
                  </td>
                  <td className="py-3 px-4 text-right font-mono-num">{formatBDT(o.grandTotal)}</td>
                  <td className="py-3 px-4">
                    {terminal ? (
                      <span
                        className={`text-xs font-medium ${
                          o.status === 'CANCELLED' ? 'text-red-700' : 'text-[#1E3A34]'
                        }`}
                      >
                        {formatOrderStatus(o.status)}
                      </span>
                    ) : (
                      <select
                        value={o.status}
                        disabled={busyId === o.id}
                        onChange={(e) =>
                          void handleStatusChange(
                            o.id,
                            e.target.value as Exclude<OrderStatus, 'CANCELLED'>,
                          )
                        }
                        aria-label={`Order status for ${o.orderNumber}`}
                        className="h-9 px-2 border border-[#E4E4E0] bg-white text-xs"
                      >
                        {NON_CANCEL_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {formatOrderStatus(s)}
                          </option>
                        ))}
                      </select>
                    )}
                  </td>
                  <td className="py-3 px-4 text-right">
                    {canAdminCancelOrder(o.status) && (
                      <button
                        type="button"
                        onClick={() => {
                          setCancelOrderId(o.id);
                          setCancelReason('');
                        }}
                        className="px-3 py-1.5 text-xs border border-red-700 text-red-700 hover:bg-red-700 hover:text-white transition-colors"
                      >
                        Cancel
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={6} className="py-10 text-center text-sm text-[#575752]">
                  No orders matching this filter.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
