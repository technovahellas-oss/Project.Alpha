import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, Trash2 } from 'lucide-react';
import { AddressFormModal } from '../components/AddressFormModal.tsx';
import { useAuth } from '../contexts/AuthContext.tsx';
import {
  deleteUserAddress,
  fetchUserAddresses,
  saveUserAddress,
  updateOwnProfile,
} from '../services/storeService.ts';
import type { Address, AddressInput } from '../types/ecommerce.ts';

export function AccountPage() {
  const { user, profile, authReady, isAdmin, logout, refreshProfile } = useAuth();
  const navigate = useNavigate();

  const [displayName, setDisplayName] = useState('');
  const [phone, setPhone] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState('');
  const [profileErr, setProfileErr] = useState('');

  const [addresses, setAddresses] = useState<Address[]>([]);
  const [loadingAddr, setLoadingAddr] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Address | null>(null);

  useEffect(() => {
    if (authReady && !user) {
      navigate('/login?next=/account', { replace: true });
    }
  }, [authReady, user, navigate]);

  useEffect(() => {
    if (profile) {
      setDisplayName(profile.displayName);
      setPhone(profile.phone);
    }
  }, [profile]);

  useEffect(() => {
    if (!user) return;
    let active = true;
    const load = async () => {
      setLoadingAddr(true);
      try {
        const list = await fetchUserAddresses(user.uid);
        if (active) setAddresses(list);
      } finally {
        if (active) setLoadingAddr(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [user]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSavingProfile(true);
    setProfileMsg('');
    setProfileErr('');
    try {
      await updateOwnProfile(user.uid, displayName, phone);
      await refreshProfile();
      setProfileMsg('Profile saved.');
    } catch (err) {
      setProfileErr(err instanceof Error ? err.message : 'Failed to update profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSaveAddress = async (input: AddressInput, existingId?: string) => {
    if (!user) return;
    await saveUserAddress(user.uid, input, existingId);
    setAddresses(await fetchUserAddresses(user.uid));
  };

  const handleDeleteAddress = async (addressId: string) => {
    if (!user) return;
    await deleteUserAddress(user.uid, addressId);
    setAddresses(await fetchUserAddresses(user.uid));
  };

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  if (!authReady || !user) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center text-sm text-[#575752]">
        Loading account...
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
      <div className="pb-6 border-b border-[#E4E4E0] mb-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl font-medium text-[#171717]">My account</h1>
          <p className="text-sm text-[#575752] mt-1">
            {user.email} · Role: {isAdmin ? 'ADMIN' : profile?.role ?? 'CUSTOMER'}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link
            to="/orders"
            className="px-4 py-2 border border-[#E4E4E0] text-xs font-medium text-[#171717] hover:border-[#171717]"
          >
            Order history
          </Link>
          {isAdmin && (
            <Link
              to="/admin"
              className="px-4 py-2 bg-[#171717] text-white text-xs font-medium hover:bg-[#2a2a28]"
            >
              Admin Dashboard
            </Link>
          )}
          <button
            type="button"
            onClick={handleLogout}
            className="px-4 py-2 text-xs font-medium text-[#575752] hover:text-red-700"
          >
            Sign out
          </button>
        </div>
      </div>

      <div className="grid md:grid-cols-12 gap-10">
        {/* Profile Form */}
        <section className="md:col-span-5">
          <h2 className="font-display text-2xl text-[#171717] mb-5">Profile details</h2>
          <form onSubmit={handleSaveProfile} className="border border-[#E4E4E0] bg-white p-6 space-y-4">
            <div>
              <label className="block text-xs font-medium text-[#575752] mb-1.5">Full name</label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                maxLength={80}
                required
                className="w-full h-11 px-3.5 border border-[#E4E4E0] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#575752] mb-1.5">
                Bangladesh mobile (optional)
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/[^0-9]/g, ''))}
                maxLength={11}
                placeholder="01712345678"
                className="w-full h-11 px-3.5 border border-[#E4E4E0] text-sm font-mono-num"
              />
            </div>
            {profileMsg && <p className="text-xs text-[#1E3A34]">{profileMsg}</p>}
            {profileErr && <p className="text-xs text-red-700">{profileErr}</p>}
            <button
              type="submit"
              disabled={savingProfile}
              className="w-full py-2.5 bg-[#171717] text-white text-sm font-medium hover:bg-[#2a2a28] disabled:opacity-50"
            >
              {savingProfile ? 'Saving...' : 'Save profile'}
            </button>
          </form>
        </section>

        {/* Multiple Saved Bangladesh Addresses */}
        <section className="md:col-span-7">
          <div className="flex items-center justify-between mb-5">
            <h2 className="font-display text-2xl text-[#171717]">Saved addresses</h2>
            <button
              type="button"
              onClick={() => {
                setEditing(null);
                setModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#171717] text-xs font-medium text-[#171717] hover:bg-[#171717] hover:text-white transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add address</span>
            </button>
          </div>

          {loadingAddr ? (
            <div className="h-32 bg-[#E4E4E0] animate-pulse" />
          ) : addresses.length === 0 ? (
            <div className="border border-[#E4E4E0] bg-white p-8 text-center">
              <p className="text-sm text-[#575752] mb-4">
                No saved addresses yet. Save Home, Office, or custom Bangladesh delivery addresses.
              </p>
              <button
                type="button"
                onClick={() => {
                  setEditing(null);
                  setModalOpen(true);
                }}
                className="px-5 py-2 bg-[#171717] text-white text-xs font-medium"
              >
                Add first address
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {addresses.map((addr) => (
                <div key={addr.id} className="border border-[#E4E4E0] bg-white p-5">
                  <div className="flex items-start justify-between gap-4">
                    <div className="text-sm">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-semibold text-[#171717]">{addr.label}</span>
                        {addr.isDefault && (
                          <span className="text-xs text-[#1E3A34] font-medium">· Default</span>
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
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setEditing(addr);
                          setModalOpen(true);
                        }}
                        className="px-3 py-1.5 text-xs border border-[#E4E4E0] hover:border-[#171717]"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDeleteAddress(addr.id)}
                        className="p-2 text-[#575752] hover:text-red-700"
                        aria-label={`Delete ${addr.label} address`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <AddressFormModal
        open={modalOpen}
        editingAddress={editing}
        onClose={() => setModalOpen(false)}
        onSave={handleSaveAddress}
      />
    </div>
  );
}
