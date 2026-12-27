import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, X } from 'lucide-react';
import { ProductCard } from '../components/ProductCard.tsx';
import { useStore } from '../contexts/StoreContext.tsx';

type SortOption = 'newest' | 'price-asc' | 'price-desc' | 'name-asc';

export function ShopPage() {
  const { products, categories, loading, error } = useStore();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeCategory = searchParams.get('category') ?? 'all';
  const [queryText, setQueryText] = useState(searchParams.get('q') ?? '');
  const [sortBy, setSortBy] = useState<SortOption>('newest');

  const activeCategories = useMemo(
    () => categories.filter((c) => c.isActive),
    [categories],
  );

  const filteredProducts = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    const base = products.filter((product) => {
      if (!product.isActive) return false;
      if (activeCategory !== 'all' && product.categoryId !== activeCategory) return false;
      if (!q) return true;
      return (
        product.title.toLowerCase().includes(q) ||
        product.categoryName.toLowerCase().includes(q) ||
        product.description.toLowerCase().includes(q) ||
        product.sku.toLowerCase().includes(q)
      );
    });

    const sorted = [...base];
    switch (sortBy) {
      case 'price-asc':
        sorted.sort((a, b) => a.price - b.price);
        break;
      case 'price-desc':
        sorted.sort((a, b) => b.price - a.price);
        break;
      case 'name-asc':
        sorted.sort((a, b) => a.title.localeCompare(b.title));
        break;
      case 'newest':
      default:
        break;
    }
    return sorted;
  }, [products, activeCategory, queryText, sortBy]);

  const selectCategory = (categoryId: string) => {
    const next = new URLSearchParams(searchParams);
    if (categoryId === 'all') {
      next.delete('category');
    } else {
      next.set('category', categoryId);
    }
    setSearchParams(next, { replace: true });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
      <div className="pb-8 border-b border-[#E4E4E0] mb-8 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div>
          <h1 className="font-display text-4xl sm:text-5xl font-medium text-[#171717]">
            All products
          </h1>
          <p className="text-sm text-[#575752] mt-2 tabular-nums">
            Showing {filteredProducts.length} {filteredProducts.length === 1 ? 'item' : 'items'}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 w-full lg:w-auto">
          <div className="relative flex-1 sm:w-72">
            <Search
              className="w-4 h-4 text-[#575752] absolute left-3.5 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="search"
              value={queryText}
              onChange={(e) => setQueryText(e.target.value)}
              placeholder="Search products or SKU"
              aria-label="Search products"
              className="w-full h-11 pl-10 pr-9 bg-white border border-[#E4E4E0] text-sm focus:border-[#171717]"
            />
            {queryText && (
              <button
                type="button"
                onClick={() => setQueryText('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#575752] hover:text-[#171717]"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            aria-label="Sort products"
            className="h-11 px-3.5 bg-white border border-[#E4E4E0] text-sm text-[#171717] min-w-[170px]"
          >
            <option value="newest">Sort: Newest</option>
            <option value="price-asc">Price: Low to high</option>
            <option value="price-desc">Price: High to low</option>
            <option value="name-asc">Name: A to Z</option>
          </select>
        </div>
      </div>

      {/* Interactive Category Filter Buttons */}
      <div className="flex items-center gap-2 overflow-x-auto pb-3 mb-10">
        <button
          type="button"
          onClick={() => selectCategory('all')}
          className={`px-4 py-2 text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
            activeCategory === 'all'
              ? 'bg-[#171717] text-white border-[#171717]'
              : 'bg-white text-[#575752] border-[#E4E4E0] hover:border-[#171717] hover:text-[#171717]'
          }`}
        >
          All
        </button>
        {activeCategories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => selectCategory(cat.id)}
            className={`px-4 py-2 text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
              activeCategory === cat.id
                ? 'bg-[#171717] text-white border-[#171717]'
                : 'bg-white text-[#575752] border-[#E4E4E0] hover:border-[#171717] hover:text-[#171717]'
            }`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {error && (
        <div className="mb-8 p-4 border border-red-200 bg-red-50 text-sm text-red-800">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-12">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="animate-pulse">
              <div className="aspect-[4/3] bg-[#E4E4E0] mb-4" />
              <div className="h-3 w-20 bg-[#E4E4E0] mb-2" />
              <div className="h-4 w-48 bg-[#E4E4E0] mb-2" />
              <div className="h-4 w-24 bg-[#E4E4E0]" />
            </div>
          ))}
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="border border-[#E4E4E0] bg-white px-6 py-16 text-center">
          <h2 className="font-display text-2xl text-[#171717] mb-2">No products found</h2>
          <p className="text-sm text-[#575752] mb-6">
            Try clearing your search term or selecting a different category.
          </p>
          <button
            type="button"
            onClick={() => {
              setQueryText('');
              selectCategory('all');
            }}
            className="px-5 py-2.5 bg-[#171717] text-white text-sm font-medium hover:bg-[#2a2a28]"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-12">
          {filteredProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
