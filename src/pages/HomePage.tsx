import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.tsx';
import { useStore } from '../contexts/StoreContext.tsx';
import { HERO_IMAGE_PATH } from '../lib/seedData.ts';
import { formatBDT } from '../lib/validation.ts';
import { ProductCard } from '../components/ProductCard.tsx';
import { ProductImage } from '../components/ProductImage.tsx';

export function HomePage() {
  const { products, categories, deliverySettings, loading } = useStore();
  const { isAdmin } = useAuth();

  const activeProducts = products.filter((p) => p.isActive);
  const featured = activeProducts.filter((p) => p.featured).slice(0, 6);
  const showcaseProducts = featured.length > 0 ? featured : activeProducts.slice(0, 6);
  const activeCategories = categories.filter((c) => c.isActive).slice(0, 6);

  return (
    <div>
      {/* Section 1: Minimalist Editorial Campaign Hero */}
      <section className="relative w-full min-h-[540px] lg:min-h-[620px] flex items-end lg:items-center overflow-hidden bg-[#171717]">
        <img
          src={HERO_IMAGE_PATH}
          alt="Curated minimalist everyday essentials on travertine stone"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        <div
          className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/40 to-black/15"
          aria-hidden="true"
        />
        <div className="relative z-10 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-16 lg:py-24">
          <div className="max-w-xl">
            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-medium text-white leading-[1.06] tracking-tight mb-5">
              Thoughtful essentials for everyday living.
            </h1>
            <p className="text-sm sm:text-base text-white/90 leading-relaxed mb-8 max-w-md">
              Delivered across Bangladesh with Cash on Delivery.{' '}
              {formatBDT(deliverySettings.insideDhakaFee)} inside Dhaka City,{' '}
              {formatBDT(deliverySettings.outsideDhakaFee)} nationwide, and free on orders from{' '}
              {formatBDT(deliverySettings.freeDeliveryThreshold)}.
            </p>
            <Link
              to="/shop"
              className="inline-flex items-center gap-2.5 px-7 py-3.5 bg-white text-[#171717] text-sm font-medium hover:bg-[#F2F2EF] transition-colors"
            >
              <span>Explore collection</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      {/* Section 2: Featured Collection Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="flex items-end justify-between gap-4 pb-6 border-b border-[#E4E4E0] mb-10">
          <div>
            <h2 className="font-display text-3xl sm:text-4xl font-medium text-[#171717]">
              Featured collection
            </h2>
            <p className="text-sm text-[#575752] mt-1.5">
              Curated pieces across audio, apparel, home objects, skincare, and daily carry.
            </p>
          </div>
          <Link
            to="/shop"
            className="text-sm font-medium text-[#171717] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
          >
            View all
          </Link>
        </div>

        {loading ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-12">
            {[1, 2, 3].map((n) => (
              <div key={n} className="animate-pulse">
                <div className="aspect-[4/3] bg-[#E4E4E0] mb-4" />
                <div className="h-3 w-24 bg-[#E4E4E0] mb-2" />
                <div className="h-4 w-48 bg-[#E4E4E0] mb-2" />
                <div className="h-4 w-20 bg-[#E4E4E0]" />
              </div>
            ))}
          </div>
        ) : showcaseProducts.length === 0 ? (
          <div className="border border-[#E4E4E0] bg-white px-6 py-14 text-center">
            <h3 className="font-display text-2xl text-[#171717] mb-2">
              Catalog awaiting initial setup
            </h3>
            <p className="text-sm text-[#575752] max-w-md mx-auto mb-6">
              Your database is connected and secured. Sign in with the Admin account to seed the 6
              starter categories, 10 products, and Bangladesh delivery zones.
            </p>
            {isAdmin ? (
              <Link
                to="/admin"
                className="inline-block px-6 py-2.5 bg-[#171717] text-white text-sm font-medium hover:bg-[#2a2a28]"
              >
                Open Admin Dashboard
              </Link>
            ) : (
              <Link
                to="/login?next=/admin"
                className="inline-block px-6 py-2.5 bg-[#171717] text-white text-sm font-medium hover:bg-[#2a2a28]"
              >
                Admin sign in
              </Link>
            )}
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-12">
            {showcaseProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* Section 3: Departments Index */}
      {activeCategories.length > 0 && (
        <section className="border-t border-[#E4E4E0] bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
            <div className="flex items-end justify-between gap-4 mb-10">
              <h2 className="font-display text-3xl sm:text-4xl font-medium text-[#171717]">
                Shop by category
              </h2>
              <Link
                to="/categories"
                className="text-sm font-medium text-[#171717] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
              >
                All categories
              </Link>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {activeCategories.map((cat) => (
                <Link
                  key={cat.id}
                  to={`/shop?category=${cat.id}`}
                  className="group border border-[#E4E4E0] bg-[#FAFAFA] hover:border-[#171717] transition-colors flex flex-col"
                >
                  <div className="aspect-[4/3] w-full overflow-hidden bg-[#F2F2EF]">
                    <ProductImage
                      src={cat.imageUrl}
                      alt={cat.name}
                      categoryName={cat.name}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                  </div>
                  <div className="p-5">
                    <h3 className="text-base font-semibold text-[#171717] mb-1">{cat.name}</h3>
                    <p className="text-xs text-[#575752] leading-relaxed line-clamp-2">
                      {cat.description}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Section 4: Bangladesh Service Standards */}
      <section className="border-t border-[#E4E4E0] bg-[#FAFAFA]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 grid md:grid-cols-3 gap-10">
          <div>
            <p className="text-xs font-medium text-[#575752] mb-2">01. Nationwide delivery</p>
            <h3 className="font-display text-2xl text-[#171717] mb-2">Clear Bangladesh rates</h3>
            <p className="text-sm text-[#575752] leading-relaxed">
              {formatBDT(deliverySettings.insideDhakaFee)} for designated Dhaka City areas and{' '}
              {formatBDT(deliverySettings.outsideDhakaFee)} outside Dhaka. Suburbs like Savar and
              Keraniganj are accurately zoned outside Dhaka City.
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-[#575752] mb-2">02. Cash on Delivery</p>
            <h3 className="font-display text-2xl text-[#171717] mb-2">Pay when it arrives</h3>
            <p className="text-sm text-[#575752] leading-relaxed">
              Every order records an immutable price and delivery snapshot at checkout. Orders of{' '}
              {formatBDT(deliverySettings.freeDeliveryThreshold)} or more ship free nationwide.
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-[#575752] mb-2">03. Protected accounts</p>
            <h3 className="font-display text-2xl text-[#171717] mb-2">Full order visibility</h3>
            <p className="text-sm text-[#575752] leading-relaxed">
              Manage multiple saved addresses, track every stage from Pending to Delivered, and
              cancel pending orders directly with automatic stock restoration.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
