import { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import {
  deleteDeliveryZoneAdmin,
  saveDeliverySettingsAdmin,
  saveDeliveryZoneAdmin,
} from '../../services/storeService.ts';
import type { DeliverySettings, DeliveryZone } from '../../types/ecommerce.ts';

interface Props {
  settings: DeliverySettings;
  zones: DeliveryZone[];
  onRefresh: () => Promise<void>;
}

export function AdminDeliveryTab({ settings, zones, onRefresh }: Props) {
  const [insideFee, setInsideFee] = useState(settings.insideDhakaFee);
  const [outsideFee, setOutsideFee] = useState(settings.outsideDhakaFee);
  const [threshold, setThreshold] = useState(settings.freeDeliveryThreshold);
  const [savingSettings, setSavingSettings] = useState(false);

  const [division, setDivision] = useState('Dhaka');
  const [district, setDistrict] = useState('Dhaka');
  const [area, setArea] = useState('');
  const [isInsideDhaka, setIsInsideDhaka] = useState(false);
  const [savingZone, setSavingZone] = useState(false);
  const [zoneSearch, setZoneSearch] = useState('');

  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    setInsideFee(settings.insideDhakaFee);
    setOutsideFee(settings.outsideDhakaFee);
    setThreshold(settings.freeDeliveryThreshold);
  }, [settings]);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    setError('');
    setNotice('');
    try {
      await saveDeliverySettingsAdmin({
        insideDhakaFee: Number(insideFee),
        outsideDhakaFee: Number(outsideFee),
        freeDeliveryThreshold: Number(threshold),
      });
      await onRefresh();
      setNotice('Delivery rates saved.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save settings.');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleAddZone = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!area.trim()) return;
    setSavingZone(true);
    setError('');
    setNotice('');
    try {
      await saveDeliveryZoneAdmin({
        division,
        district,
        area,
        isInsideDhaka,
        isActive: true,
      });
      setArea('');
      await onRefresh();
      setNotice('Delivery zone saved.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save delivery zone.');
    } finally {
      setSavingZone(false);
    }
  };

  const toggleZoneClassification = async (zone: DeliveryZone) => {
    setError('');
    setNotice('');
    try {
      await saveDeliveryZoneAdmin(
        {
          division: zone.division,
          district: zone.district,
          area: zone.area,
          isInsideDhaka: !zone.isInsideDhaka,
          isActive: zone.isActive,
        },
        zone.id,
      );
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update zone.');
    }
  };

  const handleDeleteZone = async (zoneId: string) => {
    try {
      await deleteDeliveryZoneAdmin(zoneId);
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete zone.');
    }
  };

  const filteredZones = zones.filter((z) => {
    const q = zoneSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      z.area.toLowerCase().includes(q) ||
      z.district.toLowerCase().includes(q) ||
      z.division.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-8">
      {notice && <p className="text-xs text-[#1E3A34] bg-[#F3F6F5] border border-[#1E3A34]/30 px-4 py-2.5">{notice}</p>}
      {error && <p className="text-xs text-red-800 bg-red-50 border border-red-200 px-4 py-2.5">{error}</p>}

      <form onSubmit={handleSaveSettings} className="border border-[#E4E4E0] bg-white p-6">
        <h2 className="font-display text-2xl text-[#171717] mb-1">Delivery rate settings (BDT)</h2>
        <p className="text-xs text-[#575752] mb-5">
          Free delivery applies to both Inside Dhaka and Outside Dhaka when product subtotal reaches the threshold.
        </p>
        <div className="grid sm:grid-cols-3 gap-4 mb-5">
          <div>
            <label className="block text-xs text-[#575752] mb-1">Inside Dhaka City fee (৳)</label>
            <input
              type="number"
              min={0}
              value={insideFee}
              onChange={(e) => setInsideFee(Number(e.target.value))}
              className="w-full h-10 px-3 border border-[#E4E4E0] font-mono-num text-sm"
            />
          </div>
          <div>
            <label className="block text-xs text-[#575752] mb-1">Outside Dhaka fee (৳)</label>
            <input
              type="number"
              min={0}
              value={outsideFee}
              onChange={(e) => setOutsideFee(Number(e.target.value))}
              className="w-full h-10 px-3 border border-[#E4E4E0] font-mono-num text-sm"
            />
          </div>
          <div>
            <label className="block text-xs text-[#575752] mb-1">Free delivery threshold (৳)</label>
            <input
              type="number"
              min={0}
              value={threshold}
              onChange={(e) => setThreshold(Number(e.target.value))}
              className="w-full h-10 px-3 border border-[#E4E4E0] font-mono-num text-sm"
            />
          </div>
        </div>
        <button
          type="submit"
          disabled={savingSettings}
          className="px-5 py-2.5 bg-[#171717] text-white text-xs font-medium disabled:opacity-50"
        >
          {savingSettings ? 'Saving...' : 'Save delivery settings'}
        </button>
      </form>

      <div className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl text-[#171717]">Delivery zone assignments</h2>
            <p className="text-xs text-[#575752]">
              Only areas marked Inside Dhaka City receive the Inside Dhaka fee. Suburbs like Savar,
              Keraniganj, and Dhamrai remain Outside Dhaka unless explicitly reassigned.
            </p>
          </div>
          <input
            type="search"
            value={zoneSearch}
            onChange={(e) => setZoneSearch(e.target.value)}
            placeholder="Filter areas..."
            className="h-10 px-3 border border-[#E4E4E0] bg-white text-xs w-56"
          />
        </div>

        <form
          onSubmit={handleAddZone}
          className="border border-[#E4E4E0] bg-white p-4 grid sm:grid-cols-5 gap-3 items-end"
        >
          <div>
            <label className="block text-xs text-[#575752] mb-1">Division</label>
            <input
              type="text"
              required
              value={division}
              onChange={(e) => setDivision(e.target.value)}
              className="w-full h-9 px-2.5 border border-[#E4E4E0] text-xs"
            />
          </div>
          <div>
            <label className="block text-xs text-[#575752] mb-1">District</label>
            <input
              type="text"
              required
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
              className="w-full h-9 px-2.5 border border-[#E4E4E0] text-xs"
            />
          </div>
          <div>
            <label className="block text-xs text-[#575752] mb-1">Area / Thana</label>
            <input
              type="text"
              required
              value={area}
              onChange={(e) => setArea(e.target.value)}
              placeholder="e.g., Uttara Sector 10"
              className="w-full h-9 px-2.5 border border-[#E4E4E0] text-xs"
            />
          </div>
          <label className="flex items-center gap-2 text-xs h-9 cursor-pointer">
            <input
              type="checkbox"
              checked={isInsideDhaka}
              onChange={(e) => setIsInsideDhaka(e.target.checked)}
              className="accent-[#171717]"
            />
            <span>Inside Dhaka City</span>
          </label>
          <button
            type="submit"
            disabled={savingZone}
            className="h-9 bg-[#171717] text-white text-xs font-medium"
          >
            Add zone
          </button>
        </form>

        <div className="border border-[#E4E4E0] bg-white overflow-x-auto max-h-96 overflow-y-auto">
          <table className="w-full text-left text-xs min-w-[600px]">
            <thead className="sticky top-0 bg-[#FAFAFA] border-b border-[#E4E4E0] text-[#575752]">
              <tr>
                <th className="py-2.5 px-4 font-medium">Area</th>
                <th className="py-2.5 px-4 font-medium">District / Division</th>
                <th className="py-2.5 px-4 font-medium">Zone classification</th>
                <th className="py-2.5 px-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E4E0]">
              {filteredZones.map((zone) => (
                <tr key={zone.id}>
                  <td className="py-2.5 px-4 font-medium text-[#171717]">{zone.area}</td>
                  <td className="py-2.5 px-4 text-[#575752]">
                    {zone.district}, {zone.division}
                  </td>
                  <td className="py-2.5 px-4">
                    {zone.isInsideDhaka ? 'Inside Dhaka City' : 'Outside Dhaka'}
                  </td>
                  <td className="py-2.5 px-4">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => void toggleZoneClassification(zone)}
                        className="px-2.5 py-1 border border-[#E4E4E0] hover:border-[#171717]"
                      >
                        Switch zone
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDeleteZone(zone.id)}
                        aria-label={`Delete zone ${zone.area}`}
                        className="p-1 text-[#575752] hover:text-red-700"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filteredZones.length === 0 && (
                <tr>
                  <td colSpan={4} className="py-8 text-center text-[#575752]">
                    No delivery zones configured yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
