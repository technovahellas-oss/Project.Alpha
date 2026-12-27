import type { OrderStatus } from '../types/ecommerce.ts';

const TIMELINE_STEPS: OrderStatus[] = ['PENDING', 'CONFIRMED', 'PACKED', 'SHIPPED', 'DELIVERED'];

const LABELS: Record<OrderStatus, string> = {
  PENDING: 'Pending',
  CONFIRMED: 'Confirmed',
  PACKED: 'Packed',
  SHIPPED: 'Shipped',
  DELIVERED: 'Delivered',
  CANCELLED: 'Cancelled',
};

export function formatOrderStatus(status: OrderStatus): string {
  return LABELS[status] ?? status;
}

export function OrderTimeline({ status }: { status: OrderStatus }) {
  if (status === 'CANCELLED') {
    return (
      <div className="py-4 border-y border-[#E4E4E0] text-sm text-red-800">
        Order status: <strong>Cancelled</strong>
      </div>
    );
  }

  const activeIdx = TIMELINE_STEPS.indexOf(status);

  return (
    <ol className="grid grid-cols-2 sm:grid-cols-5 gap-3 py-5 border-y border-[#E4E4E0]">
      {TIMELINE_STEPS.map((step, idx) => {
        const done = idx <= activeIdx;
        return (
          <li key={step} className="flex flex-col gap-1.5">
            <div
              className={`h-[2px] w-full ${done ? 'bg-[#171717]' : 'bg-[#E4E4E0]'}`}
              aria-hidden="true"
            />
            <span className={`text-xs ${done ? 'text-[#171717] font-semibold' : 'text-[#575752]'}`}>
              {LABELS[step]}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
