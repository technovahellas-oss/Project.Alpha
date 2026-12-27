import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { useCart } from '../contexts/CartContext.tsx';
import { formatBDT } from '../lib/validation.ts';
import type { Product } from '../types/ecommerce.ts';
import { ProductImage } from './ProductImage.tsx';

export function ProductCard({ product }: { product: Product }) {
  const { addToCart } = useCart();
  const [adding, setAdding] = useState(false);

  const handleQuickAdd = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (product.stock <= 0 || adding) return;
    setAdding(true);
    try {
      await addToCart(product.id, 1);
    } finally {
      setAdding(false);
    }
  };

  return (
    <Link
      to={`/products/${product.id}`}
      className="group flex flex-col bg-transparent transition-transform duration-200 hover:-translate-y-0.5"
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#F2F2EF] mb-4">
        <ProductImage
          src={product.imageUrl}
          alt={product.title}
          categoryName={product.categoryName}
          className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
        />
        {product.stock > 0 ? (
          <button
            type="button"
            onClick={handleQuickAdd}
            disabled={adding}
            aria-label={`Add ${product.title} to bag`}
            className="absolute bottom-3 right-3 h-10 px-4 bg-[#171717] text-white text-xs font-medium tracking-wide flex items-center gap-1.5 opacity-95 md:opacity-0 md:group-hover:opacity-100 focus-visible:opacity-100 transition-opacity duration-200 hover:bg-[#2a2a28] whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{adding ? 'Adding' : 'Quick add'}</span>
          </button>
        ) : (
          <span className="absolute bottom-3 left-3 px-2.5 py-1 bg-white/95 text-[#171717] text-xs font-medium">
            Out of stock
          </span>
        )}
      </div>

      <div className="flex items-center gap-2 text-xs text-[#575752] mb-1">
        <span>{product.categoryName}</span>
        {product.stock > 0 && product.stock <= 5 && (
          <>
            <span aria-hidden="true">·</span>
            <span className="text-[#171717] font-medium">Only {product.stock} left</span>
          </>
        )}
      </div>

      <h3 className="text-[15px] font-semibold text-[#171717] leading-snug mb-1.5 group-hover:underline underline-offset-4 decoration-[#171717]/40">
        {product.title}
      </h3>

      <p className="font-mono-num text-[14px] text-[#171717] mt-auto">
        {formatBDT(product.price)}
      </p>
    </Link>
  );
}
