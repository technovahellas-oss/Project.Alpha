import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { Menu, ShoppingBag, X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.tsx';
import { useCart } from '../contexts/CartContext.tsx';
import { CartDrawer } from './CartDrawer.tsx';

export function Layout() {
  const { user, isAdmin } = useAuth();
  const { itemCount, setDrawerOpen } = useCart();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `text-sm transition-colors whitespace-nowrap shrink-0 underline-offset-8 ${
      isActive
        ? 'text-[#171717] font-medium underline decoration-[#171717]'
        : 'text-[#575752] hover:text-[#171717] hover:underline decoration-[#171717]/40'
    }`;

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAFA] text-[#171717]">
      {/* Strict 3-zone top bar contract */}
      <header className="sticky top-0 z-40 bg-[#FAFAFA]/95 backdrop-blur-sm border-b border-[#E4E4E0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line brand wordmark */}
          <Link
            to="/"
            className="font-display text-2xl font-semibold tracking-tight text-[#171717] whitespace-nowrap shrink-0"
          >
            Project Alpha
          </Link>

          {/* Zone 2: 4–5 concise single-line nav links */}
          <nav className="hidden md:flex items-center gap-7" aria-label="Primary navigation">
            <NavLink to="/shop" className={navLinkClass}>
              Shop
            </NavLink>
            <NavLink to="/categories" className={navLinkClass}>
              Categories
            </NavLink>
            <NavLink to="/orders" className={navLinkClass}>
              Orders
            </NavLink>
            <NavLink to={user ? '/account' : '/login'} className={navLinkClass}>
              {user ? 'Account' : 'Sign in'}
            </NavLink>
            {isAdmin && (
              <NavLink to="/admin" className={navLinkClass}>
                Admin
              </NavLink>
            )}
          </nav>

          {/* Zone 3: Single primary action */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="h-10 px-4 bg-[#171717] text-white text-xs font-medium tracking-wide flex items-center gap-2 hover:bg-[#2a2a28] transition-colors whitespace-nowrap shrink-0"
              aria-label={`Open shopping bag with ${itemCount} items`}
            >
              <ShoppingBag className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="tabular-nums">Bag ({itemCount})</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              className="md:hidden w-10 h-10 flex items-center justify-center border border-[#E4E4E0] text-[#171717]"
              aria-label="Toggle navigation menu"
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <nav
            className="md:hidden border-t border-[#E4E4E0] bg-white px-4 py-3 flex flex-col gap-1"
            aria-label="Mobile navigation"
          >
            {[
              { to: '/shop', label: 'Shop' },
              { to: '/categories', label: 'Categories' },
              { to: '/orders', label: 'Orders' },
              { to: user ? '/account' : '/login', label: user ? 'Account' : 'Sign in' },
              ...(isAdmin ? [{ to: '/admin', label: 'Admin' }] : []),
            ].map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className="py-3 text-sm text-[#171717] border-b border-[#E4E4E0]/60 last:border-b-0"
              >
                {item.label}
              </Link>
            ))}
          </nav>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-[#E4E4E0] bg-white mt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid sm:grid-cols-3 gap-8">
          <div>
            <p className="font-display text-2xl font-semibold text-[#171717] mb-2">Project Alpha</p>
            <p className="text-sm text-[#575752] max-w-xs leading-relaxed">
              Curated everyday essentials delivered across Bangladesh with transparent pricing in BDT.
            </p>
          </div>
          <div>
            <p className="text-xs font-semibold text-[#171717] mb-3">Storefront</p>
            <ul className="space-y-2 text-sm text-[#575752]">
              <li>
                <Link to="/shop" className="hover:text-[#171717]">
                  All products
                </Link>
              </li>
              <li>
                <Link to="/categories" className="hover:text-[#171717]">
                  Categories
                </Link>
              </li>
              <li>
                <Link to="/cart" className="hover:text-[#171717]">
                  Shopping bag
                </Link>
              </li>
              <li>
                <Link to="/orders" className="hover:text-[#171717]">
                  Order history
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <p className="text-xs font-semibold text-[#171717] mb-3">Delivery & Support</p>
            <p className="text-sm text-[#575752] leading-relaxed">
              Cash on Delivery across all 8 divisions of Bangladesh. Inside designated Dhaka City
              areas and nationwide coverage.
            </p>
          </div>
        </div>
        <div className="border-t border-[#E4E4E0]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#575752]">
            <span>© {new Date().getFullYear()} Project Alpha</span>
            <span>Currency: BDT (৳) · English</span>
          </div>
        </div>
      </footer>

      <CartDrawer />
    </div>
  );
}
