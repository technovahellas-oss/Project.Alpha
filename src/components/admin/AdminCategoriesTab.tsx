import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { deleteCategoryAdmin, saveCategoryAdmin } from '../../services/storeService.ts';
import type { Category } from '../../types/ecommerce.ts';

interface Props {
  categories: Category[];
  onRefresh: () => Promise<void>;
}

export function AdminCategoriesTab({ categories, onRefresh }: Props) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [displayOrder, setDisplayOrder] = useState(1);
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setDescription('');
    setImageUrl('');
    setDisplayOrder(categories.length + 1);
    setIsActive(true);
  };

  const handleEdit = (c: Category) => {
    setEditingId(c.id);
    setName(c.name);
    setDescription(c.description);
    setImageUrl(c.imageUrl);
    setDisplayOrder(c.displayOrder);
    setIsActive(c.isActive);
    setError('');
    setNotice('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');
    try {
      await saveCategoryAdmin(
        { name, description, imageUrl, displayOrder: Number(displayOrder), isActive },
        editingId ?? undefined,
      );
      await onRefresh();
      setNotice(editingId ? 'Category updated.' : 'Category created.');
      resetForm();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save category.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    setError('');
    setNotice('');
    try {
      await deleteCategoryAdmin(id);
      await onRefresh();
      setNotice('Category deleted.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete category.');
    }
  };

  return (
    <div className="grid lg:grid-cols-12 gap-8 items-start">
      <form
        onSubmit={handleSubmit}
        className="lg:col-span-5 border border-[#E4E4E0] bg-white p-6 space-y-4"
      >
        <h2 className="font-display text-2xl text-[#171717]">
          {editingId ? 'Edit category' : 'Add category'}
        </h2>
        {notice && <p className="text-xs text-[#1E3A34]">{notice}</p>}
        {error && <p className="text-xs text-red-700">{error}</p>}

        <div>
          <label className="block text-xs text-[#575752] mb-1">Category name</label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full h-10 px-3 border border-[#E4E4E0] text-sm"
          />
        </div>
        <div>
          <label className="block text-xs text-[#575752] mb-1">Description</label>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full px-3 py-2 border border-[#E4E4E0] text-sm"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs text-[#575752] mb-1">Display order</label>
            <input
              type="number"
              min={0}
              max={999}
              value={displayOrder}
              onChange={(e) => setDisplayOrder(Number(e.target.value))}
              className="w-full h-10 px-3 border border-[#E4E4E0] text-sm font-mono-num"
            />
          </div>
          <label className="flex items-center gap-2 text-sm pt-5 cursor-pointer">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="accent-[#171717]"
            />
            <span>Active</span>
          </label>
        </div>
        <div>
          <label className="block text-xs text-[#575752] mb-1">Image URL (optional)</label>
          <input
            type="text"
            value={imageUrl}
            onChange={(e) => setImageUrl(e.target.value)}
            className="w-full h-10 px-3 border border-[#E4E4E0] text-sm"
          />
        </div>
        <div className="flex items-center gap-3">
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2 bg-[#171717] text-white text-xs font-medium disabled:opacity-50"
          >
            {saving ? 'Saving...' : editingId ? 'Update category' : 'Create category'}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="text-xs text-[#575752] hover:text-[#171717]"
            >
              Cancel
            </button>
          )}
        </div>
      </form>

      <div className="lg:col-span-7 border border-[#E4E4E0] bg-white divide-y divide-[#E4E4E0]">
        {categories.map((cat) => (
          <div key={cat.id} className="p-5 flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-[#171717]">
                {cat.name}{' '}
                <span className="text-xs font-normal text-[#575752]">
                  · Order {cat.displayOrder} · {cat.isActive ? 'Active' : 'Hidden'}
                </span>
              </p>
              <p className="text-xs text-[#575752] mt-0.5">{cat.description}</p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => handleEdit(cat)}
                className="px-3 py-1.5 text-xs border border-[#E4E4E0] hover:border-[#171717]"
              >
                Edit
              </button>
              <button
                type="button"
                onClick={() => void handleDelete(cat.id)}
                aria-label={`Delete ${cat.name}`}
                className="p-1.5 text-[#575752] hover:text-red-700"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
        {categories.length === 0 && (
          <p className="p-8 text-center text-sm text-[#575752]">No categories created yet.</p>
        )}
      </div>
    </div>
  );
}
