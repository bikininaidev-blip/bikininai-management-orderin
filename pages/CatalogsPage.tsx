// src/pages/CatalogsPage.tsx
import React, { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/Button';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import type { Catalog, Product } from '../types';

// Keep the same shape used by the modal/table UI (0 UI change)
type ProductItem = {
  id: string;
  name: string;
  sku?: string;
  image?: string;
  category: string;
  subCategory: string;
  price: number;
  status: 'active' | 'inactive';
};

const CatalogItemsModal = ({
  isOpen,
  onClose,
  catalogName,
  items
}: {
  isOpen: boolean;
  onClose: () => void;
  catalogName: string;
  items: ProductItem[];
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-fade-in">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[80vh]">
        <div className="flex justify-between items-center p-4 border-b border-gray-100 bg-gray-50">
          <div>
            <h3 className="text-lg font-bold text-gray-900">Daftar Menu</h3>
            <p className="text-xs text-gray-500">
              Katalog: <span className="font-semibold text-indigo-600">{catalogName}</span>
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
            <div className="p-8 text-center text-gray-500">Tidak ada menu di katalog ini.</div>
          ) : (
            <table className="min-w-full divide-y divide-gray-100">
              <thead className="bg-gray-50 sticky top-0">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Menu</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Kategori</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Harga</th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {items.map((item) => (
                  <tr key={item.id} className="hover:bg-gray-50">
                    <td className="px-6 py-3">
                      <div className="flex items-center">
                        <div className="h-8 w-8 rounded bg-gray-100 flex items-center justify-center mr-3 overflow-hidden border border-gray-200">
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
                    <td className="px-6 py-3">
                      <div className="text-xs text-gray-600">
                        {item.category} <span className="text-gray-300">/</span> {item.subCategory}
                      </div>
                    </td>
                    <td className="px-6 py-3 text-right text-sm font-mono text-gray-700">
                      {item.price.toLocaleString()}
                    </td>
                    <td className="px-6 py-3 text-center">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                          item.status === 'active'
                            ? 'bg-green-100 text-green-800'
                            : 'bg-gray-100 text-gray-800'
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
  catalogName
}: {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  catalogName: string;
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
        <h3 className="text-lg font-bold text-gray-900 mb-2">Hapus Katalog?</h3>

        <div className="bg-red-50 border border-red-100 rounded-lg p-3 mb-4 text-left">
          <p className="text-xs text-red-800 mb-1">
            <strong>Perhatian:</strong>
          </p>
          <p className="text-xs text-red-600">
            Anda akan menghapus katalog <strong>"{catalogName}"</strong>. Channel penjualan yang menggunakan katalog
            ini (seperti POS atau GrabFood) akan kehilangan akses ke daftar menu yang ada di dalamnya.
          </p>
        </div>

        <p className="text-sm text-gray-500 mb-6">
          Pastikan tidak ada transaksi aktif pada katalog ini. Tindakan tidak dapat dibatalkan.
        </p>

        <div className="flex gap-3">
          <Button variant="secondary" onClick={onClose} fullWidth>
            Batal
          </Button>
          <Button
            onClick={onConfirm}
            fullWidth
            className="bg-red-600 hover:bg-red-700 text-white border-transparent"
          >
            Ya, Hapus
          </Button>
        </div>
      </div>
    </div>
  );
};

export const CatalogsPage = () => {
  const navigate = useNavigate();
  const { activeBusiness } = useAuth();

  const [catalogs, setCatalogs] = useState<Catalog[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'card' | 'table'>('card');

  const [itemsModal, setItemsModal] = useState<{
    isOpen: boolean;
    catalogName: string;
    items: ProductItem[];
  }>({ isOpen: false, catalogName: '', items: [] });

  const [deleteModal, setDeleteModal] = useState<{ isOpen: boolean; id: string; name: string }>({
    isOpen: false,
    id: '',
    name: ''
  });

  // Fetch Data (centralized)
  useEffect(() => {
    let mounted = true;

    const fetchData = async () => {
      if (!activeBusiness) return;

      const res = await api.catalogs.list({ businessId: activeBusiness.id });
      const rows = (res.data ?? []) as Catalog[];

      if (!mounted) return;
      setCatalogs(rows);
    };

    fetchData();
    return () => {
      mounted = false;
    };
  }, [activeBusiness]);

  const handleDeleteClick = (catalog: Catalog) => {
    setDeleteModal({ isOpen: true, id: catalog.id, name: catalog.name });
  };

  const confirmDelete = async () => {
    if (deleteModal.id) {
      await api.catalogs.delete(deleteModal.id);
      setCatalogs((prev) => prev.filter((c) => c.id !== deleteModal.id));
    }
    setDeleteModal({ isOpen: false, id: '', name: '' });
  };

  const filteredCatalogs = useMemo(() => {
    const q = searchQuery.toLowerCase();
    return catalogs.filter((catalog) => {
      const name = (catalog.name ?? '').toLowerCase();
      const desc = (catalog.description ?? '').toLowerCase();
      return name.includes(q) || desc.includes(q);
    });
  }, [catalogs, searchQuery]);

  const handleShowItems = async (catalog: Catalog) => {
    if (!activeBusiness) return;

    // Centralized source: products table, filtered by products.catalogs includes catalog.id
    const res = await api.products.list({ businessId: activeBusiness.id });
    const products = (res.data ?? []) as Product[];

    const selectedItems: ProductItem[] = products
      .filter((p) => Array.isArray((p as any).catalogs) && (p as any).catalogs.includes(catalog.id))
      .map((p) => ({
        id: p.id,
        name: p.name,
        sku: (p as any).sku,
        image: (p as any).image,
        category: (p as any).category ?? '',
        subCategory: (p as any).subCategory ?? '',
        price: Number((p as any).price ?? 0),
        status: (p as any).status ?? 'inactive'
      }));

    setItemsModal({
      isOpen: true,
      catalogName: catalog.name,
      items: selectedItems
    });
  };

  return (
    <div className="space-y-6">
      <CatalogItemsModal
        isOpen={itemsModal.isOpen}
        onClose={() => setItemsModal({ ...itemsModal, isOpen: false })}
        catalogName={itemsModal.catalogName}
        items={itemsModal.items}
      />

      <DeleteConfirmationModal
        isOpen={deleteModal.isOpen}
        onClose={() => setDeleteModal({ ...deleteModal, isOpen: false })}
        onConfirm={confirmDelete}
        catalogName={deleteModal.name}
      />

      <header className="flex flex-col md:flex-row md:justify-between md:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Katalog Menu</h2>
          <p className="text-gray-500 text-base">
            Kelola berbagai jenis buku menu untuk channel penjualan atau kebutuhan operasional yang berbeda.
          </p>
        </div>
        <Button onClick={() => navigate('/app/catalogs/new')}>+ Buat Katalog</Button>
      </header>

      {/* Toolbar / Search Bar */}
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
            placeholder="Cari nama katalog..."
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

      {filteredCatalogs.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 bg-white rounded-xl border border-gray-200 border-dashed">
          <svg className="w-12 h-12 text-gray-300 mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
            />
          </svg>
          <p className="text-gray-500 font-medium">Katalog tidak ditemukan.</p>
          {searchQuery && (
            <button onClick={() => setSearchQuery('')} className="mt-2 text-sm text-indigo-600 hover:text-indigo-800">
              Hapus pencarian
            </button>
          )}
        </div>
      ) : viewMode === 'card' ? (
        // === CARD VIEW ===
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {filteredCatalogs.map((catalog) => (
            <div
              key={catalog.id}
              className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden hover:border-indigo-300 transition-all flex flex-col group"
            >
              <div className="p-6 flex-1">
                <div className="flex justify-between items-start mb-3">
                  <div className="h-10 w-10 bg-indigo-50 rounded-lg flex items-center justify-center text-indigo-600">
                    <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
                      />
                    </svg>
                  </div>
                  <div
                    className={`px-2.5 py-0.5 rounded-full text-xs font-bold uppercase ${
                      catalog.isActive ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'
                    }`}
                  >
                    {catalog.isActive ? 'Aktif' : 'Non-Aktif'}
                  </div>
                </div>

                <h3 className="text-lg font-bold text-gray-900 mb-1 group-hover:text-indigo-600 transition-colors">
                  {catalog.name}
                </h3>
                <p className="text-sm text-gray-500 mb-4 line-clamp-2">{catalog.description}</p>

                <div className="space-y-3">
                  <div className="flex items-center text-sm text-gray-600">
                    <svg className="w-4 h-4 mr-2 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 10h16M4 14h16M4 18h16" />
                    </svg>
                    <span className="font-medium">{catalog.itemCount} Item Menu</span>
                  </div>
                </div>
              </div>

              <div className="border-t border-gray-100 p-4 bg-gray-50 flex justify-end gap-2">
                <button
                  onClick={() => navigate(`/app/catalogs/${catalog.id}`)}
                  className="text-sm font-medium text-indigo-600 hover:text-indigo-800 px-3 py-1 bg-white border border-gray-200 rounded hover:bg-indigo-50 transition-colors"
                >
                  Atur Menu
                </button>
                <button
                  onClick={() => handleDeleteClick(catalog)}
                  className="text-sm font-medium text-red-600 hover:text-red-800 px-3 py-1 hover:bg-red-50 rounded transition-colors"
                >
                  Hapus
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        // === TABLE VIEW ===
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Katalog
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Deskripsi
                  </th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Jumlah Menu
                  </th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Aksi
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredCatalogs.map((catalog) => (
                  <tr key={catalog.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div
                        className="flex items-center cursor-pointer group"
                        onClick={() => navigate(`/app/catalogs/${catalog.id}`)}
                      >
                        <div className="h-9 w-9 bg-indigo-50 rounded-lg flex items-center justify-center text-indigo-600 mr-3 border border-indigo-100">
                          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
                            />
                          </svg>
                        </div>
                        <span className="text-sm font-bold text-gray-900 group-hover:text-indigo-600 transition-colors">
                          {catalog.name}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <p className="text-sm text-gray-500 max-w-xs truncate" title={catalog.description}>
                        {catalog.description}
                      </p>
                    </td>
                    <td className="px-6 py-4 text-center whitespace-nowrap text-sm text-gray-600">
                      <button
                        onClick={() => handleShowItems(catalog)}
                        className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-orange-100 text-orange-800 hover:bg-orange-200 transition-colors cursor-pointer border border-transparent hover:border-orange-300"
                      >
                        {catalog.itemCount} Menu
                      </button>
                    </td>
                    <td className="px-6 py-4 text-center whitespace-nowrap">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          catalog.isActive ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                        }`}
                      >
                        {catalog.isActive ? 'Aktif' : 'Non-Aktif'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <div className="flex items-center justify-end gap-3">
                        <button
                          onClick={() => navigate(`/app/catalogs/${catalog.id}`)}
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
                          onClick={() => handleDeleteClick(catalog)}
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
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
