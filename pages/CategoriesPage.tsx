import React, { useState, useMemo, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/Button';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';

// --- Types (UI) ---
export interface SubCategory {
  id: string;
  name: string;
  code: string;
  image?: string;
}

export interface Category {
  id: string;
  name: string;
  code: string;
  image?: string;
  subCategories: SubCategory[];
  businessId: string;
}

export interface ProductItem {
  id: string;
  sku: string;
  name: string;

  // legacy (kept for UI/search display + migration safety)
  category: string;
  subCategory: string;

  // ✅ new canonical ids
  categoryId?: string;
  subCategoryId?: string;

  price: number;
  status: 'active' | 'inactive';
  image?: string;
  type?: 'Menu' | 'Paket';
}

// --- Components ---
interface MoveOption {
  id: string;
  name: string;
  subCategories?: { id: string; name: string }[];
}

interface DeleteModalProps {
  isOpen: boolean;
  onClose: () => void;
  itemName?: string;
  itemCount: number;
  isSubCategory: boolean;
  moveOptions: MoveOption[];
  onConfirm: (targetId: string, targetSubId?: string) => void;
}

const DeleteConfirmationModal = ({
  isOpen,
  onClose,
  itemName,
  itemCount,
  isSubCategory,
  moveOptions,
  onConfirm
}: DeleteModalProps) => {
  const [selectedPrimary, setSelectedPrimary] = useState<string>('');
  const [selectedSecondary, setSelectedSecondary] = useState<string>('');

  useEffect(() => {
    if (isOpen) {
      setSelectedPrimary('');
      setSelectedSecondary('');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const hasItems = itemCount > 0;

  let canConfirm = !hasItems;
  if (hasItems) {
    if (selectedPrimary !== '') {
      const selectedCat = moveOptions.find((opt) => opt.id === selectedPrimary);
      if (selectedCat) {
        if (selectedCat.subCategories && selectedCat.subCategories.length > 0) {
          if (selectedSecondary !== '') canConfirm = true;
        } else {
          canConfirm = true;
        }
      }
    }
  }

  const selectedCategoryObj = moveOptions.find((opt) => opt.id === selectedPrimary);
  const showSubCategorySelect =
    hasItems &&
    selectedCategoryObj &&
    selectedCategoryObj.subCategories &&
    selectedCategoryObj.subCategories.length > 0;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-fade-in">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden transform transition-all scale-100">
        <div className="p-6">
          <div className="flex items-center gap-4 mb-4">
            <div
              className={`w-12 h-12 rounded-full flex items-center justify-center shrink-0 ${
                hasItems ? 'bg-orange-100' : 'bg-red-100'
              }`}
            >
              {hasItems ? (
                <svg className="w-6 h-6 text-orange-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                  />
                </svg>
              ) : (
                <svg className="w-6 h-6 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                  />
                </svg>
              )}
            </div>
            <div>
              <h3 className="text-lg font-bold text-gray-900">
                {hasItems ? 'Pindahkan Menu' : `Hapus ${isSubCategory ? 'Sub Kategori' : 'Kategori'}?`}
              </h3>
              <p className="text-sm text-gray-500">{itemName}</p>
            </div>
          </div>

          <div className="space-y-4">
            {hasItems ? (
              <>
                <div className="bg-orange-50 border border-orange-100 rounded-lg p-3 text-sm text-orange-800">
                  Kategori ini memiliki <strong>{itemCount} item (Menu/Paket)</strong>. Anda harus memindahkan item
                  tersebut sebelum menghapus kategori ini.
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Pilih Kategori Tujuan:</label>
                  <select
                    value={selectedPrimary}
                    onChange={(e) => {
                      setSelectedPrimary(e.target.value);
                      setSelectedSecondary('');
                    }}
                    className="block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm rounded-md border"
                  >
                    <option value="" disabled>
                      Pilih kategori...
                    </option>
                    {moveOptions.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.name}
                      </option>
                    ))}
                  </select>
                </div>

                {showSubCategorySelect && (
                  <div className="animate-fade-in">
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Pilih Sub Kategori Tujuan: <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={selectedSecondary}
                      onChange={(e) => setSelectedSecondary(e.target.value)}
                      className="block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm rounded-md border"
                      required
                    >
                      <option value="" disabled>
                        Pilih sub kategori...
                      </option>
                      {selectedCategoryObj?.subCategories?.map((sub) => (
                        <option key={sub.id} value={sub.id}>
                          {sub.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </>
            ) : (
              <p className="text-sm text-gray-600">
                Apakah Anda yakin ingin menghapus {isSubCategory ? 'sub kategori' : 'kategori'} ini? Tindakan ini tidak
                dapat dibatalkan.
              </p>
            )}
          </div>
        </div>

        <div className="p-4 bg-gray-50 flex gap-3 justify-end border-t border-gray-100">
          <Button variant="secondary" onClick={onClose}>
            Batal
          </Button>
          <Button
            onClick={() => onConfirm(hasItems ? selectedPrimary : '', hasItems ? selectedSecondary : undefined)}
            disabled={!canConfirm}
            variant={hasItems ? 'primary' : 'danger'}
          >
            {hasItems ? 'Pindahkan & Hapus' : 'Hapus Sekarang'}
          </Button>
        </div>
      </div>
    </div>
  );
};

interface MoveSubModalProps {
  isOpen: boolean;
  onClose: () => void;
  subCategoryName: string;
  currentParentName: string;
  parentOptions: Category[];
  onMove: (targetCategoryId: string) => void;
}

const MoveSubCategoryModal = ({
  isOpen,
  onClose,
  subCategoryName,
  currentParentName,
  parentOptions,
  onMove
}: MoveSubModalProps) => {
  const [selectedParentId, setSelectedParentId] = useState('');

  useEffect(() => {
    if (isOpen) setSelectedParentId('');
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-fade-in">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden">
        <div className="p-6">
          <div className="flex items-center gap-4 mb-4">
            <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center shrink-0">
              <svg className="w-6 h-6 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
              </svg>
            </div>
            <div>
              <h3 className="text-lg font-bold text-gray-900">Pindahkan Sub Kategori</h3>
              <p className="text-sm text-gray-500">
                {subCategoryName} <span className="text-gray-400 mx-1">from</span> {currentParentName}
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <div className="bg-blue-50 border border-blue-100 rounded-lg p-3 text-sm text-blue-800">
              Semua menu dan paket di dalam sub kategori ini akan ikut dipindahkan ke kategori induk yang baru.
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Pindahkan ke Kategori Induk:</label>
              <select
                value={selectedParentId}
                onChange={(e) => setSelectedParentId(e.target.value)}
                className="block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm rounded-md border"
              >
                <option value="" disabled>
                  Pilih kategori tujuan...
                </option>
                {parentOptions.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="p-4 bg-gray-50 flex gap-3 justify-end border-t border-gray-100">
          <Button variant="secondary" onClick={onClose}>
            Batal
          </Button>
          <Button onClick={() => onMove(selectedParentId)} disabled={!selectedParentId} variant="primary">
            Pindahkan
          </Button>
        </div>
      </div>
    </div>
  );
};

interface FormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: { name: string; code: string; image: string | null }) => void;
  initialData?: Category | SubCategory;
  isSubCategory?: boolean;
  parentCategoryName?: string;
}

const CategoryFormModal = ({ isOpen, onClose, onSave, initialData, isSubCategory, parentCategoryName }: FormModalProps) => {
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setName((initialData as any)?.name || '');
      setCode((initialData as any)?.code || '');
      setImagePreview((initialData as any)?.image || null);
    }
  }, [isOpen, initialData]);

  if (!isOpen) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const reader = new FileReader();
      reader.onload = (ev) => setImagePreview(ev.target?.result as string);
      reader.readAsDataURL(file);
    }
  };

  const handleSave = () => onSave({ name, code, image: imagePreview });

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-fade-in">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden">
        <div className="flex justify-between items-center p-4 border-b border-gray-100">
          <h3 className="text-lg font-bold text-gray-900">
            {initialData ? 'Edit' : 'Tambah'} {isSubCategory ? 'Sub Kategori' : 'Kategori'}
          </h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="p-6 space-y-4">
          {isSubCategory && (
            <div className="p-3 bg-gray-50 rounded-lg border border-gray-200 text-sm text-gray-600">
              Induk Kategori: <span className="font-bold text-gray-900">{parentCategoryName}</span>
            </div>
          )}

          <div className="flex items-center gap-4">
            <div
              onClick={() => fileInputRef.current?.click()}
              className="w-20 h-20 rounded-lg border-2 border-dashed border-gray-300 flex items-center justify-center cursor-pointer hover:bg-gray-50 overflow-hidden relative bg-gray-50"
            >
              {imagePreview ? (
                <img src={imagePreview} alt="Preview" className="w-full h-full object-cover" />
              ) : (
                <svg className="w-8 h-8 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                  />
                </svg>
              )}
              <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleFileChange} />
            </div>
            <div className="flex-1">
              <p className="text-sm font-medium text-gray-900">Foto {isSubCategory ? 'Sub Kategori' : 'Kategori'}</p>
              <p className="text-xs text-gray-500 mt-1">Format JPG/PNG. Disarankan rasio 1:1.</p>
              {imagePreview && (
                <button onClick={() => setImagePreview(null)} className="text-xs text-red-600 hover:text-red-800 mt-1">
                  Hapus Foto
                </button>
              )}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Nama {isSubCategory ? 'Sub Kategori' : 'Kategori'}
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500 text-sm"
              placeholder="Contoh: Makanan Berat"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Kode (Slug)</label>
            <input
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500 text-sm"
              placeholder="Contoh: FOOD-HEAVY"
            />
          </div>

          {!isSubCategory && (
            <div className="flex items-center gap-2">
              <input type="checkbox" id="show_pos" className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500" defaultChecked />
              <label htmlFor="show_pos" className="text-sm text-gray-700">
                Tampilkan di POS
              </label>
            </div>
          )}
        </div>

        <div className="p-4 bg-gray-50 flex justify-end gap-2 border-t border-gray-100">
          <Button variant="secondary" onClick={onClose}>
            Batal
          </Button>
          <Button onClick={handleSave}>Simpan</Button>
        </div>
      </div>
    </div>
  );
};

