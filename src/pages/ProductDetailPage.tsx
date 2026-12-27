import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Minus, Plus } from 'lucide-react';
import { ProductImage } from '../components/ProductImage.tsx';
import { useCart } from '../contexts/CartContext.tsx';
import { useStore } from '../contexts/StoreContext.tsx';
import { formatBDT } from '../lib/validation.ts';
import { fetchProductById } from '../services/storeService.ts';
import type { Product } from '../types/ecommerce.ts';

export function ProductDetailPage() {
  const { productId } = useParams<{ productId: string }>();
  const { products, deliverySettings } = useStore();
  const { addToCart } = useCart();

  const cached = products.find((p) => p.id === productId) ?? null;
  const [product, setProduct] = useState<Product | null>(cached);
  const [loading, setLoading] = useState(!cached);
  const [quantity, setQuantity] = useState(1);
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!productId) return;
    if (cached) {
      setProduct(cached);
      setLoading(false);
      return;
    }
    let active = true;
    const load = async () => {
      setLoading(true);
      try {
        const fetched = await fetchProductById(productId);
        if (active) setProduct(fetched);
      } catch {
        if (active) setError('Could not load product details.');
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [productId, cached]);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid lg:grid-cols-2 gap-12 animate-pulse">
          <div className="aspect-[4/3] bg-[#E4E4E0]" />
          <div className="space-y-4">
            <div className="h-4 w-28 bg-[#E4E4E0]" />
            <div className="h-10 w-3/4 bg-[#E4E4E0]" />
            <div className="h-6 w-28 bg-[#E4E4E0]" />
            <div className="h-24 w-full bg-[#E4E4E0]" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center">
        <h1 className="font-display text-3xl text-[#171717] mb-3">Product not found</h1>
        <p className="text-sm text-[#575752] mb-6">
          {error || 'This product may have been removed or is currently unavailable.'}
        </p>
        <Link
          to="/shop"
          className="inline-block px-6 py-2.5 bg-[#171717] text-white text-sm font-medium"
        >
          Back to shop
        </Link>
      </div>
    );
  }

  const maxQty = Math.min(product.stock, 99);

  const handleAdd = async () => {
    if (product.stock <= 0 || adding) return;
    setAdding(true);
    setError('');
    try {
      await addToCart(product.id, quantity);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to add item to bag.');
    } finally {
      setAdding(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-16">
      <Link
        to="/shop"
        className="inline-flex items-center gap-2 text-xs text-[#575752] hover:text-[#171717] mb-8"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>Back to all products</span>
      </Link>

      <div className="grid lg:grid-cols-12 gap-10 lg:gap-14 items-start">
        <div className="lg:col-span-7 bg-[#F2F2EF] aspect-[4/3] overflow-hidden">
          <ProductImage
            src={product.imageUrl}
            alt={product.title}
            categoryName={product.categoryName}
          />
        </div>

        {/* Contiguous Purchase Module */}
        <div className="lg:col-span-5 lg:sticky lg:top-24">
          <div className="flex items-center gap-2 text-xs text-[#575752] mb-2">
            <span>{product.categoryName}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-num">{product.sku}</span>
          </div>

          <h1 className="font-display text-3xl sm:text-4xl font-medium text-[#171717] leading-tight mb-4">
            {product.title}
          </h1>

          <p className="font-mono-num text-2xl text-[#171717] mb-6">{formatBDT(product.price)}</p>

          <p className="text-sm text-[#575752] leading-relaxed mb-8">{product.description}</p>

          <div className="border-y border-[#E4E4E0] py-4 mb-6 flex items-center justify-between text-xs">
            <span className="text-[#575752]">Availability</span>
            <span className="font-medium text-[#171717]">
              {product.stock > 0 ? `In stock (${product.stock} available)` : 'Out of stock'}
            </span>
          </div>

          {product.stock > 0 && (
            <div className="flex items-center gap-4 mb-4">
              <div className="flex items-center border border-[#E4E4E0] bg-white">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="w-11 h-12 flex items-center justify-center hover:bg-[#F2F2EF]"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-10 text-center font-mono-num text-sm">{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(maxQty, q + 1))}
                  aria-label="Increase quantity"
                  className="w-11 h-12 flex items-center justify-center hover:bg-[#F2F2EF]"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={handleAdd}
                disabled={adding}
                className="flex-1 h-12 bg-[#171717] text-white text-sm font-medium hover:bg-[#2a2a28] transition-colors disabled:opacity-50"
              >
                {adding ? 'Adding to bag...' : 'Add to bag'}
              </button>
            </div>
          )}

          {error && <p className="text-xs text-red-700 mb-4">{error}</p>}

          <div className="mt-8 space-y-2.5 text-xs text-[#575752] leading-relaxed">
            <p>
              <strong className="text-[#171717]">Payment:</strong> Cash on Delivery across Bangladesh.
            </p>
            <p>
              <strong className="text-[#171717]">Delivery:</strong>{' '}
              {formatBDT(deliverySettings.insideDhakaFee)} inside Dhaka City ·{' '}
              {formatBDT(deliverySettings.outsideDhakaFee)} outside Dhaka · Free at{' '}
              {formatBDT(deliverySettings.freeDeliveryThreshold)}+ subtotal.
            </p>
            <p>
              <strong className="text-[#171717]">Cancellation:</strong> Pending orders can be
              cancelled directly from your order history with automatic stock restoration.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
