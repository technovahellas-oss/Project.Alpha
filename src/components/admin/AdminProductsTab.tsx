import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { formatBDT } from '../../lib/validation.ts';
import {
  deleteProductAdmin,
  saveProductAdmin,
  updateProductStockAdmin,
} from '../../services/storeService.ts';
import type { Category, Product } from '../../types/ecommerce.ts';

interface Props {
  products: Product[];
  categories: Category[];
  onRefresh: () => Promise<void>;
}

const EMPTY_FORM = {
  title: '',
  sku: '',
  categoryId: '',
  description: '',
  price: 1000,
  stock: 10,
  imageUrl: '',
  featured: false,
  isActive: true,
};

export function AdminProductsTab({ products, categories, onRefresh }: Props) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [stockDrafts, setStockDrafts] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const openCreate = () => {
    setEditingId(null);
    setForm({ ...EMPTY_FORM, categoryId: categories[0]?.id ?? '' });
    setError('');
    setFormOpen(true);
  };

  const openEdit = (p: Product) => {
    setEditingId(p.id);
    setForm({
      title: p.title,
      sku: p.sku,
      categoryId: p.categoryId,
      description: p.description,
      price: p.price,
      stock: p.stock,
      imageUrl: p.imageUrl,
      featured: p.featured,
      isActive: p.isActive,
    });
    setError('');
    setFormOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cat = categories.find((c) => c.id === form.categoryId);
    if (!cat) {
      setError('Please create or select a category first.');
      return;
    }
    setSaving(true);
    setError('');
    setNotice('');
    try {
      await saveProductAdmin(
        {
          title: form.title,
          sku: form.sku,
          categoryId: cat.id,
          categoryName: cat.name,
          description: form.description,
          price: Number(form.price),
          stock: Number(form.stock),
          imageUrl: form.imageUrl,
          featured: form.featured,
          isActive: form.isActive,
        },
        editingId ?? undefined,
      );
      await onRefresh();
      setFormOpen(false);
      setNotice(editingId ? 'Product updated.' : 'Product created.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save product.');
    } finally {
      setSaving(false);
    }
  };

  const handleQuickStock = async (productId: string, current: number) => {
    const raw = stockDrafts[productId];
    const next = raw !== undefined ? Number(raw) : current;
    setError('');
    setNotice('');
    try {
      await updateProductStockAdmin(productId, next);
      await onRefresh();
      setStockDrafts((prev) => {
        const copy = { ...prev };
        delete copy[productId];
        return copy;
      });
      setNotice('Stock updated.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update stock.');
    }
  };

  const handleDelete = async (productId: string) => {
    setError('');
    setNotice('');
    try {
      await deleteProductAdmin(productId);
      await onRefresh();
      setNotice('Product deleted.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete product.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl text-[#171717]">Products & inventory</h2>
          <p className="text-xs text-[#575752]">Manage catalog items, pricing in BDT, and live stock counts.</p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          disabled={categories.length === 0}
          className="px-5 py-2.5 bg-[#171717] text-white text-xs font-medium hover:bg-[#2a2a28] disabled:opacity-40"
        >
          Add product
        </button>
      </div>

      {notice && <p className="text-xs text-[#1E3A34] bg-[#F3F6F5] border border-[#1E3A34]/30 px-4 py-2.5">{notice}</p>}
      {error && <p className="text-xs text-red-800 bg-red-50 border border-red-200 px-4 py-2.5">{error}</p>}

      {formOpen && (
        <form onSubmit={handleSubmit} className="border border-[#171717] bg-white p-6 space-y-4">
          <h3 className="text-sm font-semibold text-[#171717]">
            {editingId ? 'Edit product' : 'New product'}
          </h3>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs text-[#575752] mb-1">Title</label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                className="w-full h-10 px-3 border border-[#E4E4E0] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-[#575752] mb-1">SKU</label>
              <input
                type="text"
                required
                value={form.sku}
                onChange={(e) => setForm((p) => ({ ...p, sku: e.target.value }))}
                className="w-full h-10 px-3 border border-[#E4E4E0] text-sm font-mono-num"
              />
            </div>
            <div>
              <label className="block text-xs text-[#575752] mb-1">Category</label>
              <select
                value={form.categoryId}
                onChange={(e) => setForm((p) => ({ ...p, categoryId: e.target.value }))}
                className="w-full h-10 px-3 border border-[#E4E4E0] text-sm bg-white"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-[#575752] mb-1">Price (BDT ৳)</label>
              <input
                type="number"
                required
                min={1}
                value={form.price}
                onChange={(e) => setForm((p) => ({ ...p, price: Number(e.target.value) }))}
                className="w-full h-10 px-3 border border-[#E4E4E0] text-sm font-mono-num"
              />
            </div>
            <div>
              <label className="block text-xs text-[#575752] mb-1">Stock</label>
              <input
                type="number"
                required
                min={0}
                value={form.stock}
                onChange={(e) => setForm((p) => ({ ...p, stock: Number(e.target.value) }))}
                className="w-full h-10 px-3 border border-[#E4E4E0] text-sm font-mono-num"
              />
            </div>
            <div>
              <label className="block text-xs text-[#575752] mb-1">Image URL (optional)</label>
              <input
                type="text"
                value={form.imageUrl}
                onChange={(e) => setForm((p) => ({ ...p, imageUrl: e.target.value }))}
                placeholder="https://... or leave blank"
                className="w-full h-10 px-3 border border-[#E4E4E0] text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-[#575752] mb-1">Description</label>
            <textarea
              required
              minLength={10}
              rows={3}
              value={form.description}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              className="w-full px-3 py-2 border border-[#E4E4E0] text-sm"
            />
          </div>

          <div className="flex flex-wrap gap-6 text-sm">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.featured}
                onChange={(e) => setForm((p) => ({ ...p, featured: e.target.checked }))}
                className="accent-[#171717]"
              />
              <span>Featured on homepage</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(e) => setForm((p) => ({ ...p, isActive: e.target.checked }))}
                className="accent-[#171717]"
              />
              <span>Active (visible to customers)</span>
            </label>
          </div>

          <div className="flex items-center gap-3 pt-2">
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 bg-[#171717] text-white text-xs font-medium disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save product'}
            </button>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="px-4 py-2 text-xs text-[#575752] hover:text-[#171717]"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="border border-[#E4E4E0] bg-white overflow-x-auto">
        <table className="w-full text-left text-sm min-w-[720px]">
          <thead className="border-b border-[#E4E4E0] bg-[#FAFAFA] text-xs text-[#575752]">
            <tr>
              <th className="py-3 px-4 font-medium">Product</th>
              <th className="py-3 px-4 font-medium">Category</th>
              <th className="py-3 px-4 font-medium text-right">Price</th>
              <th className="py-3 px-4 font-medium">Stock</th>
              <th className="py-3 px-4 font-medium">Status</th>
              <th className="py-3 px-4 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E4E4E0]">
            {products.map((p) => (
              <tr key={p.id}>
                <td className="py-3 px-4">
                  <p className="font-medium text-[#171717]">{p.title}</p>
                  <p className="font-mono-num text-xs text-[#575752]">{p.sku}</p>
                </td>
                <td className="py-3 px-4 text-xs text-[#575752]">{p.categoryName}</td>
                <td className="py-3 px-4 text-right font-mono-num">{formatBDT(p.price)}</td>
                <td className="py-3 px-4">
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={0}
                      value={stockDrafts[p.id] ?? String(p.stock)}
                      onChange={(e) =>
                        setStockDrafts((prev) => ({ ...prev, [p.id]: e.target.value }))
                      }
                      aria-label={`Stock count for ${p.title}`}
                      className="w-16 h-8 px-2 border border-[#E4E4E0] font-mono-num text-xs"
                    />
                    {stockDrafts[p.id] !== undefined &&
                      Number(stockDrafts[p.id]) !== p.stock && (
                        <button
                          type="button"
                          onClick={() => void handleQuickStock(p.id, p.stock)}
                          className="px-2.5 h-8 bg-[#171717] text-white text-xs"
                        >
                          Save
                        </button>
                      )}
                  </div>
                </td>
                <td className="py-3 px-4 text-xs text-[#575752]">
                  {p.isActive ? 'Active' : 'Hidden'}
                  {p.featured ? ' · Featured' : ''}
                </td>
                <td className="py-3 px-4">
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => openEdit(p)}
                      className="px-3 py-1.5 text-xs border border-[#E4E4E0] hover:border-[#171717]"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDelete(p.id)}
                      aria-label={`Delete ${p.title}`}
                      className="p-1.5 text-[#575752] hover:text-red-700"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {products.length === 0 && (
              <tr>
                <td colSpan={6} className="py-10 px-4 text-center text-sm text-[#575752]">
                  No products yet. Use "Seed starter catalog" in Overview or add products manually.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