interface ItemsModalProps {
  isOpen: boolean;
  onClose: () => void;
  categoryName: string;
  items: ProductItem[];
}

const CategoryItemsModal = ({ isOpen, onClose, categoryName, items }: ItemsModalProps) => {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (isOpen) setSearchQuery('');
  }, [isOpen, categoryName]);

  const filteredItems = useMemo(() => {
    if (!searchQuery) return items;
    const lowerQuery = searchQuery.toLowerCase();
    return items.filter((item) => item.name.toLowerCase().includes(lowerQuery) || item.sku.toLowerCase().includes(lowerQuery));
  }, [items, searchQuery]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-fade-in">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[80vh]">
        <div className="flex justify-between items-center p-4 border-b border-gray-100 bg-gray-50">
          <div>
            <h3 className="text-lg font-bold text-gray-900">Daftar Menu & Paket</h3>
            <p className="text-xs text-gray-500">
              Kategori: <span className="font-semibold text-indigo-600">{categoryName}</span>
            </p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="p-4 border-b border-gray-100 bg-white">
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <svg className="h-4 w-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama menu atau SKU..."
              className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm bg-gray-50"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-0">
          {filteredItems.length === 0 ? (
            <div className="p-8 text-center text-gray-500">{searchQuery ? 'Tidak ada menu yang cocok dengan pencarian.' : 'Belum ada menu di kategori ini.'}</div>
          ) : (
            <table className="min-w-full divide-y divide-gray-100">
              <thead className="bg-gray-50 sticky top-0">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Item</th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase">Tipe</th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase">Status</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredItems.map((item) => (
                  <tr key={item.id} className="hover:bg-gray-50 cursor-pointer transition-colors">
                    <td className="px-6 py-3" onClick={() => navigate(item.type === 'Paket' ? `/app/bundles/${item.id}` : `/app/products/${item.id}`)}>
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
                    <td className="px-6 py-3 text-center">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                          item.type === 'Paket' ? 'bg-orange-100 text-orange-800' : 'bg-blue-100 text-blue-800'
                        }`}
                      >
                        {item.type}
                      </span>
                    </td>
                    <td className="px-6 py-3 text-center" onClick={() => navigate(item.type === 'Paket' ? `/app/bundles/${item.id}` : `/app/products/${item.id}`)}>
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                          item.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                        }`}
                      >
                        {item.status === 'active' ? 'Aktif' : 'Arsip'}
                      </span>
                    </td>
                    <td className="px-6 py-3 text-right">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          navigate(item.type === 'Paket' ? `/app/bundles/${item.id}` : `/app/products/${item.id}`);
                        }}
                        className="text-indigo-600 hover:text-indigo-900 text-xs font-medium"
                      >
                        Edit
                      </button>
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
        <button onClick={onClose} className="w-full py-2.5 bg-indigo-600 text-white font-medium rounded-lg hover:bg-indigo-700 transition-colors">
          Oke, Mengerti
        </button>
      </div>
    </div>
  );
};

