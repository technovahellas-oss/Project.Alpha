import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Minus, Plus, Trash2, X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.tsx';
import { useCart } from '../contexts/CartContext.tsx';
import { useStore } from '../contexts/StoreContext.tsx';
import { formatBDT } from '../lib/validation.ts';
import { ProductImage } from './ProductImage.tsx';

export function CartDrawer() {
  const { items, subtotal, itemCount, drawerOpen, setDrawerOpen, updateQuantity, removeItem, syncError } =
    useCart();
  const { deliverySettings } = useStore();
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!drawerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDrawerOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [drawerOpen, setDrawerOpen]);

  if (!drawerOpen) return null;

  const remainingForFree = Math.max(0, deliverySettings.freeDeliveryThreshold - subtotal);

  const handleCheckout = () => {
    setDrawerOpen(false);
    if (!user) {
      navigate('/login?next=/checkout');
    } else {
      navigate('/checkout');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Shopping bag">
      <button
        type="button"
        className="fixed inset-0 bg-black/35 transition-opacity"
        onClick={() => setDrawerOpen(false)}
        aria-label="Close shopping bag overlay"
      />
      <aside className="relative z-10 w-full max-w-md bg-white h-full flex flex-col border-l border-[#E4E4E0]">
        <div className="flex items-center justify-between px-6 py-5 border-b border-[#E4E4E0]">
          <h2 className="font-display text-2xl text-[#171717]">
            Shopping bag <span className="font-sans text-sm text-[#575752] tabular-nums">({itemCount})</span>
          </h2>
          <button
            type="button"
            onClick={() => setDrawerOpen(false)}
            aria-label="Close bag"
            className="w-10 h-10 flex items-center justify-center text-[#171717] hover:bg-[#F2F2EF] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {items.length > 0 && (
          <div className="px-6 py-3 bg-[#F2F2EF] border-b border-[#E4E4E0] text-xs text-[#171717]">
            {remainingForFree === 0 ? (
              <span className="font-medium text-[#1E3A34]">
                Free delivery unlocked nationwide (subtotal reached {formatBDT(deliverySettings.freeDeliveryThreshold)}).
              </span>
            ) : (
              <span>
                Add <strong className="font-mono-num">{formatBDT(remainingForFree)}</strong> more for free delivery across Bangladesh.
              </span>
            )}
          </div>
        )}

        {syncError && (
          <div className="px-6 py-3 bg-red-50 border-b border-red-200 text-xs text-red-800">
            {syncError}
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <p className="font-display text-2xl text-[#171717] mb-2">Your bag is empty</p>
              <p className="text-sm text-[#575752] mb-6 max-w-xs">
                Browse our starter collection of everyday essentials priced in BDT.
              </p>
              <Link
                to="/shop"
                onClick={() => setDrawerOpen(false)}
                className="px-6 py-2.5 bg-[#171717] text-white text-sm font-medium hover:bg-[#2a2a28] transition-colors"
              >
                Explore shop
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-[#E4E4E0]">
              {items.map((item) => (
                <li key={item.productId} className="py-4 flex gap-4">
                  <Link
                    to={`/products/${item.productId}`}
                    onClick={() => setDrawerOpen(false)}
                    className="w-20 h-20 shrink-0 bg-[#F2F2EF] overflow-hidden"
                  >
                    <ProductImage
                      src={item.product.imageUrl}
                      alt={item.product.title}
                      categoryName={item.product.categoryName}
                    />
                  </Link>
                  <div className="flex-1 min-w-0">
                    <Link
                      to={`/products/${item.productId}`}
                      onClick={() => setDrawerOpen(false)}
                      className="text-sm font-medium text-[#171717] hover:underline line-clamp-1"
                    >
                      {item.product.title}
                    </Link>
                    <p className="font-mono-num text-xs text-[#575752] mt-0.5">
                      {formatBDT(item.product.price)} each
                    </p>
                    <div className="mt-3 flex items-center justify-between">
                      <div className="flex items-center border border-[#E4E4E0]">
                        <button
                          type="button"
                          onClick={() => void updateQuantity(item.productId, item.quantity - 1)}
                          aria-label={`Decrease quantity for ${item.product.title}`}
                          className="w-9 h-9 flex items-center justify-center text-[#171717] hover:bg-[#F2F2EF]"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-8 text-center font-mono-num text-xs">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          disabled={item.quantity >= item.product.stock}
                          onClick={() => void updateQuantity(item.productId, item.quantity + 1)}
                          aria-label={`Increase quantity for ${item.product.title}`}
                          className="w-9 h-9 flex items-center justify-center text-[#171717] hover:bg-[#F2F2EF] disabled:opacity-40"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="flex items-center gap-3">
                        <span className="font-mono-num text-sm font-medium text-[#171717]">
                          {formatBDT(item.lineTotal)}
                        </span>
                        <button
                          type="button"
                          onClick={() => void removeItem(item.productId)}
                          aria-label={`Remove ${item.product.title}`}
                          className="p-2 text-[#575752] hover:text-red-700 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {items.length > 0 && (
          <div className="border-t border-[#E4E4E0] px-6 py-5 bg-white">
            <div className="flex items-baseline justify-between mb-1.5">
              <span className="text-sm text-[#575752]">Subtotal</span>
              <span className="font-mono-num text-base font-medium text-[#171717]">
                {formatBDT(subtotal)}
              </span>
            </div>
            <p className="text-xs text-[#575752] mb-4">
              Delivery charge ({formatBDT(deliverySettings.insideDhakaFee)} Dhaka City /{' '}
              {formatBDT(deliverySettings.outsideDhakaFee)} outside) calculated at checkout.
            </p>
            <button
              type="button"
              onClick={handleCheckout}
              className="w-full py-3 bg-[#171717] text-white text-sm font-medium hover:bg-[#2a2a28] transition-colors"
            >
              {user ? 'Proceed to checkout' : 'Sign in to checkout'}
            </button>
            <Link
              to="/cart"
              onClick={() => setDrawerOpen(false)}
              className="mt-2.5 block w-full py-2.5 text-center text-xs font-medium text-[#171717] hover:underline"
            >
              View full shopping bag
            </Link>
          </div>
        )}
      </aside>
    </div>
  );
}
