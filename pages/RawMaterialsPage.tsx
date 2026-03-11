import React, { useState, useMemo, useEffect } from 'react';
import { Button } from '../components/Button';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import type { RawMaterial as RawMaterialType } from '../types';

// ✅ keep named export for compatibility (if anything imports RawMaterial from this page)
export type RawMaterial = RawMaterialType;

const RawMaterialModal = ({
  isOpen,
  onClose,
  onSave,
  initialData,
  categories,
  units
}: {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: RawMaterial) => void;
  initialData?: RawMaterial;
  categories: string[];
  units: string[];
}) => {
  const [formData, setFormData] = useState<Partial<RawMaterial>>({
    name: '',
    unit: '',
    category: '',
    minStock: 0,
    costPerUnit: 0
  });

  React.useEffect(() => {
    if (!isOpen) return;

    if (initialData) {
      setFormData({
        ...initialData,
        // ensure numbers
        minStock: Number(initialData.minStock ?? 0),
        costPerUnit: Number(initialData.costPerUnit ?? 0)
      });
    } else {
      setFormData({
        name: '',
        unit: '',
        category: '',
        minStock: 0,
        costPerUnit: 0
      });
    }
  }, [isOpen, initialData]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    onSave({
      ...(initialData as any),
      ...formData,
      id: initialData?.id || `RM-${Date.now()}`,
      // keep/initialize stocks
      currentStock: initialData?.currentStock ?? 0,
      minStock: Number(formData.minStock ?? 0),
      costPerUnit: Number(formData.costPerUnit ?? 0)
    } as RawMaterial);

    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-fade-in">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-3xl overflow-hidden">
        <div className="flex justify-between items-center p-6 border-b border-gray-100 bg-gray-50">
          <h3 className="font-bold text-gray-900 text-lg">{initialData ? 'Edit Bahan Baku' : 'Tambah Bahan Baku'}</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-8 space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Nama Bahan</label>
            <input
              required
              type="text"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500 text-sm"
              value={formData.name ?? ''}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="Contoh: Tepung Terigu"
            />
          </div>

          <div className="grid grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Kategori</label>
              <div className="relative">
                <input
                  type="text"
                  list="category-list"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500 text-sm"
                  value={formData.category ?? ''}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  placeholder="Pilih atau ketik kategori"
                />
                <datalist id="category-list">
                  {categories.map((cat) => (
                    <option key={cat} value={cat} />
                  ))}
                </datalist>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Satuan</label>
              <select
                className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white text-sm focus:ring-indigo-500 focus:border-indigo-500"
                value={formData.unit ?? ''}
                onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                required
              >
                <option value="" disabled>
                  Pilih satuan
                </option>
                <option value="kg">Kilogram (kg)</option>
                <option value="gram">Gram (gr)</option>
                <option value="liter">Liter (l)</option>
                <option value="ml">Milliliter (ml)</option>
                <option value="pcs">Pieces (pcs)</option>
                <option value="butir">Butir</option>
                <option value="porsi">Porsi</option>
              </select>
            </div>
          </div>

          {/* ✅ Minimum Stok + Harga Beli per Unit */}
          <div className="grid grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Minimum Stok</label>
              <input
                type="number"
                min="0"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500 text-sm"
                value={Number(formData.minStock ?? 0)}
                onChange={(e) => setFormData({ ...formData, minStock: Number(e.target.value) })}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Harga Beli per Unit</label>
              <div className="relative">
                <span className="absolute left-4 top-2 text-gray-500 text-sm">Rp</span>
                <input
                  type="number"
                  min="0"
                  className="w-full pl-10 px-4 py-2 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500 text-sm"
                  value={Number(formData.costPerUnit ?? 0)}
                  onChange={(e) => setFormData({ ...formData, costPerUnit: Number(e.target.value) })}
                />
              </div>
            </div>
          </div>

          <div className="bg-blue-50 border border-blue-100 text-blue-800 text-xs rounded-lg p-3">
            Stok awal akan dihitung 0. Gunakan fitur <b>Stock Opname</b> atau <b>Stok Masuk</b> untuk menambah jumlah stok.
          </div>

          <div className="pt-6 flex justify-end gap-3 border-t border-gray-100">
            <Button variant="secondary" type="button" onClick={onClose} className="px-6">
              Batal
            </Button>
            <Button type="submit" className="px-6">
              Simpan
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

export const RawMaterialsPage = () => {
  const { activeBusiness } = useAuth();

  const [materials, setMaterials] = useState<RawMaterial[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<RawMaterial | undefined>(undefined);

  // ✅ load from centralized api (mock data stays only in mockSupabase.ts)
  useEffect(() => {
    let mounted = true;

    const run = async () => {
      if (!activeBusiness) {
        if (mounted) setMaterials([]);
        return;
      }

      const res = await api.rawMaterials.list({ businessId: activeBusiness.id });
      if (mounted) setMaterials(res.data ?? []);
    };

    run();
    return () => {
      mounted = false;
    };
  }, [activeBusiness?.id]);

  // ✅ datalist options come from current business materials
  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const m of materials) if (m?.category) set.add(m.category);
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [materials]);

  const units = useMemo(() => {
    const set = new Set<string>();
    for (const m of materials) if (m?.unit) set.add(m.unit);
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [materials]);

  const filteredMaterials = materials.filter((m) => {
    const q = searchQuery.toLowerCase();
    return (m.name ?? '').toLowerCase().includes(q) || (m.category ?? '').toLowerCase().includes(q);
  });

  const handleSave = async (item: RawMaterial) => {
    if (!activeBusiness) return;

    if (editingItem) {
      const res = await api.rawMaterials.update(item.id, item);
      const saved = res.data;
      setMaterials((prev) => prev.map((m) => (m.id === saved.id ? saved : m)));
    } else {
      // Ensure new item gets current business ID
      const payload: Partial<RawMaterial> = {
        ...item,
        businessId: activeBusiness.id,
        currentStock: item.currentStock ?? 0,
        minStock: item.minStock ?? 0
      };
      const res = await api.rawMaterials.create(payload);
      const created = res.data;
      setMaterials((prev) => [created, ...prev]);
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm('Hapus bahan baku ini?')) {
      await api.rawMaterials.delete(id);
      setMaterials((prev) => prev.filter((m) => m.id !== id));
    }
  };

  return (
    <div className="space-y-6 pb-20">
      <RawMaterialModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSave}
        initialData={editingItem}
        categories={categories}
        units={units}
      />

      <header className="flex flex-col md:flex-row md:justify-between md:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Daftar Bahan Baku</h2>
          <p className="text-gray-500 text-base">Definisikan item stok untuk pelacakan inventaris.</p>
        </div>
        <Button
          onClick={() => {
            setEditingItem(undefined);
            setIsModalOpen(true);
          }}
        >
          + Tambah Bahan
        </Button>
      </header>

      {/* Toolbar */}
      <div className="flex gap-3">
        <div className="relative flex-1">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <svg className="h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
          <input
            type="text"
            className="block w-full pl-10 pr-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:ring-indigo-500 focus:border-indigo-500"
            placeholder="Cari nama bahan atau kategori..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Nama Bahan</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Kategori</th>
              {/* ✅ NEW: current stock column */}
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Stok Saat Ini</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Harga Beli (Avg)</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Aksi</th>
            </tr>
          </thead>

          <tbody className="bg-white divide-y divide-gray-200">
            {filteredMaterials.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-6 py-8 text-center text-gray-500">
                  Tidak ada data bahan baku untuk bisnis ini.
                </td>
              </tr>
            ) : (
              filteredMaterials.map((item) => (
                <tr key={item.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4">
                    <div className="text-sm font-bold text-gray-900">{item.name}</div>
                    <div className="text-xs text-gray-500">
                      Min. Stok: {Number(item.minStock ?? 0).toLocaleString()} {item.unit}
                    </div>
                  </td>

                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="px-2 py-1 rounded text-xs font-medium bg-gray-100 text-gray-600 border border-gray-200">
                      {item.category}
                    </span>
                  </td>

                  {/* ✅ current stock */}
                  <td className="px-6 py-4 whitespace-nowrap text-right">
                    <span className="text-sm font-bold text-gray-900">{Number(item.currentStock ?? 0).toLocaleString()}</span>{' '}
                    <span className="text-xs text-gray-500">{item.unit}</span>
                  </td>

                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm text-gray-600">
                    Rp {Number(item.costPerUnit ?? 0).toLocaleString()} <span className="text-[10px] text-gray-400">/{item.unit}</span>
                  </td>

                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <button
                      onClick={() => {
                        setEditingItem(item);
                        setIsModalOpen(true);
                      }}
                      className="text-indigo-600 hover:text-indigo-900 mr-3"
                    >
                      Edit
                    </button>
                    <button onClick={() => handleDelete(item.id)} className="text-red-600 hover:text-red-900">
                      Hapus
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
