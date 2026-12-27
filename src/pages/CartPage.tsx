import { Link, useNavigate } from 'react-router-dom';
import { Minus, Plus, Trash2 } from 'lucide-react';
import { ProductImage } from '../components/ProductImage.tsx';
import { useAuth } from '../contexts/AuthContext.tsx';
import { useCart } from '../contexts/CartContext.tsx';
import { useStore } from '../contexts/StoreContext.tsx';
import { formatBDT } from '../lib/validation.ts';

export function CartPage() {
  const { items, subtotal, itemCount, updateQuantity, removeItem, syncError } = useCart();
  const { deliverySettings } = useStore();
  const { user } = useAuth();
  const navigate = useNavigate();

  const remainingForFree = Math.max(0, deliverySettings.freeDeliveryThreshold - subtotal);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
      <div className="pb-6 border-b border-[#E4E4E0] mb-10 flex items-baseline justify-between">
        <h1 className="font-display text-4xl font-medium text-[#171717]">Shopping bag</h1>
        <span className="text-sm text-[#575752] tabular-nums">{itemCount} items</span>
      </div>

      {syncError && (
        <div className="mb-6 p-4 border border-red-200 bg-red-50 text-sm text-red-800">
          {syncError}
        </div>
      )}

      {items.length === 0 ? (
        <div className="border border-[#E4E4E0] bg-white px-6 py-16 text-center">
          <p className="font-display text-2xl text-[#171717] mb-2">Your bag is currently empty</p>
          <p className="text-sm text-[#575752] mb-6">
            Add products from the catalog to preview totals and proceed to Cash on Delivery checkout.
          </p>
          <Link
            to="/shop"
            className="inline-block px-6 py-2.5 bg-[#171717] text-white text-sm font-medium hover:bg-[#2a2a28]"
          >
            Continue shopping
          </Link>
        </div>
      ) : (
        <div className="grid lg:grid-cols-12 gap-12 items-start">
          <ul className="lg:col-span-8 divide-y divide-[#E4E4E0] border-t border-b border-[#E4E4E0]">
            {items.map((item) => (
              <li key={item.productId} className="py-6 flex flex-col sm:flex-row gap-5">
                <Link
                  to={`/products/${item.productId}`}
                  className="w-full sm:w-28 h-28 bg-[#F2F2EF] shrink-0 overflow-hidden"
                >
                  <ProductImage
                    src={item.product.imageUrl}
                    alt={item.product.title}
                    categoryName={item.product.categoryName}
                  />
                </Link>
                <div className="flex-1 flex flex-col justify-between gap-4">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-xs text-[#575752] mb-0.5">{item.product.categoryName}</p>
                      <Link
                        to={`/products/${item.productId}`}
                        className="text-base font-semibold text-[#171717] hover:underline"
                      >
                        {item.product.title}
                      </Link>
                      <p className="font-mono-num text-xs text-[#575752] mt-1">
                        {formatBDT(item.product.price)} each · {item.product.stock} in stock
                      </p>
                    </div>
                    <p className="font-mono-num text-base font-medium text-[#171717]">
                      {formatBDT(item.lineTotal)}
                    </p>
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center border border-[#E4E4E0] bg-white">
                      <button
                        type="button"
                        onClick={() => void updateQuantity(item.productId, item.quantity - 1)}
                        className="w-10 h-10 flex items-center justify-center hover:bg-[#F2F2EF]"
                        aria-label={`Decrease quantity for ${item.product.title}`}
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-10 text-center font-mono-num text-sm">{item.quantity}</span>
                      <button
                        type="button"
                        disabled={item.quantity >= item.product.stock}
                        onClick={() => void updateQuantity(item.productId, item.quantity + 1)}
                        className="w-10 h-10 flex items-center justify-center hover:bg-[#F2F2EF] disabled:opacity-40"
                        aria-label={`Increase quantity for ${item.product.title}`}
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => void removeItem(item.productId)}
                      className="inline-flex items-center gap-1.5 text-xs text-[#575752] hover:text-red-700"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Remove</span>
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>

          <div className="lg:col-span-4 border border-[#E4E4E0] bg-white p-6">
            <h2 className="font-display text-2xl text-[#171717] mb-5">Order summary</h2>
            <dl className="space-y-3 text-sm pb-5 border-b border-[#E4E4E0]">
              <div className="flex justify-between">
                <dt className="text-[#575752]">Subtotal</dt>
                <dd className="font-mono-num text-[#171717]">{formatBDT(subtotal)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#575752]">Delivery estimate</dt>
                <dd className="text-right text-xs text-[#575752]">
                  {remainingForFree === 0
                    ? 'Free (৳0)'
                    : `${formatBDT(deliverySettings.insideDhakaFee)} / ${formatBDT(deliverySettings.outsideDhakaFee)}`}
                </dd>
              </div>
            </dl>
            <p className="text-xs text-[#575752] my-4 leading-relaxed">
              {remainingForFree === 0
                ? 'Your order qualifies for free delivery anywhere in Bangladesh.'
                : `Add ${formatBDT(remainingForFree)} more to qualify for free delivery across Bangladesh.`}
            </p>
            <button
              type="button"
              onClick={() => navigate(user ? '/checkout' : '/login?next=/checkout')}
              className="w-full py-3 bg-[#171717] text-white text-sm font-medium hover:bg-[#2a2a28]"
            >
              {user ? 'Proceed to checkout' : 'Sign in to checkout'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
