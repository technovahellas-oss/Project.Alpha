import { useEffect, useMemo, useState } from 'react';
import { X } from 'lucide-react';
import { BANGLADESH_LOCATIONS } from '../lib/bangladesh.ts';
import { validateAddressInput } from '../lib/validation.ts';
import type { Address, AddressInput } from '../types/ecommerce.ts';

interface AddressFormModalProps {
  open: boolean;
  editingAddress?: Address | null;
  onClose: () => void;
  onSave: (input: AddressInput, existingId?: string) => Promise<void>;
}

const EMPTY_FORM: AddressInput = {
  label: 'Home',
  recipientName: '',
  phone: '',
  division: 'Dhaka',
  district: 'Dhaka',
  area: 'Dhanmondi',
  fullAddress: '',
  deliveryNote: '',
  isDefault: true,
};

export function AddressFormModal({
  open,
  editingAddress,
  onClose,
  onSave,
}: AddressFormModalProps) {
  const [form, setForm] = useState<AddressInput>(EMPTY_FORM);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [submitError, setSubmitError] = useState('');

  useEffect(() => {
    if (!open) return;
    if (editingAddress) {
      setForm({
        label: editingAddress.label,
        recipientName: editingAddress.recipientName,
        phone: editingAddress.phone,
        division: editingAddress.division,
        district: editingAddress.district,
        area: editingAddress.area,
        fullAddress: editingAddress.fullAddress,
        deliveryNote: editingAddress.deliveryNote,
        isDefault: editingAddress.isDefault,
      });
    } else {
      setForm(EMPTY_FORM);
    }
    setErrors({});
    setSubmitError('');
  }, [open, editingAddress]);

  const divisions = useMemo(() => Object.keys(BANGLADESH_LOCATIONS), []);
  const districts = useMemo(
    () => Object.keys(BANGLADESH_LOCATIONS[form.division] ?? {}),
    [form.division],
  );
  const areas = useMemo(
    () => BANGLADESH_LOCATIONS[form.division]?.[form.district] ?? [],
    [form.division, form.district],
  );

  if (!open) return null;

  const handleDivisionChange = (division: string) => {
    const nextDistricts = Object.keys(BANGLADESH_LOCATIONS[division] ?? {});
    const nextDistrict = nextDistricts[0] ?? '';
    const nextAreas = BANGLADESH_LOCATIONS[division]?.[nextDistrict] ?? [];
    setForm((prev) => ({
      ...prev,
      division,
      district: nextDistrict,
      area: nextAreas[0] ?? '',
    }));
  };

  const handleDistrictChange = (district: string) => {
    const nextAreas = BANGLADESH_LOCATIONS[form.division]?.[district] ?? [];
    setForm((prev) => ({
      ...prev,
      district,
      area: nextAreas[0] ?? '',
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationErrors = validateAddressInput(form);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setErrors({});
    setSubmitError('');
    setSaving(true);
    try {
      await onSave(form, editingAddress?.id);
      onClose();
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Failed to save address.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label={editingAddress ? 'Edit delivery address' : 'Add delivery address'}>
      <button
        type="button"
        className="fixed inset-0 bg-black/40"
        onClick={onClose}
        aria-label="Close address form"
      />
      <div className="relative z-10 w-full max-w-xl bg-white border border-[#E4E4E0] max-h-[90vh] overflow-y-auto p-6 md:p-8">
        <div className="flex items-center justify-between mb-6 pb-4 border-b border-[#E4E4E0]">
          <h2 className="font-display text-2xl text-[#171717]">
            {editingAddress ? 'Edit Bangladesh address' : 'Add Bangladesh address'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="w-10 h-10 flex items-center justify-center hover:bg-[#F2F2EF]"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {submitError && (
          <div className="mb-4 px-4 py-3 bg-red-50 border border-red-200 text-xs text-red-800">
            {submitError}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#575752] mb-1.5">Address label</label>
            <div className="flex flex-wrap gap-2 mb-2">
              {['Home', 'Office'].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setForm((p) => ({ ...p, label: preset }))}
                  className={`px-3.5 py-1.5 text-xs border transition-colors ${
                    form.label === preset
                      ? 'bg-[#171717] text-white border-[#171717]'
                      : 'bg-white text-[#171717] border-[#E4E4E0] hover:border-[#171717]'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
            <input
              type="text"
              value={form.label}
              onChange={(e) => setForm((p) => ({ ...p, label: e.target.value }))}
              placeholder="Home, Office, or custom label"
              maxLength={30}
              className="w-full h-11 px-3.5 border border-[#E4E4E0] text-sm bg-white"
            />
            {errors.label && <p className="text-xs text-red-700 mt-1">{errors.label}</p>}
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#575752] mb-1.5">
                Recipient full name
              </label>
              <input
                type="text"
                value={form.recipientName}
                onChange={(e) => setForm((p) => ({ ...p, recipientName: e.target.value }))}
                maxLength={80}
                className="w-full h-11 px-3.5 border border-[#E4E4E0] text-sm bg-white"
              />
              {errors.recipientName && (
                <p className="text-xs text-red-700 mt-1">{errors.recipientName}</p>
              )}
            </div>
            <div>
              <label className="block text-xs font-medium text-[#575752] mb-1.5">
                Mobile number (01XXXXXXXXX)
              </label>
              <input
                type="tel"
                value={form.phone}
                onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value.replace(/[^0-9]/g, '') }))}
                placeholder="01712345678"
                maxLength={11}
                className="w-full h-11 px-3.5 border border-[#E4E4E0] text-sm font-mono-num bg-white"
              />
              {errors.phone && <p className="text-xs text-red-700 mt-1">{errors.phone}</p>}
            </div>
          </div>

          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#575752] mb-1.5">Division</label>
              <select
                value={form.division}
                onChange={(e) => handleDivisionChange(e.target.value)}
                className="w-full h-11 px-3 border border-[#E4E4E0] text-sm bg-white"
              >
                {divisions.map((div) => (
                  <option key={div} value={div}>
                    {div}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#575752] mb-1.5">District</label>
              <select
                value={form.district}
                onChange={(e) => handleDistrictChange(e.target.value)}
                className="w-full h-11 px-3 border border-[#E4E4E0] text-sm bg-white"
              >
                {districts.map((dist) => (
                  <option key={dist} value={dist}>
                    {dist}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#575752] mb-1.5">Area / Thana</label>
              <select
                value={form.area}
                onChange={(e) => setForm((p) => ({ ...p, area: e.target.value }))}
                className="w-full h-11 px-3 border border-[#E4E4E0] text-sm bg-white"
              >
                {areas.map((area) => (
                  <option key={area} value={area}>
                    {area}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#575752] mb-1.5">Full address</label>
            <textarea
              value={form.fullAddress}
              onChange={(e) => setForm((p) => ({ ...p, fullAddress: e.target.value }))}
              rows={2}
              maxLength={300}
              placeholder="House / Flat, Road, Block, nearby landmark"
              className="w-full px-3.5 py-2.5 border border-[#E4E4E0] text-sm bg-white"
            />
            {errors.fullAddress && <p className="text-xs text-red-700 mt-1">{errors.fullAddress}</p>}
          </div>

          <div>
            <label className="block text-xs font-medium text-[#575752] mb-1.5">
              Delivery note (optional)
            </label>
            <input
              type="text"
              value={form.deliveryNote}
              onChange={(e) => setForm((p) => ({ ...p, deliveryNote: e.target.value }))}
              maxLength={200}
              placeholder="e.g., Call before arriving"
              className="w-full h-11 px-3.5 border border-[#E4E4E0] text-sm bg-white"
            />
          </div>

          <label className="flex items-center gap-2.5 text-sm text-[#171717] cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={form.isDefault}
              onChange={(e) => setForm((p) => ({ ...p, isDefault: e.target.checked }))}
              className="w-4 h-4 accent-[#171717]"
            />
            <span>Set as my default delivery address</span>
          </label>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#E4E4E0]">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 text-sm text-[#575752] hover:text-[#171717]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 bg-[#171717] text-white text-sm font-medium hover:bg-[#2a2a28] disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save address'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
