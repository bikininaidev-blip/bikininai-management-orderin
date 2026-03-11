// src/pages/BundlePage.tsx
import React, { useState, useMemo, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/Button';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import type { Catalog, Product, Bundle, Category } from '../types';

// --- Helper to check product status ---
const calculateBundleHealth = (items: Bundle['items'], products: Product[]): 'good' | 'warning' => {
  const hasIssues = items.some((item) => {
    if (!item.sku) return false;
    const product = products.find((p) => p.sku === item.sku);
    return !product || product.status !== 'active';
  });
  return hasIssues ? 'warning' : 'good';
};

const ITEMS_PER_PAGE = 10;

// --- Components ---

interface CatalogListModalProps {
  isOpen: boolean;
  onClose: () => void;
  bundleCatalogs: string[];
  availableCatalogs: Catalog[];
  bundleName: string;
  basePrice: number;
}

const CatalogListModal = ({
  isOpen,
  onClose,
  bundleCatalogs,
  availableCatalogs,
  bundleName,
  basePrice
}: CatalogListModalProps) => {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  useEffect(() => {
    if (isOpen) {
      setSearchQuery('');
      setCurrentPage(1);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const getPriceForCatalog = (catalogName: string) => {
    if (catalogName.includes('Online')) return basePrice * 1.2;
    return basePrice;
  };

  const filteredCatalogs = availableCatalogs.filter((c) =>
    c.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const totalPages = Math.ceil(filteredCatalogs.length / itemsPerPage);
  const paginatedCatalogs = filteredCatalogs.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-fade-in">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-lg overflow-hidden flex flex-col max-h-[80vh]">
        {/* Header */}
        <div className="flex justify-between items-center p-4 border-b border-gray-100 bg-gray-50">
          <div>
            <h3 className="text-lg font-bold text-gray-900">Ketersediaan Katalog</h3>
            <p className="text-xs text-gray-500">{bundleName}</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Search */}
        <div className="p-4 border-b border-gray-100 bg-white">
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <svg className="w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                />
              </svg>
            </div>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Cari katalog..."
              className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-indigo-500 focus:border-indigo-500 bg-gray-50 focus:bg-white"
            />
          </div>
        </div>

        {/* Table Content */}
        <div className="flex-1 overflow-y-auto">
          {filteredCatalogs.length === 0 ? (
            <div className="p-8 text-center text-gray-500 text-sm">Tidak ada katalog yang sesuai.</div>
          ) : (
            <table className="min-w-full divide-y divide-gray-100">
              <thead className="bg-gray-50 sticky top-0">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Nama Katalog
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Harga Paket
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider w-16">
                    Edit
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-100">
                {paginatedCatalogs.map((catalog, idx) => {
                  const finalPrice = getPriceForCatalog(catalog.name);
                  const isMarkup = finalPrice > basePrice;
                  const isAssigned = bundleCatalogs.includes(catalog.id);

                  return (
                    <tr key={idx} className="hover:bg-gray-50 transition-colors">
                      <td className="px-4 py-3 w-10 text-center">
                        {isAssigned ? (
                          <svg className="w-5 h-5 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                          </svg>
                        ) : (
                          <div className="w-4 h-4 border-2 border-gray-300 rounded-full mx-auto"></div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-sm font-medium text-gray-900">{catalog.name}</td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex flex-col items-end">
                          <span className="text-sm font-mono font-bold text-gray-900">
                            Rp {finalPrice.toLocaleString()}
                          </span>
                          {isMarkup && (
                            <span className="text-[10px] text-orange-600 bg-orange-50 px-1.5 rounded">+ Markup</span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() => navigate(`/app/catalogs/${catalog.id}`)}
                          className="text-gray-400 hover:text-indigo-600 transition-colors p-1.5 rounded-lg hover:bg-indigo-50"
                          title="Edit Harga di Katalog Ini"
                        >
                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                            />
                          </svg>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        {/* Pagination & Footer */}
        <div className="p-4 border-t border-gray-100 bg-gray-50 flex items-center justify-between">
          <div className="text-xs text-gray-500">Page {currentPage} of {totalPages || 1}</div>
          <div className="flex gap-2">
            <Button
              variant="secondary"
              className="!px-2 !py-1 text-xs"
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
            >
              Prev
            </Button>
            <Button
              variant="secondary"
              className="!px-2 !py-1 text-xs"
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage >= totalPages}
            >
              Next
            </Button>
            <Button onClick={onClose} className="!px-3 !py-1 text-xs ml-2">
              Tutup
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

interface BundleItemsModalProps {
  isOpen: boolean;
  onClose: () => void;
  bundleName: string;
  items: Bundle['items'];
}

const BundleItemsModal = ({ isOpen, onClose, bundleName, items }: BundleItemsModalProps) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-fade-in">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden">
        <div className="flex justify-between items-center p-4 border-b border-gray-100 bg-gray-50">
          <div>
            <h3 className="text-lg font-bold text-gray-900">Isi Paket</h3>
            <p className="text-xs text-gray-500">{bundleName}</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="p-0 overflow-y-auto max-h-[60vh]">
          <table className="min-w-full divide-y divide-gray-100">
            <thead className="bg-white">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Nama Menu</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Qty</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {items.map((item, idx) => (
                <tr key={idx} className="hover:bg-gray-50">
                  <td className="px-6 py-3">
                    <div className="flex items-center">
                      <div className="h-10 w-10 flex-shrink-0 mr-3 bg-gray-100 rounded-lg flex items-center justify-center border border-gray-200 overflow-hidden">
                        {item.image ? (
                          <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                        ) : (
                          <svg className="h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={1.5}
                              d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                            />
                          </svg>
                        )}
                      </div>
                      <div>
                        <div className="text-sm font-medium text-gray-900">{item.name}</div>
                        <div className="text-xs text-gray-500">{item.sku}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-3 text-right text-sm font-bold text-gray-900">{item.quantity}x</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="p-4 bg-gray-50 flex justify-end">
          <Button variant="secondary" onClick={onClose} className="text-sm">
            Tutup
          </Button>
        </div>
      </div>
    </div>
  );
};

// --- Confirmation Modal ---
interface BulkConfirmationModalProps {
  isOpen: boolean;
  onClose: () => void;
  action: 'archive' | 'delete' | 'activate';
  count: number;
  itemName?: string;
  onConfirm: () => void;
}

const BulkConfirmationModal = ({ isOpen, onClose, action, count, itemName, onConfirm }: BulkConfirmationModalProps) => {
  if (!isOpen) return null;

  const title = action === 'delete' ? 'Hapus Paket?' : action === 'archive' ? 'Arsipkan Paket?' : 'Aktifkan Paket?';

  let message = '';
  if (action === 'delete') {
    message = itemName
      ? `Apakah Anda yakin ingin menghapus paket "${itemName}" secara permanen? Tindakan ini tidak bisa dibatalkan.`
      : `Apakah Anda yakin ingin menghapus ${count} paket yang dipilih secara permanen?`;
  } else if (action === 'archive') {
    message = itemName
      ? `Paket "${itemName}" akan dinonaktifkan dan disembunyikan dari POS.`
      : `${count} paket yang dipilih akan dinonaktifkan dan disembunyikan dari POS.`;
  }

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-fade-in">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-sm overflow-hidden p-6 text-center">
        <div
          className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 ${
            action === 'delete' ? 'bg-red-100' : 'bg-orange-100'
          }`}
        >
          <svg
            className={`w-8 h-8 ${action === 'delete' ? 'text-red-600' : 'text-orange-600'}`}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d={
                action === 'delete'
                  ? 'M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16'
                  : 'M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4'
              }
            />
          </svg>
        </div>
        <h3 className="text-lg font-bold text-gray-900 mb-2">{title}</h3>
        <p className="text-sm text-gray-600 mb-6">{message}</p>
        <div className="flex gap-3">
          <Button variant="secondary" onClick={onClose} fullWidth>
            Batal
          </Button>
          <Button
            onClick={onConfirm}
            fullWidth
            className={action === 'delete' ? 'bg-red-600 hover:bg-red-700 text-white' : 'bg-orange-600 hover:bg-orange-700 text-white'}
          >
            Ya, {action === 'delete' ? 'Hapus' : 'Arsipkan'}
          </Button>
        </div>
      </div>
    </div>
  );
};

// Internal Component for Development Status
const FeatureDevelopmentModal = ({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-fade-in">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-sm overflow-hidden text-center p-6">
        <div className="w-16 h-16 bg-indigo-50 rounded-full flex items-center justify-center mx-auto mb-4">
          <svg className="w-8 h-8 text-indigo-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z"
            />
          </svg>
        </div>
        <h3 className="text-lg font-bold text-gray-900 mb-2">Fitur Dalam Pengembangan</h3>
        <p className="text-sm text-gray-500 mb-6">
          Modul statistik dan analisis performa sedang kami siapkan untuk update versi berikutnya. Pantau terus!
        </p>
        <button
          onClick={onClose}
          className="w-full py-2.5 bg-indigo-600 text-white font-medium rounded-lg hover:bg-indigo-700 transition-colors"
        >
          Oke, Mengerti
        </button>
      </div>
    </div>
  );
};

type CatalogModalState = {
  isOpen: boolean;
  bundleId: string;
  bundleName: string;
  catalogs: string[];
  basePrice: number;
};

type ItemsModalState = {
  isOpen: boolean;
  bundleName: string;
  items: Bundle['items'];
};

type BulkModalState = {
  isOpen: boolean;
  action: 'archive' | 'delete' | 'activate';
  count: number;
  itemId?: string;
  itemName?: string;
};

export const BundlePage = () => {
  const navigate = useNavigate();
  const { activeBusiness } = useAuth();

  const [bundles, setBundles] = useState<(Bundle & { health: 'good' | 'warning' })[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [catalogs, setCatalogs] = useState<Catalog[]>([]);
  const [categoriesDb, setCategoriesDb] = useState<Category[]>([]);

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  // Search & Pagination State
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  // Filter State
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const filterRef = useRef<HTMLDivElement>(null);

  const [activeFilters, setActiveFilters] = useState({
    category: 'All',
    status: 'all', // all, active, inactive, warning
    priceMin: '',
    priceMax: ''
  });
  const [tempFilters, setTempFilters] = useState(activeFilters);

  // Modals
  const [catalogModal, setCatalogModal] = useState<CatalogModalState | null>(null);
  const [itemsModal, setItemsModal] = useState<ItemsModalState | null>(null);

  // Dev Modal State
  const [isDevModalOpen, setIsDevModalOpen] = useState(false);

  // Bulk Modal State
  const [bulkModal, setBulkModal] = useState<BulkModalState>({
    isOpen: false,
    action: 'archive',
    count: 0
  });

  // Initial Fetch (centralized)
  useEffect(() => {
    const run = async () => {
      if (!activeBusiness?.id) return;

      const [prodRes, bundleRes, catRes, categoriesRes] = await Promise.all([
        api.products.list({ businessId: activeBusiness.id }),
        api.bundles.list({ businessId: activeBusiness.id }),
        api.catalogs.list({ businessId: activeBusiness.id }),
        api.categories.list({ businessId: activeBusiness.id })
      ]);

      const prodData = (prodRes?.data ?? []) as Product[];
      const bundleData = (bundleRes?.data ?? []) as Bundle[];
      const catalogData = (catRes?.data ?? []) as Catalog[];
      const categoriesData = (categoriesRes?.data ?? []) as Category[];

      setProducts(prodData);
      setCatalogs(catalogData);
      setCategoriesDb(categoriesData);

      const processed = bundleData.map((b) => ({
        ...b,
        health: calculateBundleHealth(b.items ?? [], prodData)
      }));
      setBundles(processed);
    };

    run();
  }, [activeBusiness?.id]);

  // Close filter popup on click outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (filterRef.current && !filterRef.current.contains(event.target as Node)) {
        setIsFilterOpen(false);
      }
    }
    if (isFilterOpen) document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isFilterOpen]);

  // Reset page when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, activeFilters]);

  // Derived Options for UI from DB categories + used categories in bundles
  const categories = useMemo(() => {
    const predefined = (categoriesDb ?? []).map((c) => c.name);
    const used = bundles.map((b) => b.category);
    return ['All', ...Array.from(new Set([...predefined, ...used].filter(Boolean)))];
  }, [bundles, categoriesDb]);

  // Filter Logic
  const filteredBundles = useMemo(() => {
    return bundles.filter((b) => {
      const matchesSearch = b.name.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesCategory = activeFilters.category === 'All' || b.category === activeFilters.category;

      const matchesPriceMin = activeFilters.priceMin === '' || b.price >= Number(activeFilters.priceMin);
      const matchesPriceMax = activeFilters.priceMax === '' || b.price <= Number(activeFilters.priceMax);

      let matchesStatus = true;
      if (activeFilters.status === 'active') {
        matchesStatus = b.status === 'active' && b.health === 'good';
      } else if (activeFilters.status === 'inactive') {
        matchesStatus = b.status === 'inactive';
      } else if (activeFilters.status === 'warning') {
        matchesStatus = b.status === 'active' && b.health === 'warning';
      }

      return matchesSearch && matchesCategory && matchesPriceMin && matchesPriceMax && matchesStatus;
    });
  }, [bundles, searchQuery, activeFilters]);

  // Pagination Logic
  const totalItems = filteredBundles.length;
  const totalPages = Math.ceil(totalItems / ITEMS_PER_PAGE);
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const endIndex = Math.min(startIndex + ITEMS_PER_PAGE, totalItems);
  const paginatedBundles = filteredBundles.slice(startIndex, startIndex + ITEMS_PER_PAGE);

  const activeFilterCount = [
    activeFilters.category !== 'All',
    activeFilters.status !== 'all',
    activeFilters.priceMin !== '' || activeFilters.priceMax !== ''
  ].filter(Boolean).length;

  const openFilters = () => {
    setTempFilters(activeFilters);
    setIsFilterOpen(true);
  };

  const applyFilters = () => {
    setActiveFilters(tempFilters);
    setIsFilterOpen(false);
  };

  const resetTempFilters = () => {
    setTempFilters({
      category: 'All',
      status: 'all',
      priceMin: '',
      priceMax: ''
    });
  };

  // Selection Logic
  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelectedIds(new Set(filteredBundles.map((b) => b.id)));
    } else {
      setSelectedIds(new Set());
    }
  };

  const handleSelectOne = (id: string) => {
    const newSelected = new Set(selectedIds);
    if (newSelected.has(id)) newSelected.delete(id);
    else newSelected.add(id);
    setSelectedIds(newSelected);
  };

  // Bulk Actions (centralized)
  const handleBulkAction = async (action: 'archive' | 'delete' | 'activate') => {
    const ids = Array.from(selectedIds) as string[];
    if (ids.length === 0) return;

    if (action === 'activate') {
      await Promise.all(ids.map((id) => api.bundles.update(id, { status: 'active' } as any)));
      setBundles((prev) => prev.map((b) => (ids.includes(b.id) ? { ...b, status: 'active' } : b)));
      setSelectedIds(new Set());
      return;
    }

    setBulkModal({ isOpen: true, action, count: selectedIds.size });
  };

  const openSingleAction = (action: 'archive' | 'delete', item: Bundle & { health: 'good' | 'warning' }) => {
    setBulkModal({
      isOpen: true,
      action,
      count: 1,
      itemId: item.id,
      itemName: item.name
    });
  };

  const confirmBulkAction = async () => {
    const { action, itemId } = bulkModal;
    const idsToProcess = itemId ? [itemId] : Array.from(selectedIds);
    if (idsToProcess.length === 0) {
      setBulkModal({ isOpen: false, action: 'archive', count: 0 });
      return;
    }

    if (action === 'delete') {
      await api.bundles.deleteMany(idsToProcess);
      setBundles((prev) => prev.filter((b) => !idsToProcess.includes(b.id)));
    } else if (action === 'archive') {
      await Promise.all(idsToProcess.map((id) => api.bundles.update(id, { status: 'inactive' } as any)));
      setBundles((prev) => prev.map((b) => (idsToProcess.includes(b.id) ? { ...b, status: 'inactive' } : b)));
    }

    setSelectedIds(new Set());
    setBulkModal({ isOpen: false, action: 'archive', count: 0 });
  };

  const isAllSelected = filteredBundles.length > 0 && filteredBundles.every((b) => selectedIds.has(b.id));
  const isIndeterminate = selectedIds.size > 0 && !isAllSelected;

  // Helpers
  const getStatusColor = (bundle: Bundle & { health: 'good' | 'warning' }) => {
    if (bundle.status === 'inactive') return 'bg-gray-300';
    if (bundle.health === 'warning') return 'bg-red-500';
    return 'bg-green-500';
  };

  const getStatusTitle = (bundle: Bundle & { health: 'good' | 'warning' }) => {
    if (bundle.status === 'inactive') return 'Tidak Aktif (Arsip)';
    if (bundle.health === 'warning') return 'Bermasalah (Ada item hilang/tidak aktif)';
    return 'Aktif';
  };

  return (
    <div className="space-y-6">
      <FeatureDevelopmentModal isOpen={isDevModalOpen} onClose={() => setIsDevModalOpen(false)} />

      <BulkConfirmationModal
        isOpen={bulkModal.isOpen}
        onClose={() => setBulkModal({ ...bulkModal, isOpen: false })}
        action={bulkModal.action}
        count={bulkModal.count || selectedIds.size}
        itemName={bulkModal.itemName}
        onConfirm={confirmBulkAction}
      />

      {catalogModal && (
        <CatalogListModal
          isOpen={true}
          onClose={() => setCatalogModal(null)}
          bundleCatalogs={catalogModal.catalogs}
          availableCatalogs={catalogs}
          bundleName={catalogModal.bundleName}
          basePrice={catalogModal.basePrice}
        />
      )}

      {itemsModal && (
        <BundleItemsModal
          isOpen={true}
          onClose={() => setItemsModal(null)}
          bundleName={itemsModal.bundleName}
          items={itemsModal.items}
        />
      )}

      <header className="flex flex-col md:flex-row md:justify-between md:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Paket Menu</h2>
          <p className="text-gray-500 text-base">Buat paket bundling untuk meningkatkan penjualan.</p>
        </div>
        <Button onClick={() => navigate('/app/bundles/new')}>+ Buat Paket Baru</Button>
      </header>

      {/* Top Bar: Search & Filter Button */}
      <div className="flex flex-col sm:flex-row gap-3 relative z-40">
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
            placeholder="Cari nama paket..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        {/* Filter Button & Popover Container */}
        <div className="relative" ref={filterRef}>
          <button
            onClick={openFilters}
            className={`flex items-center px-4 py-2.5 rounded-lg border text-sm font-medium transition-colors shadow-sm ${
              isFilterOpen || activeFilterCount > 0
                ? 'bg-white border-indigo-500 text-indigo-600 ring-1 ring-indigo-500'
                : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50'
            }`}
          >
            <svg
              className={`w-5 h-5 mr-2 ${activeFilterCount > 0 ? 'text-indigo-600' : 'text-gray-400'}`}
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z"
              />
            </svg>
            Filter
            {activeFilterCount > 0 && (
              <svg className="w-3 h-3 ml-2 text-indigo-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
            )}
          </button>

          {/* Filter Popover */}
          {isFilterOpen && (
            <div className="absolute top-full right-0 mt-2 w-full sm:w-[400px] bg-white rounded-xl shadow-2xl border border-gray-100 p-6 z-50 animate-fade-in">
              <div className="space-y-4">
                {/* Category */}
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1.5">Kategori</label>
                  <select
                    value={tempFilters.category}
                    onChange={(e) => setTempFilters({ ...tempFilters, category: e.target.value })}
                    className="block w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 bg-white text-gray-900"
                  >
                    <option value="All">Semua Kategori</option>
                    {categories
                      .filter((c) => c !== 'All')
                      .map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                  </select>
                </div>

                {/* Status */}
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1.5">Status Paket</label>
                  <select
                    value={tempFilters.status}
                    onChange={(e) => setTempFilters({ ...tempFilters, status: e.target.value })}
                    className="block w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 bg-white text-gray-900"
                  >
                    <option value="all">Semua Status</option>
                    <option value="active">Aktif</option>
                    <option value="warning">Bermasalah</option>
                    <option value="inactive">Tidak Aktif (Arsip)</option>
                  </select>
                </div>

                {/* Price Range */}
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1.5">Rentang Harga</label>
                  <div className="flex items-center gap-2">
                    <div className="relative flex-1">
                      <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-400 text-xs">Rp</span>
                      <input
                        type="number"
                        placeholder="Min"
                        className="w-full pl-8 pr-3 py-2 text-sm border border-gray-300 rounded-md focus:ring-indigo-500 focus:border-indigo-500 bg-white text-gray-900"
                        value={tempFilters.priceMin}
                        onChange={(e) => setTempFilters({ ...tempFilters, priceMin: e.target.value })}
                      />
                    </div>
                    <span className="text-gray-400">-</span>
                    <div className="relative flex-1">
                      <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-400 text-xs">Rp</span>
                      <input
                        type="number"
                        placeholder="Max"
                        className="w-full pl-8 pr-3 py-2 text-sm border border-gray-300 rounded-md focus:ring-indigo-500 focus:border-indigo-500 bg-white text-gray-900"
                        value={tempFilters.priceMax}
                        onChange={(e) => setTempFilters({ ...tempFilters, priceMax: e.target.value })}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Popover Footer Actions */}
              <div className="mt-6 flex justify-between items-center pt-4 border-t border-gray-100">
                <button onClick={resetTempFilters} className="text-sm text-gray-500 hover:text-gray-800 font-medium px-2 py-1">
                  Reset
                </button>
                <div className="flex gap-2">
                  <Button variant="secondary" onClick={() => setIsFilterOpen(false)} className="text-sm">
                    Batal
                  </Button>
                  <Button onClick={applyFilters} className="text-sm">
                    Terapkan
                  </Button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Bulk Actions Bar */}
      {selectedIds.size > 0 && (
        <div className="bg-indigo-50 border border-indigo-100 rounded-lg px-4 py-3 flex items-center justify-between animate-fade-in shadow-sm">
          <div className="flex items-center gap-2">
            <span className="bg-indigo-600 text-white text-xs font-bold px-2 py-1 rounded-full">{selectedIds.size}</span>
            <span className="text-sm font-medium text-indigo-900">Paket Dipilih</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => handleBulkAction('activate')}
              className="px-3 py-1.5 bg-white border border-green-200 text-green-700 rounded-md text-sm font-medium hover:bg-green-50 transition-colors flex items-center gap-1"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
              Aktifkan
            </button>
            <button
              onClick={() => handleBulkAction('archive')}
              className="px-3 py-1.5 bg-white border border-orange-200 text-orange-700 rounded-md text-sm font-medium hover:bg-orange-50 transition-colors flex items-center gap-1"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4"
                />
              </svg>
              Arsipkan
            </button>
            <button
              onClick={() => handleBulkAction('delete')}
              className="px-3 py-1.5 bg-white border border-red-200 text-red-700 rounded-md text-sm font-medium hover:bg-red-50 transition-colors flex items-center gap-1"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                />
              </svg>
              Hapus
            </button>
          </div>
        </div>
      )}

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th scope="col" className="px-6 py-4 text-left w-12">
                  <input
                    type="checkbox"
                    className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500 w-5 h-5 cursor-pointer bg-white transition-all"
                    checked={isAllSelected}
                    ref={(input) => {
                      if (input) input.indeterminate = isIndeterminate;
                    }}
                    onChange={handleSelectAll}
                  />
                </th>
                <th scope="col" className="px-6 py-3 text-left text-sm font-medium text-gray-500 uppercase tracking-wider w-1/3">
                  Nama Paket
                </th>
                <th scope="col" className="px-6 py-3 text-left text-sm font-medium text-gray-500 uppercase tracking-wider">
                  Harga Jual
                </th>
                <th scope="col" className="px-6 py-3 text-left text-sm font-medium text-gray-500 uppercase tracking-wider">
                  Kategori
                </th>
                <th scope="col" className="px-6 py-3 text-center text-sm font-medium text-gray-500 uppercase tracking-wider">
                  Jumlah Item
                </th>
                <th scope="col" className="px-6 py-3 text-center text-sm font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">
                  Katalog
                </th>
                <th scope="col" className="px-6 py-3 text-right text-sm font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {paginatedBundles.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-gray-500">
                    <div className="flex flex-col items-center justify-center">
                      <svg className="w-12 h-12 text-gray-300 mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                      </svg>
                      <p className="text-lg font-medium text-gray-900">Tidak ada paket ditemukan</p>
                      <p className="text-sm text-gray-500">Coba ubah filter atau kata kunci pencarian.</p>
                    </div>
                  </td>
                </tr>
              ) : (
                paginatedBundles.map((bundle) => {
                  const isSelected = selectedIds.has(bundle.id);
                  const statusColor = getStatusColor(bundle);
                  const statusTitle = getStatusTitle(bundle);
                  const totalItemsCount = (bundle.items ?? []).reduce((acc, curr) => acc + (curr.quantity ?? 0), 0);

                  return (
                    <tr key={bundle.id} className={`hover:bg-gray-50 transition-colors ${isSelected ? 'bg-indigo-50/30' : ''}`}>
                      <td className="px-6 py-4 whitespace-nowrap w-12">
                        <input
                          type="checkbox"
                          className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500 w-5 h-5 cursor-pointer bg-white transition-all"
                          checked={isSelected}
                          onChange={() => handleSelectOne(bundle.id)}
                        />
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center group cursor-pointer" onClick={() => navigate(`/app/bundles/${bundle.id}`)}>
                          <div className="h-10 w-10 flex-shrink-0 mr-3 bg-gray-100 rounded-lg flex items-center justify-center border border-gray-200 overflow-hidden">
                            {bundle.image ? (
                              <img src={bundle.image} alt={bundle.name} className="w-full h-full object-cover" />
                            ) : (
                              <svg className="h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth={1.5}
                                  d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                                />
                              </svg>
                            )}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className={`w-2 h-2 rounded-full ${statusColor}`} title={statusTitle}></span>
                              <div className="text-sm font-medium text-gray-900 group-hover:text-indigo-600 transition-colors">{bundle.name}</div>
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">Rp {bundle.price.toLocaleString()}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                        {bundle.category} <span className="text-gray-300">/</span> {bundle.subCategory}
                      </td>
                      <td className="px-6 py-4 text-center">
                        <button
                          onClick={() => setItemsModal({ isOpen: true, bundleName: bundle.name, items: bundle.items })}
                          className="inline-flex items-center px-2.5 py-0.5 rounded-full text-sm font-medium bg-orange-100 text-orange-800 hover:bg-orange-200 transition-colors cursor-pointer"
                        >
                          {totalItemsCount} Items
                        </button>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-center">
                        <div className="flex justify-center">
                          <button
                            onClick={() =>
                              setCatalogModal({
                                isOpen: true,
                                bundleId: bundle.id,
                                bundleName: bundle.name,
                                catalogs: bundle.catalogs,
                                basePrice: bundle.price
                              })
                            }
                            className="inline-flex items-center px-2.5 py-0.5 rounded-full text-sm font-medium bg-orange-100 text-orange-800 hover:bg-orange-200 transition-colors cursor-pointer"
                          >
                            {bundle.catalogs.length} Katalog
                          </button>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <div className="flex items-center justify-end gap-3">
                          <button
                            className="text-gray-400 hover:text-blue-600 transition-colors"
                            title="Statistik"
                            onClick={() => setIsDevModalOpen(true)}
                          >
                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 01-2-2z"
                              />
                            </svg>
                          </button>

                          <button onClick={() => navigate(`/app/bundles/${bundle.id}`)} className="text-gray-400 hover:text-green-600 transition-colors" title="Edit">
                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"
                              />
                            </svg>
                          </button>

                          <button onClick={() => openSingleAction('delete', bundle)} className="text-gray-400 hover:text-red-600 transition-colors" title="Hapus">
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
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        {totalItems > 0 && (
          <div className="px-6 py-4 bg-white border-t border-gray-200 flex items-center justify-between">
            <span className="text-sm text-gray-700">
              Showing <span className="font-medium">{startIndex + 1}</span> to <span className="font-medium">{endIndex}</span> of{' '}
              <span className="font-medium">{totalItems}</span> entries
            </span>
            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
                disabled={currentPage === 1}
                className="!px-3 !py-1.5 text-xs"
              >
                Previous
              </Button>

              <div className="flex gap-1">
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                  <button
                    key={page}
                    onClick={() => setCurrentPage(page)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                      currentPage === page
                        ? 'bg-indigo-600 text-white border border-indigo-600'
                        : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
                    }`}
                  >
                    {page}
                  </button>
                ))}
              </div>

              <Button
                variant="secondary"
                onClick={() => setCurrentPage((prev) => Math.min(totalPages, prev + 1))}
                disabled={currentPage === totalPages}
                className="!px-3 !py-1.5 text-xs"
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