// --- id helpers (camelCase + snake_case fallback) ---
const getCatId = (p: any) => p?.categoryId ?? p?.category_id ?? undefined;
const getSubId = (p: any) => p?.subCategoryId ?? p?.sub_category_id ?? undefined;

// --- Main Page Component ---
export const CategoriesPage = () => {
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [bundles, setBundles] = useState<ProductItem[]>([]);
  const [searchQuery, setSearchQuery] = useState('');

  const { activeBusiness } = useAuth();

  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());

  interface DeleteState {
    isOpen: boolean;
    targetId?: string;          // categoryId OR subCategoryId (if isSubCategory)
    itemName?: string;
    isSubCategory: boolean;
    itemCount: number;
    moveOptions: MoveOption[];
    parentCategoryId?: string;  // required for sub delete
  }

  const [deleteModal, setDeleteModal] = useState<DeleteState>({
    isOpen: false,
    isSubCategory: false,
    itemCount: 0,
    moveOptions: []
  });

  interface MoveSubState {
    isOpen: boolean;
    subCategory?: SubCategory;
    currentParentId?: string;
  }

  const [moveSubModal, setMoveSubModal] = useState<MoveSubState>({ isOpen: false });

  const [formModal, setFormModal] = useState<{ isOpen: boolean; data?: any; isSub?: boolean; parentName?: string }>({
    isOpen: false
  });
  const [itemsModal, setItemsModal] = useState<{ isOpen: boolean; categoryName: string; items: ProductItem[] }>({
    isOpen: false,
    categoryName: '',
    items: []
  });

  const [isDevModalOpen, setIsDevModalOpen] = useState(false);

  const normalizeCategories = (rows: any[]): Category[] => {
    return (rows ?? []).map((c) => {
      const subsRaw = Array.isArray(c?.subCategories) ? c.subCategories : [];
      const subs: SubCategory[] = subsRaw.map((s: any, idx: number) => ({
        id: String(s?.id ?? `SUB-${c?.id ?? 'CAT'}-${idx}`),
        name: String(s?.name ?? ''),
        code: String(s?.code ?? ''),
        image: s?.image ?? undefined
      }));
      return {
        id: String(c?.id ?? ''),
        name: String(c?.name ?? ''),
        code: String(c?.code ?? ''),
        image: c?.image ?? undefined,
        subCategories: subs,
        businessId: String(c?.businessId ?? '')
      };
    });
  };

  const mapProductsToUI = (rows: any[], type: 'Menu' | 'Paket'): ProductItem[] => {
    return (rows ?? []).map((p) => ({
      id: String(p?.id ?? ''),
      sku: String(p?.sku ?? ''),
      name: String(p?.name ?? ''),
      // legacy
      category: String(p?.category ?? ''),
      subCategory: String(p?.subCategory ?? ''),
      // ✅ ids
      categoryId: getCatId(p),
      subCategoryId: getSubId(p),
      price: Number(p?.price ?? 0),
      status: (p?.status === 'inactive' ? 'inactive' : 'active') as 'active' | 'inactive',
      image: p?.image ?? undefined,
      type
    }));
  };

  useEffect(() => {
    const fetchData = async () => {
      if (!activeBusiness?.id) return;

      const [catRes, prodRes, bndRes] = await Promise.all([
        api.categories.list({ businessId: activeBusiness.id }),
        api.products.list({ businessId: activeBusiness.id }),
        api.bundles.list({ businessId: activeBusiness.id })
      ]);

      const catData = normalizeCategories((catRes?.data as any[]) ?? []);
      setCategories(catData);

      setProducts(mapProductsToUI((prodRes?.data as any[]) ?? [], 'Menu'));
      setBundles(mapProductsToUI((bndRes?.data as any[]) ?? [], 'Paket'));
    };

    fetchData();
  }, [activeBusiness?.id]);

  const filteredCategories = useMemo(() => {
    if (!searchQuery) return categories;
    const q = searchQuery.toLowerCase();
    return categories.filter(
      (cat) =>
        cat.name.toLowerCase().includes(q) ||
        (cat.code || '').toLowerCase().includes(q) ||
        (cat.subCategories || []).some((sub) => sub.name.toLowerCase().includes(q))
    );
  }, [categories, searchQuery]);

  const toggleExpand = (id: string) => {
    const newSet = new Set(expandedIds);
    if (newSet.has(id)) newSet.delete(id);
    else newSet.add(id);
    setExpandedIds(newSet);
  };

  // ✅ count by IDs (fallback to names for legacy rows with missing IDs)
  const matchItem = (item: ProductItem, category: Category, sub?: SubCategory) => {
    const cId = item.categoryId;
    const sId = item.subCategoryId;

    if (cId) {
      if (cId !== category.id) return false;
      if (sub) return !!sId && sId === sub.id;
      return true;
    }

    // fallback legacy
    if (item.category !== category.name) return false;
    if (sub) return item.subCategory === sub.name;
    return true;
  };

  const countActiveItems = (category: Category, sub?: SubCategory) => {
    let count = 0;
    count += products.filter((p) => matchItem(p, category, sub) && p.status === 'active').length;
    count += bundles.filter((b) => matchItem(b, category, sub) && b.status === 'active').length;
    return count;
  };

  const countAllItems = (category: Category, sub?: SubCategory) => {
    let count = 0;
    count += products.filter((p) => matchItem(p, category, sub)).length;
    count += bundles.filter((b) => matchItem(b, category, sub)).length;
    return count;
  };

  const handleDeleteClick = (category: Category, subCategory?: SubCategory) => {
    const isSub = !!subCategory;
    const targetName = isSub ? subCategory!.name : category.name;
    const targetId = isSub ? subCategory!.id : category.id;

    const count = countAllItems(category, isSub ? subCategory : undefined);

    const moveOptions: MoveOption[] = categories
      .filter((c) => c.id !== category.id || (isSub && c.id === category.id))
      .map((c) => ({
        id: c.id,
        name: c.name,
        subCategories: (c.subCategories || [])
          .filter((s) => s.id !== targetId)
          .map((s) => ({ id: s.id, name: s.name }))
      }));

    setDeleteModal({
      isOpen: true,
      targetId,
      itemName: targetName,
      isSubCategory: isSub,
      itemCount: count,
      moveOptions,
      parentCategoryId: category.id
    });
  };

  // ✅ move items by IDs (and keep legacy name fields in sync for safety)
  const moveItems = async (opts: {
    fromCategoryId: string;
    fromSubCategoryId?: string;
    toCategoryId: string;
    toSubCategoryId?: string;
  }) => {
    const { fromCategoryId, fromSubCategoryId, toCategoryId, toSubCategoryId } = opts;

    const toCat = categories.find((c) => c.id === toCategoryId);
    const toSub = toCat?.subCategories?.find((s) => s.id === toSubCategoryId);

    const affectedProducts = products.filter((p) => {
      if (p.categoryId) {
        if (p.categoryId !== fromCategoryId) return false;
        if (fromSubCategoryId) return p.subCategoryId === fromSubCategoryId;
        return true;
      }
      // legacy fallback: best-effort by names (rare once ids are filled)
      const fromCatName = categories.find((c) => c.id === fromCategoryId)?.name ?? '';
      if (p.category !== fromCatName) return false;
      if (fromSubCategoryId) {
        const fromSubName =
          categories
            .find((c) => c.id === fromCategoryId)
            ?.subCategories?.find((s) => s.id === fromSubCategoryId)?.name ?? '';
        return p.subCategory === fromSubName;
      }
      return true;
    });

    const affectedBundles = bundles.filter((b) => {
      if (b.categoryId) {
        if (b.categoryId !== fromCategoryId) return false;
        if (fromSubCategoryId) return b.subCategoryId === fromSubCategoryId;
        return true;
      }
      const fromCatName = categories.find((c) => c.id === fromCategoryId)?.name ?? '';
      if (b.category !== fromCatName) return false;
      if (fromSubCategoryId) {
        const fromSubName =
          categories
            .find((c) => c.id === fromCategoryId)
            ?.subCategories?.find((s) => s.id === fromSubCategoryId)?.name ?? '';
        return b.subCategory === fromSubName;
      }
      return true;
    });

    const updatePayload = (orig: ProductItem) => {
      const nextSubId = toSubCategoryId ?? orig.subCategoryId;
      const nextCatName = toCat?.name ?? orig.category;
      const nextSubName = (toSub ? toSub.name : undefined) ?? orig.subCategory;

      return {
        // ✅ canonical
        categoryId: toCategoryId,
        subCategoryId: nextSubId,
        // legacy sync (optional, but avoids breaking other pages still reading names)
        category: nextCatName,
        subCategory: nextSubName
      } as any;
    };

    await Promise.all([
      ...affectedProducts.map((p) => api.products.update(p.id, updatePayload(p))),
      ...affectedBundles.map((b) => api.bundles.update(b.id, updatePayload(b)))
    ]);

    setProducts((prev) =>
      prev.map((p) => {
        const hit = affectedProducts.some((x) => x.id === p.id);
        return hit ? { ...p, ...updatePayload(p) } : p;
      })
    );

    setBundles((prev) =>
      prev.map((b) => {
        const hit = affectedBundles.some((x) => x.id === b.id);
        return hit ? { ...b, ...updatePayload(b) } : b;
      })
    );
  };

  const performDelete = async (targetId: string, targetSubId?: string) => {
    const deletingId = deleteModal.targetId;
    const isSubCategory = deleteModal.isSubCategory;
    const parentCategoryId = deleteModal.parentCategoryId;

    if (!deletingId) {
      setDeleteModal({ isOpen: false, isSubCategory: false, itemCount: 0, moveOptions: [] });
      return;
    }

    const parentCategory = categories.find((c) => c.id === parentCategoryId);

    // If items exist, we must move them first
    if (deleteModal.itemCount > 0 && parentCategory) {
      const toCat = categories.find((c) => c.id === targetId);
      const toSub = toCat?.subCategories?.find((s) => s.id === targetSubId);

      if (toCat) {
        await moveItems({
          fromCategoryId: parentCategory.id,
          fromSubCategoryId: isSubCategory ? deletingId : undefined,
          toCategoryId: toCat.id,
          toSubCategoryId: toSub ? toSub.id : undefined
        });
      }
    }

    // Delete category / subCategory
    if (isSubCategory && parentCategoryId && parentCategory) {
      const newSubs = (parentCategory.subCategories || []).filter((s) => s.id !== deletingId);
      await api.categories.update(parentCategoryId, { subCategories: newSubs } as any);
      setCategories((prev) => prev.map((c) => (c.id === parentCategoryId ? { ...c, subCategories: newSubs } : c)));
    } else {
      await api.categories.delete(deletingId);
      setCategories((prev) => prev.filter((c) => c.id !== deletingId));
    }

    setDeleteModal({ isOpen: false, isSubCategory: false, itemCount: 0, moveOptions: [] });
  };

  const handleMoveSubClick = (sub: SubCategory, parentId: string) => {
    setMoveSubModal({
      isOpen: true,
      subCategory: sub,
      currentParentId: parentId
    });
  };

  const performMoveSub = async (targetParentId: string) => {
    const { subCategory, currentParentId } = moveSubModal;
    if (!subCategory || !currentParentId) return;

    const oldParent = categories.find((c) => c.id === currentParentId);
    const newParent = categories.find((c) => c.id === targetParentId);

    if (oldParent && newParent) {
      const newOldSubs = (oldParent.subCategories || []).filter((s) => s.id !== subCategory.id);
      const newNewSubs = [...(newParent.subCategories || []), subCategory];

      await Promise.all([
        api.categories.update(currentParentId, { subCategories: newOldSubs } as any),
        api.categories.update(targetParentId, { subCategories: newNewSubs } as any),
        // ✅ move items by IDs (category changes, subCategoryId stays same)
        moveItems({
          fromCategoryId: oldParent.id,
          fromSubCategoryId: subCategory.id,
          toCategoryId: newParent.id,
          toSubCategoryId: subCategory.id
        })
      ]);

      setCategories((prev) => {
        const step1 = prev.map((c) => (c.id === currentParentId ? { ...c, subCategories: newOldSubs } : c));
        return step1.map((c) => (c.id === targetParentId ? { ...c, subCategories: newNewSubs } : c));
      });
    }

    setMoveSubModal({ isOpen: false });
  };

  const openEdit = (data: any, isSub: boolean = false, parentName: string = '') => {
    setFormModal({ isOpen: true, data, isSub, parentName });
  };

  const handleSaveCategory = async (formData: { name: string; code: string; image: string | null }) => {
    const { data: editingItem, isSub, parentName } = formModal;
    if (!activeBusiness?.id) return;

    if (isSub) {
      const parent = categories.find((c) => c.name === parentName);
      if (!parent) {
        setFormModal((prev) => ({ ...prev, isOpen: false }));
        return;
      }

      let newSubs = [...(parent.subCategories || [])];

      if (editingItem) {
        newSubs = newSubs.map((s) =>
          s.id === editingItem.id ? { ...s, name: formData.name, code: formData.code, image: formData.image ?? undefined } : s
        );
      } else {
        newSubs.push({
          id: `SUB-${Date.now()}`,
          name: formData.name,
          code: formData.code,
          image: formData.image ?? undefined
        });
      }

      await api.categories.update(parent.id, { subCategories: newSubs } as any);
      setCategories((prev) => prev.map((c) => (c.id === parent.id ? { ...c, subCategories: newSubs } : c)));
    } else {
      if (editingItem) {
        await api.categories.update(editingItem.id, {
          name: formData.name,
          code: formData.code,
          image: formData.image ?? undefined
        } as any);

        setCategories((prev) =>
          prev.map((c) =>
            c.id === editingItem.id ? { ...c, name: formData.name, code: formData.code, image: formData.image ?? undefined } : c
          )
        );
      } else {
        const payload = {
          name: formData.name,
          code: formData.code,
          image: formData.image ?? undefined,
          subCategories: [],
          businessId: activeBusiness.id
        };

        const res = await api.categories.create(payload as any);
        const created = normalizeCategories([res.data as any])[0];
        if (created?.id) setCategories((prev) => [...prev, created]);
      }
    }

    setFormModal((prev) => ({ ...prev, isOpen: false }));
  };

  const handleShowItems = (category: Category, subCategory?: SubCategory) => {
    const filteredProducts = products.filter((p) => matchItem(p, category, subCategory));
    const filteredBundles = bundles.filter((b) => matchItem(b, category, subCategory));
    const combinedItems = [...filteredProducts, ...filteredBundles];

    setItemsModal({
      isOpen: true,
      categoryName: subCategory ? `${category.name} > ${subCategory.name}` : category.name,
      items: combinedItems
    });
  };

  const moveSubParentOptions = useMemo(() => {
    if (!moveSubModal.currentParentId) return [];
    return categories.filter((c) => c.id !== moveSubModal.currentParentId);
  }, [categories, moveSubModal.currentParentId]);

  return (
    <div className="space-y-6">
      <FeatureDevelopmentModal isOpen={isDevModalOpen} onClose={() => setIsDevModalOpen(false)} />

      <DeleteConfirmationModal
        isOpen={deleteModal.isOpen}
        onClose={() => setDeleteModal({ ...deleteModal, isOpen: false })}
        itemName={deleteModal.itemName}
        itemCount={deleteModal.itemCount}
        isSubCategory={deleteModal.isSubCategory}
        moveOptions={deleteModal.moveOptions}
        onConfirm={performDelete}
      />

      <MoveSubCategoryModal
        isOpen={moveSubModal.isOpen}
        onClose={() => setMoveSubModal({ ...moveSubModal, isOpen: false })}
        subCategoryName={moveSubModal.subCategory?.name || ''}
        currentParentName={categories.find((c) => c.id === moveSubModal.currentParentId)?.name || ''}
        parentOptions={moveSubParentOptions}
        onMove={performMoveSub}
      />

      <CategoryFormModal
        isOpen={formModal.isOpen}
        onClose={() => setFormModal({ ...formModal, isOpen: false })}
        onSave={handleSaveCategory}
        initialData={formModal.data}
        isSubCategory={formModal.isSub}
        parentCategoryName={formModal.parentName}
      />

      <CategoryItemsModal
        isOpen={itemsModal.isOpen}
        onClose={() => setItemsModal({ ...itemsModal, isOpen: false })}
        categoryName={itemsModal.categoryName}
        items={itemsModal.items}
      />

      <header className="flex flex-col md:flex-row md:justify-between md:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Kategori</h2>
          <p className="text-gray-500 text-base">Atur pengelompokan menu dan paket untuk kemudahan pencarian.</p>
        </div>
        <Button onClick={() => setFormModal({ isOpen: true, isSub: false })}>+ Tambah Kategori</Button>
      </header>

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
            placeholder="Cari kategori atau kode..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th scope="col" className="px-6 py-4 text-left w-12"></th>
                <th scope="col" className="px-6 py-3 text-left text-sm font-medium text-gray-500 uppercase tracking-wider w-1/3">
                  Kategori
                </th>
                <th scope="col" className="px-6 py-3 text-left text-sm font-medium text-gray-500 uppercase tracking-wider w-1/4">
                  Kode
                </th>
                <th scope="col" className="px-6 py-3 text-center text-sm font-medium text-gray-500 uppercase tracking-wider w-1/6">
                  Active Item
                </th>
                <th scope="col" className="px-6 py-3 text-right text-sm font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredCategories.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-gray-500">
                    Tidak ada kategori ditemukan.
                  </td>
                </tr>
              ) : (
                filteredCategories.map((cat) => {
                  const isExpanded = expandedIds.has(cat.id);
                  const activeItemCount = countActiveItems(cat);

                  return (
                    <React.Fragment key={cat.id}>
                      <tr className="hover:bg-gray-50 transition-colors">
                        <td className="px-6 py-4 whitespace-nowrap text-right">
                          <button
                            onClick={() => toggleExpand(cat.id)}
                            className={`text-gray-400 hover:text-indigo-600 transition-transform ${isExpanded ? 'rotate-90' : ''}`}
                          >
                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                            </svg>
                          </button>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center group cursor-pointer" onClick={() => openEdit(cat)}>
                            <div className="h-10 w-10 flex-shrink-0 mr-3 bg-gray-100 rounded-lg flex items-center justify-center border border-gray-200 overflow-hidden">
                              {cat.image ? (
                                <img src={cat.image} alt={cat.name} className="w-full h-full object-cover" />
                              ) : (
                                <svg className="h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 6h16M4 10h16M4 14h16M4 18h16" />
                                </svg>
                              )}
                            </div>
                            <div>
                              <div className="flex items-center">
                                <span className="text-sm font-bold text-gray-900 group-hover:text-indigo-600 transition-colors">{cat.name}</span>
                              </div>
                              {cat.subCategories.length > 0 && <span className="text-xs text-gray-500">{cat.subCategories.length} Sub Kategori</span>}
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-sm font-mono text-gray-600">{cat.code}</td>
                        <td className="px-6 py-4 text-center">
                          <button
                            onClick={() => handleShowItems(cat)}
                            className="inline-flex items-center px-2.5 py-0.5 rounded-full text-sm font-medium bg-orange-100 text-orange-800 hover:bg-orange-200 transition-colors cursor-pointer"
                          >
                            {activeItemCount} Active
                          </button>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                          <div className="flex items-center justify-end gap-3">
                            <button
                              onClick={() => setFormModal({ isOpen: true, isSub: true, parentName: cat.name })}
                              className="text-gray-400 hover:text-indigo-600 transition-colors"
                              title="Tambah Sub Kategori"
                            >
                              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                              </svg>
                            </button>
                            <button className="text-gray-400 hover:text-blue-600 transition-colors" title="Statistik Performa" onClick={() => setIsDevModalOpen(true)}>
                              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth={2}
                                  d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 01-2-2z"
                                />
                              </svg>
                            </button>
                            <button onClick={() => openEdit(cat)} className="text-gray-400 hover:text-green-600 transition-colors" title="Edit">
                              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth={2}
                                  d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"
                                />
                              </svg>
                            </button>
                            <button onClick={() => handleDeleteClick(cat)} className="text-gray-400 hover:text-red-600 transition-colors" title="Hapus">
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

                      {isExpanded &&
                        cat.subCategories.length > 0 &&
                        cat.subCategories.map((sub) => {
                          const subActiveItemCount = countActiveItems(cat, sub);

                          return (
                            <tr key={sub.id} className="bg-gray-50/50 hover:bg-gray-100">
                              <td className="px-6 py-3 whitespace-nowrap pl-16"></td>
                              <td className="px-6 py-3">
                                <div className="flex items-center gap-2 pl-4 border-l-2 border-indigo-200 group cursor-pointer" onClick={() => openEdit(sub, true, cat.name)}>
                                  {sub.image ? (
                                    <img src={sub.image} alt={sub.name} className="w-8 h-8 rounded bg-gray-200 object-cover" />
                                  ) : (
                                    <div className="w-8 h-8 rounded bg-gray-100 flex items-center justify-center">
                                      <span className="text-[10px] text-gray-400">IMG</span>
                                    </div>
                                  )}
                                  <span className="text-sm font-medium text-gray-700 group-hover:text-indigo-600 transition-colors">{sub.name}</span>
                                </div>
                              </td>
                              <td className="px-6 py-3 text-sm font-mono text-gray-500">{sub.code}</td>
                              <td className="px-6 py-3 text-center">
                                <button
                                  onClick={() => handleShowItems(cat, sub)}
                                  className="inline-flex items-center px-2 py-0.5 rounded text-xs text-gray-600 hover:bg-gray-200 hover:text-gray-900 transition-colors border border-transparent hover:border-gray-300"
                                >
                                  {subActiveItemCount} Active
                                </button>
                              </td>
                              <td className="px-6 py-3 whitespace-nowrap text-right text-sm font-medium">
                                <div className="flex items-center justify-end gap-3 opacity-60 hover:opacity-100 transition-opacity">
                                  <button
                                    onClick={() => setFormModal({ isOpen: true, isSub: true, parentName: cat.name })}
                                    className="text-gray-400 hover:text-indigo-600 transition-colors invisible"
                                    title="Tambah Sub Kategori"
                                  >
                                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                                    </svg>
                                  </button>

                                  <button onClick={() => handleMoveSubClick(sub, cat.id)} className="text-gray-400 hover:text-blue-600 transition-colors" title="Pindahkan Sub Kategori">
                                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
                                    </svg>
                                  </button>

                                  <button onClick={() => openEdit(sub, true, cat.name)} className="text-gray-400 hover:text-green-600 transition-colors" title="Edit">
                                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                      <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth={2}
                                        d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"
                                      />
                                    </svg>
                                  </button>

                                  <button onClick={() => handleDeleteClick(cat, sub)} className="text-gray-400 hover:text-red-600 transition-colors" title="Hapus">
                                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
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

                      {isExpanded && cat.subCategories.length === 0 && (
                        <tr className="bg-gray-50">
                          <td colSpan={5} className="px-6 py-4 text-center text-sm text-gray-400 italic">
                            Belum ada sub kategori.
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
