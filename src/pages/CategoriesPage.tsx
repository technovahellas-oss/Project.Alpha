import { Link } from 'react-router-dom';
import { ProductImage } from '../components/ProductImage.tsx';
import { useStore } from '../contexts/StoreContext.tsx';

export function CategoriesPage() {
  const { categories, products, loading } = useStore();
  const activeCategories = categories.filter((c) => c.isActive);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
      <div className="pb-8 border-b border-[#E4E4E0] mb-12">
        <h1 className="font-display text-4xl sm:text-5xl font-medium text-[#171717]">
          Categories
        </h1>
        <p className="text-sm text-[#575752] mt-2">
          Browse our departments curated for everyday use across Bangladesh.
        </p>
      </div>

      {loading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-8">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="animate-pulse border border-[#E4E4E0] bg-white">
              <div className="aspect-[4/3] bg-[#E4E4E0]" />
              <div className="p-6">
                <div className="h-5 w-36 bg-[#E4E4E0] mb-2" />
                <div className="h-3 w-full bg-[#E4E4E0]" />
              </div>
            </div>
          ))}
        </div>
      ) : activeCategories.length === 0 ? (
        <div className="border border-[#E4E4E0] bg-white px-6 py-16 text-center">
          <p className="font-display text-2xl text-[#171717] mb-2">No categories published yet</p>
          <p className="text-sm text-[#575752]">
            An Admin can seed the 6 starter categories or create custom categories from the Admin Dashboard.
          </p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-8">
          {activeCategories.map((cat) => {
            const count = products.filter((p) => p.isActive && p.categoryId === cat.id).length;
            return (
              <Link
                key={cat.id}
                to={`/shop?category=${cat.id}`}
                className="group border border-[#E4E4E0] bg-white hover:border-[#171717] transition-colors flex flex-col"
              >
                <div className="aspect-[4/3] overflow-hidden bg-[#F2F2EF]">
                  <ProductImage
                    src={cat.imageUrl}
                    alt={cat.name}
                    categoryName={cat.name}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="p-6 flex-1 flex flex-col">
                  <div className="flex items-baseline justify-between gap-2 mb-2">
                    <h2 className="font-display text-2xl font-medium text-[#171717]">
                      {cat.name}
                    </h2>
                    <span className="text-xs text-[#575752] tabular-nums whitespace-nowrap">
                      {count} {count === 1 ? 'item' : 'items'}
                    </span>
                  </div>
                  <p className="text-sm text-[#575752] leading-relaxed">{cat.description}</p>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
