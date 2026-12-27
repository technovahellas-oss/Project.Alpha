import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { AddressFormModal } from '../components/AddressFormModal.tsx';
import { useAuth } from '../contexts/AuthContext.tsx';
import { useCart } from '../contexts/CartContext.tsx';
import { useStore } from '../contexts/StoreContext.tsx';
import { calculateDeliveryCharge } from '../lib/bangladesh.ts';
import { formatBDT } from '../lib/validation.ts';
import {
  fetchUserAddresses,
  placeCodOrder,
  saveUserAddress,
} from '../services/storeService.ts';
import type { Address, AddressInput } from '../types/ecommerce.ts';

export function CheckoutPage() {
  const { user, profile, authReady } = useAuth();
  const { items, subtotal, clearLocalState } = useCart();
  const { deliverySettings, deliveryZones, refreshStore } = useStore();
  const navigate = useNavigate();

  const [addresses, setAddresses] = useState<Address[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState('');
  const [loadingAddr, setLoadingAddr] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (authReady && !user) {
      navigate('/login?next=/checkout', { replace: true });
    }
  }, [authReady, user, navigate]);

  useEffect(() => {
    if (!user) return;
    let active = true;
    const load = async () => {
      setLoadingAddr(true);
      try {
        const list = await fetchUserAddresses(user.uid);
        if (!active) return;
        setAddresses(list);
        const def = list.find((a) => a.isDefault) ?? list[0];
        if (def) setSelectedAddressId(def.id);
      } catch {
        if (active) setError('Could not load saved addresses.');
      } finally {
        if (active) setLoadingAddr(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [user]);

  const selectedAddress = useMemo(
    () => addresses.find((a) => a.id === selectedAddressId) ?? null,
    [addresses, selectedAddressId],
  );

  const deliveryPreview = useMemo(() => {
    if (!selectedAddress) {
      return calculateDeliveryCharge(subtotal, '', '', '', deliverySettings, deliveryZones);
    }
    return calculateDeliveryCharge(
      subtotal,
      selectedAddress.division,
      selectedAddress.district,
      selectedAddress.area,
      deliverySettings,
      deliveryZones,
    );
  }, [selectedAddress, subtotal, deliverySettings, deliveryZones]);

  const grandTotal = subtotal + deliveryPreview.deliveryCharge;

  const handleSaveAddress = async (input: AddressInput, existingId?: string) => {
    if (!user) return;
    const savedId = await saveUserAddress(user.uid, input, existingId);
    const updated = await fetchUserAddresses(user.uid);
    setAddresses(updated);
    setSelectedAddressId(savedId);
  };

  const handlePlaceOrder = async () => {
    if (!user || !selectedAddress || items.length === 0 || placing) return;
    setError('');
    setPlacing(true);
    try {
      const order = await placeCodOrder({
        userId: user.uid,
        customerName: profile?.displayName || user.displayName || selectedAddress.recipientName,
        customerEmail: user.email ?? '',
        addressId: selectedAddress.id,
        cartItems: items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
      });
      clearLocalState();
      await refreshStore();
      navigate(`/orders/${order.id}?placed=1`, { replace: true });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Order placement failed. Please verify stock and try again.',
      );
    } finally {
      setPlacing(false);
    }
  };

  if (!authReady || !user) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center text-sm text-[#575752]">
        Checking your session...
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center">
        <h1 className="font-display text-3xl text-[#171717] mb-3">Your bag is empty</h1>
        <p className="text-sm text-[#575752] mb-6">Add products before checking out.</p>
        <Link to="/shop" className="inline-block px-6 py-2.5 bg-[#171717] text-white text-sm">
          Explore shop
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
      <div className="pb-6 border-b border-[#E4E4E0] mb-10">
        <h1 className="font-display text-4xl font-medium text-[#171717]">Checkout</h1>
        <p className="text-sm text-[#575752] mt-1.5">
          Cash on Delivery · Verified prices and delivery zones calculated inside a secure transaction.
        </p>
      </div>

      {error && (
        <div className="mb-8 px-4 py-3 bg-red-50 border border-red-200 text-sm text-red-800">
          {error}
        </div>
      )}

      <div className="grid lg:grid-cols-12 gap-12 items-start">
        {/* Left: Delivery Address & Payment Method */}
        <div className="lg:col-span-7 space-y-10">
          <section>
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-2xl text-[#171717]">1. Bangladesh delivery address</h2>
              <button
                type="button"
                onClick={() => setModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#171717] text-xs font-medium text-[#171717] hover:bg-[#171717] hover:text-white transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add address</span>
              </button>
            </div>

            {loadingAddr ? (
              <div className="h-28 bg-[#E4E4E0] animate-pulse" />
            ) : addresses.length === 0 ? (
              <div className="border border-[#E4E4E0] bg-white p-6">
                <p className="text-sm text-[#575752] mb-4">
                  Save your first Bangladesh delivery address to see the exact delivery charge.
                </p>
                <button
                  type="button"
                  onClick={() => setModalOpen(true)}
                  className="px-5 py-2.5 bg-[#171717] text-white text-sm font-medium"
                >
                  Add delivery address
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {addresses.map((addr) => {
                  const selected = addr.id === selectedAddressId;
                  return (
                    <label
                      key={addr.id}
                      className={`block border p-5 cursor-pointer transition-colors bg-white ${
                        selected ? 'border-[#171717]' : 'border-[#E4E4E0] hover:border-[#171717]/50'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <input
                          type="radio"
                          name="delivery-address"
                          checked={selected}
                          onChange={() => setSelectedAddressId(addr.id)}
                          className="mt-1 accent-[#171717]"
                        />
                        <div className="flex-1 text-sm">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="font-semibold text-[#171717]">{addr.label}</span>
                            {addr.isDefault && (
                              <span className="text-xs text-[#575752]">· Default</span>
                            )}
                          </div>
                          <p className="text-[#171717]">
                            {addr.recipientName}{' '}
                            <span className="font-mono-num text-[#575752]">({addr.phone})</span>
                          </p>
                          <p className="text-[#575752] mt-0.5">{addr.fullAddress}</p>
                          <p className="text-xs text-[#575752] mt-0.5">
                            {addr.area}, {addr.district}, {addr.division}
                          </p>
                          {addr.deliveryNote && (
                            <p className="text-xs text-[#575752] mt-1">Note: {addr.deliveryNote}</p>
                          )}
                        </div>
                      </div>
                    </label>
                  );
                })}
              </div>
            )}
          </section>

          <section className="pt-8 border-t border-[#E4E4E0]">
            <h2 className="font-display text-2xl text-[#171717] mb-3">2. Payment method</h2>
            <div className="border border-[#171717] bg-white p-5">
              <p className="text-sm font-semibold text-[#171717]">Cash on Delivery (COD)</p>
              <p className="text-xs text-[#575752] mt-1 leading-relaxed">
                Pay in BDT cash directly to the delivery courier when your parcel arrives. Online
                gateway payments are planned in sandbox mode for a future release.
              </p>
            </div>
          </section>
        </div>

        {/* Right: Order Summary */}
        <aside className="lg:col-span-5 border border-[#E4E4E0] bg-white p-6 lg:sticky lg:top-24">
          <h2 className="font-display text-2xl text-[#171717] mb-5">Order summary</h2>

          <ul className="divide-y divide-[#E4E4E0] max-h-64 overflow-y-auto mb-5">
            {items.map((item) => (
              <li key={item.productId} className="py-3 flex justify-between gap-3 text-sm">
                <div className="min-w-0">
                  <p className="text-[#171717] font-medium truncate">{item.product.title}</p>
                  <p className="text-xs text-[#575752] tabular-nums">Qty {item.quantity}</p>
                </div>
                <span className="font-mono-num text-[#171717] shrink-0">
                  {formatBDT(item.lineTotal)}
                </span>
              </li>
            ))}
          </ul>

          <dl className="space-y-3 text-sm border-y border-[#E4E4E0] py-4 mb-5">
            <div className="flex justify-between">
              <dt className="text-[#575752]">Product subtotal</dt>
              <dd className="font-mono-num text-[#171717]">{formatBDT(subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[#575752]">
                Delivery ({selectedAddress ? deliveryPreview.zoneLabel : 'Select address'})
              </dt>
              <dd className="font-mono-num text-[#171717]">
                {selectedAddress ? formatBDT(deliveryPreview.deliveryCharge) : '—'}
              </dd>
            </div>
            <div className="flex justify-between pt-2 border-t border-[#E4E4E0] text-base font-semibold">
              <dt className="text-[#171717]">Total payable (COD)</dt>
              <dd className="font-mono-num text-[#171717]">
                {selectedAddress ? formatBDT(grandTotal) : formatBDT(subtotal)}
              </dd>
            </div>
          </dl>

          <button
            type="button"
            disabled={!selectedAddress || placing}
            onClick={handlePlaceOrder}
            className="w-full h-12 bg-[#171717] text-white text-sm font-medium hover:bg-[#2a2a28] transition-colors disabled:opacity-50"
          >
            {placing ? 'Placing order...' : 'Place Cash on Delivery order'}
          </button>

          <p className="text-xs text-[#575752] mt-4 leading-relaxed">
            Stock is verified and deducted atomically when your order is placed. Free delivery
            applies automatically when product subtotal is{' '}
            {formatBDT(deliverySettings.freeDeliveryThreshold)} or higher.
          </p>
        </aside>
      </div>

      <AddressFormModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSave={handleSaveAddress}
      />
    </div>
  );
}
