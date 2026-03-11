// src/pages/OptionGroupsPage.tsx
import React, { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/Button';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import type { OptionGroup, LinkedProduct, Product } from '../types';

// --- Sub Components ---

const LinkedItemsModal = ({
  isOpen,
  onClose,
  groupName,
  items
}: {
  isOpen: boolean;
  onClose: () => void;
  groupName: string;
  items: LinkedProduct[];
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-fade-in">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-lg overflow-hidden flex flex-col max-h-[80vh]">
        <div className="flex justify-between items-center p-4 border-b border-gray-100 bg-gray-50">
          <div>
            <h3 className="text-lg font-bold text-gray-900">Menu Terkait</h3>
            <p className="text-xs text-gray-500">
              Grup: <span className="font-semibold text-indigo-600">{groupName}</span>
            </p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-0">
          {items.length === 0 ? (
            <div className="p-8 text-center text-gray-500">Tidak ada menu yang terhubung.</div>
          ) : (
            <table className="min-w-full divide-y divide-gray-100">
              <thead className="bg-gray-50 sticky top-0">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Menu</th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {items.map((item) => (
                  <tr key={item.id} className="hover:bg-gray-50">
                    <td className="px-6 py-3">
                      <div className="flex items-center">
                        <div className="h-8 w-8 rounded bg-gray-100 flex items-center justify-center mr-3 overflow-hidden">
                          {item.image ? (
                            <img src={item.image} className="w-full h-full object-cover" alt={item.name} />
                          ) : (
                            <span className="text-[10px] text-gray-400">IMG</span>
                          )}
                        </div>
                        <div>
                          <div className="text-sm font-medium text-gray-900">{item.name}</div>
                          <div className="text-xs text-gray-500">{item.sku}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-3 text-center">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                          item.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                        }`}
                      >
                        {item.status === 'active' ? 'Aktif' : 'Non-Aktif'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        <div className="p-4 border-t border-gray-100 bg-gray-50 text-right">
          <Button variant="secondary" onClick={onClose} className="text-sm">
            Tutup
          </Button>
        </div>
      </div>
    </div>
  );
};

const DeleteConfirmationModal = ({
  isOpen,
  onClose,
  onConfirm,
  groupName,
  usageCount
}: {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  groupName: string;
  usageCount: number;
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-fade-in">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-sm overflow-hidden p-6 text-center">
        <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <svg className="w-8 h-8 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
            />
          </svg>
        </div>
        <h3 className="text-lg font-bold text-gray-900 mb-2">Hapus Grup Opsi?</h3>

        <div className="bg-red-50 border border-red-100 rounded-lg p-3 mb-4 text-left">
          <p className="text-xs text-red-800 mb-1">
            <strong>Perhatian:</strong>
          </p>
          <p className="text-xs text-red-600">
            Anda akan menghapus grup <strong>"{groupName}"</strong>.
            {usageCount > 0 ? (
              <span>
                {' '}
                Terdapat <strong>{usageCount} menu</strong> yang terhubung dengan grup ini. Opsi akan hilang dari menu
                tersebut.
              </span>
            ) : (
              <span> Grup ini belum digunakan oleh menu manapun.</span>
            )}
          </p>
        </div>

        <p className="text-sm text-gray-500 mb-6">Tindakan ini tidak dapat dibatalkan.</p>

        <div className="flex gap-3">
          <Button variant="secondary" onClick={onClose} fullWidth>
            Batal
          </Button>
          <Button onClick={onConfirm} fullWidth className="bg-red-600 hover:bg-red-700 text-white border-transparent">
            Ya, Hapus
          </Button>
        </div>
      </div>
    </div>
  );
};

// -----------------------------
// Helpers (Products -> LinkedProduct mapping)
// -----------------------------
const asString = (v: any) => String(v ?? '');

const parseIdArray = (raw: any): string[] => {
  if (!raw) return [];
  // already array
  if (Array.isArray(raw)) return raw.map((x) => asString(x).trim()).filter(Boolean);

  // common: stored as JSON string: '["id1","id2"]'
  if (typeof raw === 'string') {
    const s = raw.trim();
    if (!s) return [];
    try {
      const parsed = JSON.parse(s);
      if (Array.isArray(parsed)) return parsed.map((x) => asString(x).trim()).filter(Boolean);
    } catch {
      // fallback: comma separated
      if (s.includes(',')) return s.split(',').map((x) => x.trim()).filter(Boolean);
      // fallback: single id string
      return [s].filter(Boolean);
    }
  }

  return [];
};

const toLinkedProduct = (p: any): LinkedProduct => ({
  id: asString(p?.id),
  name: asString(p?.name),
  sku: asString(p?.sku),
  image: p?.image ?? null,
  status: (p?.status as any) || 'inactive'
});

export const OptionGroupsPage = () => {
  const navigate = useNavigate();
  const { activeBusiness } = useAuth();

  const [groups, setGroups] = useState<OptionGroup[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'card' | 'table'>('card');
  const [itemsModal, setItemsModal] = useState<{ isOpen: boolean; groupName: string; items: LinkedProduct[] }>({
    isOpen: false,
    groupName: '',
    items: []
  });

  // Delete Modal State
  const [deleteModal, setDeleteModal] = useState<{ isOpen: boolean; id: string; name: string; usageCount: number }>({
    isOpen: false,
    id: '',
    name: '',
    usageCount: 0
  });

  // Fetch Data (option groups + products) then attach linkedProducts by matching product.optionGroups includes group.id
  useEffect(() => {
    const businessId = activeBusiness?.id;
    if (!businessId) return;

    const fetchData = async () => {
      const [ogRes, prodRes] = await Promise.all([
        api.optionGroups.list({ businessId }),
        api.products.list({ businessId })
      ]);

      const ogRows = (ogRes?.data ?? []) as OptionGroup[];
      const products = (prodRes?.data ?? []) as Product[];

      // Build map: optionGroupId -> LinkedProduct[]
      const map: Record<string, LinkedProduct[]> = {};
      for (const p of products as any[]) {
        const ogIds = parseIdArray((p as any)?.optionGroups);
        if (!ogIds.length) continue;

        const lp = toLinkedProduct(p);
        for (const gid of ogIds) {
          if (!gid) continue;
          if (!map[gid]) map[gid] = [];
          map[gid].push(lp);
        }
      }

      // Attach to option groups (prefer computed map; but if DB already has linkedProducts, merge unique)
      const merged = ogRows.map((g) => {
        const computed = map[g.id] || [];
        const existing = (g as any)?.linkedProducts || [];

        const byId = new Map<string, LinkedProduct>();
        for (const item of [...existing, ...computed]) {
          const id = asString((item as any)?.id).trim();
          if (!id) continue;
          byId.set(id, item as LinkedProduct);
        }

        return {
          ...g,
          linkedProducts: Array.from(byId.values())
        } as OptionGroup;
      });

      setGroups(merged);
    };

    fetchData();
  }, [activeBusiness?.id]);

  // Filter & Sort Logic
  const filteredAndSortedGroups = useMemo(() => {
    const q = searchQuery.toLowerCase();

    const filtered = groups.filter(
      (g) =>
        g.name.toLowerCase().includes(q) || (g.options || []).some((o) => o.name.toLowerCase().includes(q))
    );

    // Sort by lastEdited descending (newest first)
    return filtered.sort((a, b) => new Date(b.lastEdited).getTime() - new Date(a.lastEdited).getTime());
  }, [groups, searchQuery]);

  const handleDeleteClick = (group: OptionGroup) => {
    const usageCount = group.linkedProducts?.length || 0;
    setDeleteModal({ isOpen: true, id: group.id, name: group.name, usageCount });
  };

  const confirmDelete = async () => {
    if (deleteModal.id) {
      await api.optionGroups.delete(deleteModal.id);
      setGroups((prev) => prev.filter((g) => g.id !== deleteModal.id));
    }
    setDeleteModal({ isOpen: false, id: '', name: '', usageCount: 0 });
  };

  const getTypeLabel = (type: string) => {
    switch (type) {
      case 'single':
        return 'Pilih Satu';
      case 'multiple':
        return 'Pilih Banyak';
      case 'quantity':
        return 'Counter';
      default:
        return type;
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'single':
        return 'bg-blue-100 text-blue-700';
      case 'multiple':
        return 'bg-purple-100 text-purple-700';
      case 'quantity':
        return 'bg-orange-100 text-orange-700';
      default:
        return 'bg-gray-100 text-gray-700';
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className="space-y-6">
      <LinkedItemsModal
        isOpen={itemsModal.isOpen}
        onClose={() => setItemsModal({ ...itemsModal, isOpen: false })}
        groupName={itemsModal.groupName}
        items={itemsModal.items}
      />

      <DeleteConfirmationModal
        isOpen={deleteModal.isOpen}
        onClose={() => setDeleteModal({ ...deleteModal, isOpen: false })}
        onConfirm={confirmDelete}
        groupName={deleteModal.name}
        usageCount={deleteModal.usageCount}
      />

      <header className="flex flex-col md:flex-row md:justify-between md:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Grup Opsi</h2>
          <p className="text-gray-500 text-base">Atur variasi, topping, dan pilihan tambahan untuk menu.</p>
        </div>
        <Button onClick={() => navigate('/app/option-groups/new')}>+ Tambah Grup</Button>
      </header>

      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row gap-3 relative z-10">
        <div className="relative flex-1">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <svg className="h-5 w-5 text-gray-400" viewBox="0 0 20 20" fill="currentColor">
              <path
                fillRule="evenodd"
                d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z"
                clipRule="evenodd"
              />
            </svg>
          </div>
          <input
            type="text"
            className="block w-full pl-10 pr-3 py-2.5 border border-gray-300 rounded-lg bg-white placeholder-gray-500 text-gray-900 focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm shadow-sm"
            placeholder="Cari nama grup atau opsi..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        {/* View Toggle */}
        <div className="bg-white border border-gray-300 rounded-lg p-1 flex">
          <button
            onClick={() => setViewMode('card')}
            className={`p-1.5 rounded transition-colors ${
              viewMode === 'card' ? 'bg-indigo-50 text-indigo-600' : 'text-gray-400 hover:text-gray-600'
            }`}
            title="Card View"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 01-2 2v-2z"
              />
            </svg>
          </button>
          <button
            onClick={() => setViewMode('table')}
            className={`p-1.5 rounded transition-colors ${
              viewMode === 'table' ? 'bg-indigo-50 text-indigo-600' : 'text-gray-400 hover:text-gray-600'
            }`}
            title="Table View"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 10h16M4 14h16M4 18h16" />
            </svg>
          </button>
        </div>
      </div>

      {filteredAndSortedGroups.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-xl border border-dashed border-gray-200">
          <p className="text-gray-500">Tidak ada grup opsi ditemukan.</p>
        </div>
      ) : viewMode === 'card' ? (
        // === CARD VIEW ===
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredAndSortedGroups.map((group) => {
            const activeCount = group.linkedProducts?.filter((p) => p.status === 'active').length || 0;

            // Sorting Logic: Active first, then by original index
            const sortedOptions = (group.options || [])
              .map((opt, idx) => ({ ...opt, _idx: idx }))
              .sort((a, b) => {
                if (a.isAvailable !== b.isAvailable) {
                  return a.isAvailable ? -1 : 1;
                }
                return a._idx - b._idx;
              });

            const displayLimit = 3;
            const displayOptions = sortedOptions.slice(0, displayLimit);
            const remainingCount = (group.options || []).length - displayLimit;

            return (
              <div
                key={group.id}
                className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden flex flex-col hover:border-indigo-300 transition-all group-card"
              >
                <div className="p-5 border-b border-gray-50 bg-gray-50/50 flex justify-between items-start">
                  <div className="cursor-pointer group" onClick={() => navigate(`/app/option-groups/${group.id}`)}>
                    <h3 className="font-bold text-gray-900 text-lg group-hover:text-indigo-600 transition-colors">
                      {group.name}
                    </h3>
                    <div className="flex gap-2 mt-1">
                      <span className={`text-[10px] px-2 py-0.5 rounded font-bold uppercase ${getTypeColor(group.type)}`}>
                        {getTypeLabel(group.type)}
                      </span>
                      {group.isRequired ? (
                        <span className="text-[10px] px-2 py-0.5 rounded font-bold uppercase bg-red-100 text-red-700">
                          Wajib
                        </span>
                      ) : (
                        <span className="text-[10px] px-2 py-0.5 rounded font-bold uppercase bg-gray-200 text-gray-600">
                          Opsional
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <button
                      onClick={() => navigate(`/app/option-groups/${group.id}`)}
                      className="p-1.5 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                    >
                      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"
                        />
                      </svg>
                    </button>
                    <button
                      onClick={() => handleDeleteClick(group)}
                      className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                    >
                      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                        />
                      </svg>
                    </button>
                  </div>
                </div>

                <div className="flex-1 p-5 pt-3 flex flex-col">
                  <p className="text-xs text-gray-500 mb-3 font-medium uppercase tracking-wider flex justify-between">
                    <span>{(group.options || []).length} Pilihan</span>
                    <span className="text-[10px] normal-case font-normal text-gray-400">
                      Edited: {new Date(group.lastEdited).toLocaleDateString()}
                    </span>
                  </p>
                  <div className="space-y-2 mb-4">
                    {displayOptions.map((opt) => (
                      <div key={opt.id} className="flex justify-between items-center text-sm">
                        <div className="flex items-center gap-2">
                          <div className={`w-2 h-2 rounded-full ${opt.isAvailable ? 'bg-green-500' : 'bg-red-300'}`} />
                          <span className={`text-gray-700 ${!opt.isAvailable && 'line-through text-gray-400'}`}>
                            {opt.name}
                          </span>
                        </div>
                        <span className="text-gray-500 font-mono text-xs">
                          {opt.price > 0 ? `+${opt.price.toLocaleString()}` : 'Free'}
                        </span>
                      </div>
                    ))}
                    {remainingCount > 0 && (
                      <div className="text-xs text-center text-gray-400 italic pt-1">+{remainingCount} Opsi Lainnya</div>
                    )}
                  </div>

                  {/* Footer: Linked Products Info */}
                  <div className="mt-auto pt-3 border-t border-gray-100">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setItemsModal({ isOpen: true, groupName: group.name, items: group.linkedProducts || [] });
                      }}
                      className="w-full flex items-center justify-between group-hover:bg-indigo-50 p-2 rounded-lg transition-colors group/btn"
                    >
                      <div className="flex items-center gap-2 text-xs text-gray-500 group-hover/btn:text-indigo-700">
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1"
                          />
                        </svg>
                        <span>
                          <strong>{activeCount} Active Items</strong>
                        </span>
                      </div>
                      <svg
                        className="w-3 h-3 text-gray-400 group-hover/btn:text-indigo-600"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                      </svg>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        // === TABLE VIEW ===
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Nama Grup</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Tipe</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Opsi</th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Active Menu</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Terakhir Diedit</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Aksi</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredAndSortedGroups.map((group) => {
                  const activeLinkedCount = group.linkedProducts?.filter((p) => p.status === 'active').length || 0;
                  return (
                    <tr key={group.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex flex-col cursor-pointer group" onClick={() => navigate(`/app/option-groups/${group.id}`)}>
                          <span className="text-sm font-bold text-gray-900 group-hover:text-indigo-600">{group.name}</span>
                          <div className="mt-1">
                            {group.isRequired ? (
                              <span className="text-[10px] px-1.5 py-0.5 rounded font-bold bg-red-100 text-red-700 uppercase">
                                Wajib
                              </span>
                            ) : (
                              <span className="text-[10px] px-1.5 py-0.5 rounded font-bold bg-gray-100 text-gray-500 uppercase">
                                Opsional
                              </span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`text-[10px] px-2 py-1 rounded-full font-bold uppercase ${getTypeColor(group.type)}`}>
                          {getTypeLabel(group.type)}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm text-gray-600 max-w-xs truncate">{(group.options || []).map((o) => o.name).join(', ')}</div>
                        <div className="text-xs text-gray-400 mt-0.5">{(group.options || []).length} total options</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-center">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setItemsModal({ isOpen: true, groupName: group.name, items: group.linkedProducts || [] });
                          }}
                          className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-orange-100 text-orange-800 hover:bg-orange-200 transition-colors cursor-pointer border border-transparent hover:border-orange-300"
                        >
                          {activeLinkedCount} Active
                        </button>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{formatDate(group.lastEdited)}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <div className="flex items-center justify-end gap-3">
                          <button
                            onClick={() => navigate(`/app/option-groups/${group.id}`)}
                            className="text-gray-400 hover:text-green-600 transition-colors"
                            title="Edit"
                          >
                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"
                              />
                            </svg>
                          </button>
                          <button
                            onClick={() => handleDeleteClick(group)}
                            className="text-gray-400 hover:text-red-600 transition-colors"
                            title="Hapus"
                          >
                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                              />
                            </svg>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
