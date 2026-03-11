// src/pages/AddBundlePage.tsx
import React, { useState, useRef, useEffect, useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button } from '../components/Button';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import type { Category, Product, Bundle } from '../types';

interface BundleItem {
  id: string;
  sku: string;
  name: string;
  unitPrice: number;
  quantity: number;
  image?: string;
  isDeleted?: boolean;
  isInactive?: boolean;
}

interface CreatableSelectProps {
  label: string;
  value: string;
  options: string[];
  onChange: (val: string) => void;
  placeholder?: string;
  disabled?: boolean;
  required?: boolean;
  newItemLabel?: string;
}

const CreatableSelect = ({
  label,
  value,
  options,
  onChange,
  placeholder,
  disabled,
  required,
  newItemLabel = 'sebagai kategori baru'
}: CreatableSelectProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [wrapperRef]);

  const filteredOptions = options.filter((opt) => opt.toLowerCase().includes(value.toLowerCase()));
  const isExactMatch = options.some((opt) => opt.toLowerCase() === value.toLowerCase());

  return (
    <div className="relative" ref={wrapperRef}>
      <label className="block text-sm font-medium text-gray-700 mb-1">
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      <div className="relative">
        <input
          type="text"
          required={required}
          disabled={disabled}
          value={value}
          onChange={(e) => {
            onChange(e.target.value);
            setIsOpen(true);
          }}
          onFocus={() => setIsOpen(true)}
          placeholder={placeholder}
          className={`w-full px-3 py-2 border rounded-lg focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm text-gray-900 ${
            disabled ? 'bg-gray-100 text-gray-400 cursor-not-allowed' : 'border-gray-300 bg-white'
          }`}
          autoComplete="off"
        />
        <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
          <svg
            className={`h-4 w-4 text-gray-400 transition-transform ${isOpen ? 'rotate-180' : ''}`}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </div>
      </div>

      {isOpen && !disabled && (
        <div className="absolute z-10 mt-1 w-full bg-white shadow-lg max-h-60 rounded-md py-1 text-base ring-1 ring-black ring-opacity-5 overflow-auto focus:outline-none sm:text-sm animate-fade-in">
          {filteredOptions.length > 0
            ? filteredOptions.map((opt) => (
                <div
                  key={opt}
                  className="cursor-pointer select-none relative py-2 pl-3 pr-9 hover:bg-indigo-50 text-gray-900"
                  onClick={() => {
                    onChange(opt);
                    setIsOpen(false);
                  }}
                >
                  {opt}
                </div>
              ))
            : null}

          {value && !isExactMatch && (
            <div
              className="cursor-pointer select-none relative py-2 pl-3 pr-9 text-indigo-600 font-medium hover:bg-indigo-50 border-t border-gray-50"
              onClick={() => {
                setIsOpen(false);
              }}
            >
              + Tambah "{value}" {newItemLabel}
            </div>
          )}

          {filteredOptions.length === 0 && !value && (
            <div className="cursor-default select-none relative py-2 pl-3 text-gray-400 italic">
              Ketik untuk mencari...
            </div>
          )}
        </div>
      )}
    </div>
  );
};

const ToggleSwitch = ({
  label,
  description,
  checked,
  onChange
}: {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (val: boolean) => void;
}) => {
  return (
    <div className="flex items-center justify-between py-4">
      <div className="flex-1 pr-4">
        <label className="text-sm font-medium text-gray-900 block">{label}</label>
        {description && <p className="text-xs text-gray-500 mt-1">{description}</p>}
      </div>
      <button
        type="button"
        onClick={() => onChange(!checked)}
        className={`${
          checked ? 'bg-indigo-600' : 'bg-gray-200'
        } relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2`}
        role="switch"
        aria-checked={checked}
      >
        <span
          aria-hidden="true"
          className={`${
            checked ? 'translate-x-5' : 'translate-x-0'
          } pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out`}
        />
      </button>
    </div>
  );
};

const AddItemsModal = ({
  isOpen,
  onClose,
  onAdd,
  existingIds,
  availableProducts
}: {
  isOpen: boolean;
  onClose: () => void;
  onAdd: (items: Product[]) => void;
  existingIds: Set<string>;
  availableProducts: Product[];
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedToAdd, setSelectedToAdd] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (isOpen) {
      setSearchQuery('');
      setSelectedToAdd(new Set());
    }
  }, [isOpen]);

  const filteredProducts = availableProducts.filter(
    (p) =>
      !existingIds.has(p.id) &&
      p.status === 'active' &&
      (p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (p.sku || '').toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const toggleSelection = (id: string) => {
    const newSet = new Set(selectedToAdd);
    if (newSet.has(id)) newSet.delete(id);
    else newSet.add(id);
    setSelectedToAdd(newSet);
  };

  const handleConfirm = () => {
    const itemsToAdd = availableProducts.filter((p) => selectedToAdd.has(p.id));
    onAdd(itemsToAdd);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-fade-in">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-lg overflow-hidden flex flex-col max-h-[80vh]">
        <div className="flex justify-between items-center p-4 border-b border-gray-100">
          <h3 className="text-lg font-bold text-gray-900">Tambahkan Menu ke Paket</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="p-4 border-b border-gray-100 bg-gray-50">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
            placeholder="Cari nama menu atau SKU..."
            autoFocus
          />
        </div>

        <div className="flex-1 overflow-y-auto p-2">
          {filteredProducts.length === 0 ? (
            <div className="p-8 text-center text-gray-500">
              {searchQuery ? 'Menu tidak ditemukan.' : 'Tidak ada menu tersedia.'}
            </div>
          ) : (
            filteredProducts.map((product) => {
              const isSelected = selectedToAdd.has(product.id);
              return (
                <div
                  key={product.id}
                  onClick={() => toggleSelection(product.id)}
                  className={`flex items-center gap-3 p-3 rounded-lg cursor-pointer transition-colors ${
                    isSelected ? 'bg-indigo-50 border border-indigo-200' : 'hover:bg-gray-50 border border-transparent'
                  }`}
                >
                  <div
                    className={`w-5 h-5 rounded border flex items-center justify-center ${
                      isSelected ? 'bg-indigo-600 border-indigo-600' : 'border-gray-300 bg-white'
                    }`}
                  >
                    {isSelected && (
                      <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                      </svg>
                    )}
                  </div>
                  <div className="w-10 h-10 bg-gray-200 rounded-md overflow-hidden shrink-0">
                    {product.image ? (
                      <img src={product.image} alt={product.name} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-gray-400">
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={1}
                            d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                          />
                        </svg>
                      </div>
                    )}
                  </div>
                  <div className="flex-1">
                    <div className="text-sm font-medium text-gray-900">{product.name}</div>
                    <div className="text-xs text-gray-500">SKU: {product.sku || '-'}</div>
                  </div>
                  <div className="text-sm font-medium text-gray-700">Rp {Number(product.price).toLocaleString()}</div>
                </div>
              );
            })
          )}
        </div>

        <div className="p-4 border-t border-gray-100 bg-white flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>
            Batal
          </Button>
          <Button onClick={handleConfirm} disabled={selectedToAdd.size === 0}>
            Tambahkan ({selectedToAdd.size})
          </Button>
        </div>
      </div>
    </div>
  );
};

export const AddBundlePage = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const { activeBusiness } = useAuth();
  const isEditMode = Boolean(id);
  const fileInputRef = useRef<HTMLInputElement>(null);
  

  const [availableProducts, setAvailableProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);

  const [formData, setFormData] = useState({
    name: '',
    sku: '',
    category: '',
    subCategory: '',
    description: '',
    bundlePrice: '',
    status: 'active' as 'active' | 'inactive',
    isTaxable: true,
    isServiceCharge: true
  });

  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [selectedItems, setSelectedItems] = useState<BundleItem[]>([]);
  const [dragActive, setDragActive] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [skuError, setSkuError] = useState<string | null>(null);

  const [previewMode, setPreviewMode] = useState<'detail' | 'list'>('detail');

  useEffect(() => {
    const loadData = async () => {
      if (!activeBusiness?.id) return;

      const [{ data: products }, { data: cats }] = await Promise.all([
        api.products.list({ businessId: activeBusiness.id }),
        api.categories.list({ businessId: activeBusiness.id })
      ]);

      const prodList = (products ?? []) as Product[];
      setAvailableProducts(prodList);
      setCategories((cats ?? []) as Category[]);

      if (isEditMode && id) {
        const { data: bundle } = await api.bundles.get(id);
        const foundBundle = bundle as Bundle | undefined;

        if (foundBundle) {
          setFormData((prev) => ({
            ...prev,
            name: foundBundle.name || '',
            sku: foundBundle.sku || '',
            category: foundBundle.category || '',
            subCategory: foundBundle.subCategory || '',
            description: foundBundle.description || '',
            bundlePrice: String(foundBundle.price ?? ''),
            status: (foundBundle.status as any) || 'active',
            isTaxable: true,
            isServiceCharge: true
          }));

          if (foundBundle.image) setImagePreview(foundBundle.image);

          const mappedItems: BundleItem[] = (foundBundle.items ?? []).map((bItem: any) => {
            const bySku = bItem?.sku ? prodList.find((p) => p.sku === bItem.sku) : undefined;
            const byId = !bySku && bItem?.id ? prodList.find((p) => p.id === bItem.id) : undefined;
            const product = bySku || byId;

            if (!product) {
              return {
                id: bItem?.id || `missing-${Math.random()}`,
                sku: bItem?.sku || 'DELETED',
                name: bItem?.name || 'Item Terhapus',
                unitPrice: 0,
                quantity: Number(bItem?.quantity || 1),
                image: undefined,
                isDeleted: true
              };
            }

            return {
              id: product.id,
              sku: product.sku,
              name: product.name,
              unitPrice: Number(product.price || 0),
              quantity: Number(bItem?.quantity || 1),
              image: product.image,
              isInactive: product.status === 'inactive'
            };
          });

          setSelectedItems(mappedItems);
        }
      }
    };

    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeBusiness?.id, isEditMode, id]);

  const totalItemValue = useMemo(() => {
    return selectedItems.filter((item) => !item.isDeleted).reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  }, [selectedItems]);

  const hasDeletedItems = useMemo(() => selectedItems.some((i) => i.isDeleted), [selectedItems]);

  const bundlePriceNum = Number(formData.bundlePrice) || 0;
  const isPriceWarning = bundlePriceNum > totalItemValue && totalItemValue > 0;
  const discountAmount = totalItemValue - bundlePriceNum;
  const discountPercentage = totalItemValue > 0 ? Math.round((discountAmount / totalItemValue) * 100) : 0;

  const handleAddItems = (products: Product[]) => {
    const newItems = products.map((p) => ({
      id: p.id,
      sku: p.sku,
      name: p.name,
      unitPrice: Number(p.price || 0),
      quantity: 1,
      image: p.image
    }));
    setSelectedItems((prev) => [...prev, ...newItems]);
  };

  const updateQuantity = (itemId: string, delta: number) => {
    setSelectedItems((prev) =>
      prev.map((item) => {
        if (item.id === itemId) {
          return { ...item, quantity: Math.max(1, item.quantity + delta) };
        }
        return item;
      })
    );
  };

  const removeItem = (itemId: string) => {
    setSelectedItems((prev) => prev.filter((i) => i.id !== itemId));
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    let newValue = value;

    if (name === 'name' && value.length > 40) return;
    if (name === 'description' && value.length > 150) return;

    if (name === 'bundlePrice' && newValue.length > 1 && newValue.startsWith('0')) {
      newValue = newValue.replace(/^0+/, '');
    }

    if (name === 'sku') setSkuError(null);

    setFormData((prev) => ({ ...prev, [name]: newValue }));
  };

  const handleCategoryChange = (val: string) => {
    setFormData((prev) => ({ ...prev, category: val, subCategory: '' }));
  };

  const handleSubCategoryChange = (val: string) => {
    setFormData((prev) => ({ ...prev, subCategory: val }));
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const reader = new FileReader();
      reader.onload = (ev) => setImagePreview(ev.target?.result as string);
      reader.readAsDataURL(file);
    }
  };

  const handleAutoGenerateSKU = async () => {
    if (!activeBusiness?.id) return;

    let prefix = 'PKT';
    if (formData.category) {
      prefix = formData.category.substring(0, 3).toUpperCase();
    } else if (formData.name) {
      prefix = formData.name.substring(0, 3).toUpperCase().replace(/\s/g, '');
    }

    const { data: bundles } = await api.bundles.list({ businessId: activeBusiness.id });
    const bundleList = (bundles ?? []) as Bundle[];

    let newSku = '';
    let isUnique = false;
    let attempts = 0;

    while (!isUnique && attempts < 50) {
      const randomNum = Math.floor(1000 + Math.random() * 9000);
      newSku = `${prefix}-${randomNum}`;

      const exists = bundleList.some((b) => b.sku === newSku && (!isEditMode || b.id !== id));
      if (!exists) isUnique = true;
      attempts++;
    }

    if (isUnique) {
      setFormData((prev) => ({ ...prev, sku: newSku }));
      setSkuError(null);
    } else {
      alert('Gagal meng-generate SKU unik. Silakan coba lagi atau isi manual.');
    }
  };

  const categoryOptions = useMemo(() => {
    const names = (categories || []).map((c) => c.name).filter(Boolean);
    return Array.from(new Set(names)).sort((a, b) => (a as string).localeCompare(b as string));
  }, [categories]);

  const subCategoryOptions = useMemo(() => {
    const selectedCat = (categories || []).find((c) => c.name === formData.category);
    const subsRaw = (selectedCat?.subCategories ?? []) as any[];
    const subs = subsRaw.map((s) => (typeof s === 'string' ? s : s?.name)).filter(Boolean) as string[];
    return Array.from(new Set(subs));
  }, [categories, formData.category]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!activeBusiness) {
      alert('Error: No active business found.');
      return;
    }

    if (!formData.name) {
      alert('Nama Paket wajib diisi.');
      return;
    }

    if (!formData.sku) {
      setSkuError('SKU wajib diisi.');
      return;
    }

    // default catalogs: keep stable & consistent with types (IDs)
    const { data: catalogs } = await api.catalogs.list({ businessId: activeBusiness.id });
    const defaultCatalogId = (catalogs ?? []).find((c: any) => c?.isActive)?.id || (catalogs?.[0] as any)?.id;

    const payload: Partial<Bundle> = {
      businessId: activeBusiness.id,
      name: formData.name,
      sku: formData.sku,
      category: formData.category,
      subCategory: formData.subCategory,
      description: formData.description,
      price: Number(formData.bundlePrice),
      originalPrice: totalItemValue,
      status: formData.status,
      image: imagePreview || undefined,
      items: selectedItems.map((item) => ({
        id: item.id,
        name: item.name,
        sku: item.sku,
        quantity: item.quantity,
        image: item.image
      })),
      catalogs: defaultCatalogId ? [defaultCatalogId] : []
    };

    if (isEditMode && id) {
      await api.bundles.update(id, payload);
    } else {
      await api.bundles.create(payload);
    }

    navigate('/app/bundles');
  };

  return (
    <div className="max-w-full pb-10">
      <AddItemsModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onAdd={handleAddItems}
        existingIds={new Set(selectedItems.map((i) => i.id))}
        availableProducts={availableProducts}
      />

      <header className="mb-6 flex flex-col md:flex-row md:justify-between md:items-center gap-4">
        <div className="flex items-center gap-4">
          <button onClick={() => navigate('/app/bundles')} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
            <svg className="w-5 h-5 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
          </button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{isEditMode ? 'Edit Paket Menu' : 'Buat Paket Baru'}</h1>
            <p className="text-sm text-gray-500">Atur komposisi dan harga spesial untuk paket bundling.</p>
          </div>
        </div>

        <div className="flex gap-3">
          <Button variant="secondary" type="button" onClick={() => navigate('/app/bundles')}>
            Batal
          </Button>
          <Button type="submit" form="bundle-form">
            Simpan Paket
          </Button>
        </div>
      </header>

      <form id="bundle-form" className="grid grid-cols-1 lg:grid-cols-4 gap-8 items-start" onSubmit={handleSubmit}>
        <div className="lg:col-span-3 space-y-6">
          <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900 border-b border-gray-100 pb-4 mb-4">Informasi Utama</h2>

            <div className="space-y-4">
              <div>
                <div className="flex justify-between">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Nama Paket <span className="text-red-500">*</span>
                  </label>
                  <span className={`text-xs ${formData.name.length === 40 ? 'text-red-500 font-bold' : 'text-gray-400'}`}>
                    {formData.name.length}/40
                  </span>
                </div>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm bg-white text-gray-900"
                  placeholder="Contoh: Paket Keluarga A"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
                  <select
                    name="status"
                    value={formData.status}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm bg-white text-gray-900"
                  >
                    <option value="active">Aktif</option>
                    <option value="inactive">Tidak Aktif (Arsip)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    SKU <span className="text-red-500">*</span>
                  </label>
                  <div className="flex">
                    <input
                      type="text"
                      name="sku"
                      required
                      value={formData.sku}
                      onChange={handleInputChange}
                      className={`flex-1 min-w-0 px-3 py-2 border rounded-l-lg focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm text-gray-900 bg-white ${
                        skuError ? 'border-red-500' : 'border-gray-300'
                      }`}
                      placeholder="Kode Unik"
                    />
                    <button
                      type="button"
                      onClick={handleAutoGenerateSKU}
                      className="bg-indigo-50 border border-l-0 border-gray-300 text-indigo-700 hover:bg-indigo-100 px-3 py-2 rounded-r-lg text-xs font-bold transition-colors flex items-center gap-1 whitespace-nowrap"
                      title="Generate SKU Otomatis"
                    >
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                        />
                      </svg>
                      Auto
                    </button>
                  </div>
                  {skuError && <p className="text-xs text-red-500 mt-1">{skuError}</p>}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <CreatableSelect
                  label="Kategori"
                  value={formData.category}
                  onChange={handleCategoryChange}
                  options={categoryOptions}
                  placeholder="Pilih atau ketik kategori baru"
                  required
                  newItemLabel="sebagai kategori baru"
                />

                <CreatableSelect
                  label="Sub Kategori"
                  value={formData.subCategory}
                  onChange={handleSubCategoryChange}
                  options={subCategoryOptions}
                  placeholder="Pilih atau ketik sub kategori"
                  disabled={!formData.category}
                  required
                  newItemLabel="sebagai sub kategori baru"
                />
              </div>

              <div>
                <div className="flex justify-between">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Deskripsi</label>
                  <span
                    className={`text-xs ${formData.description.length === 150 ? 'text-red-500 font-bold' : 'text-gray-400'}`}
                  >
                    {formData.description.length}/150
                  </span>
                </div>
                <textarea
                  name="description"
                  rows={2}
                  value={formData.description}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm bg-white text-gray-900"
                  placeholder="Jelaskan isi dan keuntungan paket ini..."
                />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-gray-200 shadow-sm relative z-20 overflow-hidden">
            <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
              <h2 className="text-lg font-semibold text-gray-900">Isi Paket</h2>
              <Button type="button" onClick={() => setIsModalOpen(true)} className="text-xs px-3 py-1.5 flex items-center gap-2">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                Tambahkan Menu
              </Button>
            </div>

            <div className="p-6 min-h-[100px]">
              {hasDeletedItems && (
                <div className="mb-4 p-3 bg-red-50 border border-red-100 rounded-lg flex items-start gap-3">
                  <svg className="w-5 h-5 text-red-500 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                    />
                  </svg>
                  <div>
                    <h4 className="text-sm font-bold text-red-800">Item Bermasalah</h4>
                    <p className="text-xs text-red-600 mt-1">
                      Beberapa menu dalam paket ini telah <strong>dihapus</strong> dari Menu Utama. Silakan hapus item tersebut dari daftar
                      di bawah agar paket dapat dijual kembali.
                    </p>
                  </div>
                </div>
              )}

              {selectedItems.length === 0 ? (
                <div className="text-center py-8 border-2 border-dashed border-gray-200 rounded-xl bg-gray-50">
                  <p className="text-gray-500 text-sm">Belum ada menu yang dipilih.</p>
                  <p className="text-gray-400 text-xs mt-1">Klik tombol "Tambahkan Menu" di atas.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {selectedItems.map((item, index) => (
                    <div
                      key={item.id}
                      className={`flex items-center gap-4 p-3 bg-white rounded-xl border shadow-sm transition-colors ${
                        item.isDeleted
                          ? 'border-red-300 bg-red-50/30'
                          : item.isInactive
                          ? 'border-gray-300 bg-gray-50 opacity-80'
                          : 'border-gray-200 hover:border-indigo-300'
                      }`}
                    >
                      <div className="w-6 h-6 flex items-center justify-center bg-gray-100 rounded-full text-xs font-bold text-gray-500 shrink-0">
                        {index + 1}
                      </div>

                      <div className="w-12 h-12 bg-gray-200 rounded-lg overflow-hidden shrink-0 relative">
                        {item.image ? (
                          <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-gray-400">
                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={1}
                                d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                              />
                            </svg>
                          </div>
                        )}
                        {item.isDeleted && (
                          <div className="absolute inset-0 bg-red-500/50 flex items-center justify-center">
                            <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                          </div>
                        )}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <div className={`text-sm font-bold truncate ${item.isDeleted ? 'text-red-600 line-through' : 'text-gray-900'}`}>
                            {item.name}
                          </div>
                          {item.isDeleted && (
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-red-100 text-red-700 uppercase">Terhapus</span>
                          )}
                          {item.isInactive && !item.isDeleted && (
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-gray-200 text-gray-600 uppercase">
                              Tidak Aktif
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-gray-500 font-mono mt-0.5">SKU: {item.sku || '-'}</div>
                        <div className="text-xs text-gray-500 mt-0.5">@ Rp {item.unitPrice.toLocaleString()}</div>
                      </div>

                      {!item.isDeleted ? (
                        <div className="flex items-center bg-gray-50 rounded-lg border border-gray-200 h-9">
                          <button
                            type="button"
                            onClick={() => updateQuantity(item.id, -1)}
                            className="px-3 h-full text-gray-600 hover:bg-gray-200 rounded-l-lg font-bold transition-colors"
                          >
                            -
                          </button>
                          <span className="px-2 text-sm font-bold w-8 text-center text-gray-900">{item.quantity}</span>
                          <button
                            type="button"
                            onClick={() => updateQuantity(item.id, 1)}
                            className="px-3 h-full text-gray-600 hover:bg-gray-200 rounded-r-lg font-bold transition-colors"
                          >
                            +
                          </button>
                        </div>
                      ) : (
                        <div className="text-xs text-red-500 italic px-2">Stok Hilang</div>
                      )}

                      <div className="text-sm font-bold text-gray-900 w-28 text-right">
                        {item.isDeleted ? '-' : `Rp ${(item.unitPrice * item.quantity).toLocaleString()}`}
                      </div>

                      <button
                        type="button"
                        onClick={() => removeItem(item.id)}
                        className={`p-2 rounded-full transition-colors ${
                          item.isDeleted ? 'bg-red-100 text-red-600 hover:bg-red-200' : 'text-gray-400 hover:text-red-500 hover:bg-red-50'
                        }`}
                        title={item.isDeleted ? 'Hapus item bermasalah' : 'Hapus item'}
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
                  ))}
                </div>
              )}
            </div>

            <div className="p-6 border-t border-gray-100 bg-white">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-end">
                <div className="space-y-3">
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-gray-500">Total Harga Normal</span>
                    <div className="text-right">
                      <span className="text-gray-900 font-medium decoration-dotted underline decoration-gray-300">
                        Rp {totalItemValue.toLocaleString()}
                      </span>
                      {hasDeletedItems && <div className="text-[10px] text-red-500 mt-0.5">*Tidak termasuk item terhapus</div>}
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center gap-1 mb-1">
                      <label className="block text-sm font-bold text-gray-900">
                        Harga Default Paket <span className="text-red-500">*</span>
                      </label>
                      <div className="group relative flex items-center">
                        <svg className="w-4 h-4 text-gray-400 cursor-help" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        <div className="absolute left-1/2 -translate-x-1/2 bottom-full mb-2 w-48 p-2 bg-gray-800 text-white text-xs rounded shadow-lg opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-10 text-center">
                          Harga pada tiap cabang dan channel dapat disesuaikan lagi nantinya.
                          <div className="absolute left-1/2 -translate-x-1/2 top-full border-4 border-transparent border-t-gray-800"></div>
                        </div>
                      </div>
                    </div>
                    <div className="relative">
                      <span className="absolute left-3 top-2 text-gray-500 text-sm">Rp</span>
                      <input
                        type="number"
                        name="bundlePrice"
                        min="1"
                        required
                        value={formData.bundlePrice}
                        onChange={handleInputChange}
                        className={`w-full pl-9 pr-4 py-2 border rounded-lg outline-none transition-all font-semibold ${
                          isPriceWarning ? 'border-red-300 focus:ring-1 focus:ring-red-500 text-red-600' : 'border-gray-300 focus:ring-1 focus:ring-indigo-500 text-gray-900'
                        }`}
                        placeholder="0"
                      />
                    </div>
                    {isPriceWarning && <p className="text-xs text-red-500 mt-1">Harga paket tidak boleh lebih mahal dari total harga normal.</p>}
                  </div>
                </div>

                <div className="bg-gray-50 rounded-lg p-3 border border-gray-100 flex items-center justify-between">
                  <div>
                    <span className="block text-xs text-gray-500 mb-0.5">Hemat</span>
                    <span className="block text-sm font-bold text-green-600">{discountAmount > 0 ? `Rp ${discountAmount.toLocaleString()}` : '-'}</span>
                  </div>
                  <div className="text-right">
                    <span className="block text-xs text-gray-500 mb-0.5">Diskon</span>
                    <span className="block text-sm font-bold text-green-600">{discountPercentage > 0 ? `${discountPercentage}%` : '-'}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm h-full flex flex-col">
              <h2 className="text-lg font-semibold text-gray-900 border-b border-gray-100 pb-4 mb-4">Foto Paket</h2>

              <div className="flex flex-col gap-4 flex-1">
                <div className="w-full">
                  <div
                    className={`relative w-full aspect-video rounded-xl border-2 border-dashed flex flex-col items-center justify-center cursor-pointer transition-all overflow-hidden bg-white ${
                      dragActive ? 'border-indigo-500 bg-indigo-50' : 'border-gray-300 hover:border-gray-400 hover:bg-gray-50'
                    }`}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleFileChange} />

                    {imagePreview ? (
                      <div className="relative w-full h-full group">
                        <img src={imagePreview} alt="Preview" className="w-full h-full object-cover" />
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center text-white">
                          <p className="font-medium text-sm">Ganti Foto</p>
                        </div>
                      </div>
                    ) : (
                      <div className="text-center p-6">
                        <svg className="w-8 h-8 text-gray-400 mx-auto mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                          />
                        </svg>
                        <p className="text-xs text-gray-500">Klik untuk upload foto paket</p>
                      </div>
                    )}
                  </div>
                  {imagePreview && (
                    <button
                      type="button"
                      onClick={() => {
                        setImagePreview(null);
                        if (fileInputRef.current) fileInputRef.current.value = '';
                      }}
                      className="mt-3 text-xs text-red-600 hover:text-red-800 font-medium"
                    >
                      Hapus Gambar
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm h-full">
              <h2 className="text-lg font-semibold text-gray-900 border-b border-gray-100 pb-4 mb-2">Biaya Lainnya</h2>
              <div className="divide-y divide-gray-100">
                <ToggleSwitch
                  label="Kena Pajak"
                  description="Paket ini akan masuk perhitungan Pajak"
                  checked={formData.isTaxable}
                  onChange={(val) => setFormData((prev) => ({ ...prev, isTaxable: val }))}
                />
                <ToggleSwitch
                  label="Service Charge"
                  description="Paket ini akan masuk perhitungan Service Charge"
                  checked={formData.isServiceCharge}
                  onChange={(val) => setFormData((prev) => ({ ...prev, isServiceCharge: val }))}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-1">
          <div className="sticky top-24">
            <div className="flex items-center justify-between gap-2 mb-4">
              <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">Preview</span>
              <div className="flex bg-gray-200 p-0.5 rounded-lg">
                <button
                  type="button"
                  onClick={() => setPreviewMode('detail')}
                  className={`px-3 py-1 rounded-md text-[10px] font-bold transition-all ${previewMode === 'detail' ? 'bg-white shadow-sm' : 'text-gray-500'}`}
                >
                  Detail
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewMode('list')}
                  className={`px-3 py-1 rounded-md text-[10px] font-bold transition-all ${previewMode === 'list' ? 'bg-white shadow-sm' : 'text-gray-500'}`}
                >
                  List
                </button>
              </div>
            </div>

            <div className="w-full mx-auto bg-white rounded-[2rem] border-[8px] border-gray-900 overflow-hidden shadow-2xl h-[600px] flex flex-col relative font-inter">
              <div className="h-6 bg-black w-full absolute top-0 z-20 flex justify-between items-center px-4">
                <div className="text-[10px] text-white">9:41</div>
                <div className="w-10 h-2 bg-white rounded-sm"></div>
              </div>

              <div className="flex-1 overflow-y-auto bg-gray-50 pb-20 scrollbar-hide pointer-events-none select-none">
                {previewMode === 'detail' ? (
                  <div className="bg-white min-h-full">
                    <div className="h-64 bg-gray-100 relative">
                      {imagePreview ? (
                        <img src={imagePreview} alt="Preview" className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-gray-300 bg-gray-100 text-xs">No Image</div>
                      )}
                      <div className="absolute top-4 left-4 bg-orange-500 text-white text-[10px] font-bold px-2 py-1 rounded shadow-sm">
                        HEMAT {discountPercentage}%
                      </div>
                    </div>
                    <div className="relative -mt-6 bg-white rounded-t-3xl p-5">
                      <div className="flex justify-between items-start mb-2">
                        <h3 className="text-lg font-bold text-gray-900 flex-1 leading-snug">{formData.name || 'Nama Paket'}</h3>
                        <div className="text-right pl-2">
                          {discountAmount > 0 && <div className="text-[10px] text-gray-400 line-through">Rp {totalItemValue.toLocaleString()}</div>}
                          <div className="text-xl font-bold text-orange-600 whitespace-nowrap">Rp {Number(formData.bundlePrice).toLocaleString()}</div>
                        </div>
                      </div>
                      <p className="text-sm text-gray-500 mb-6 leading-relaxed">{formData.description || 'Deskripsi paket...'}</p>

                      <h4 className="font-bold text-gray-900 text-sm mb-3">Isi Paket Ini:</h4>
                      <div className="space-y-3">
                        {selectedItems.map((item) => (
                          <div key={item.id} className="flex gap-3 bg-gray-50 p-2 rounded-lg border border-gray-100">
                            <div className="w-10 h-10 bg-gray-200 rounded-md overflow-hidden shrink-0">
                              {item.image && <img src={item.image} className="w-full h-full object-cover" />}
                            </div>
                            <div className="flex-1">
                              <div className={`text-xs font-bold ${item.isDeleted ? 'text-red-500 line-through' : 'text-gray-800'}`}>{item.name}</div>
                              <div className="text-[10px] text-gray-500">{item.quantity}x porsi</div>
                            </div>
                          </div>
                        ))}
                        {selectedItems.length === 0 && <div className="text-xs text-gray-400 italic">Belum ada item...</div>}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="pt-10 px-3">
                    <div className="bg-white p-3 rounded-xl border border-orange-500 ring-1 ring-orange-500 shadow-sm flex gap-3 relative overflow-hidden">
                      <div className="absolute top-0 right-0 bg-orange-500 text-white text-[8px] font-bold px-2 py-0.5 rounded-bl-lg">Promo</div>
                      <div className="w-20 h-20 bg-gray-100 rounded-lg shrink-0 overflow-hidden">{imagePreview && <img src={imagePreview} className="w-full h-full object-cover" />}</div>
                      <div className="flex-1 flex flex-col justify-between">
                        <div>
                          <h4 className="font-bold text-gray-900 text-sm leading-tight">{formData.name || 'Nama Paket'}</h4>
                          <p className="text-[10px] text-gray-400 mt-1 line-clamp-2">{formData.description || 'Deskripsi singkat...'}</p>
                        </div>
                        <div className="flex justify-between items-end">
                          <div>
                            {discountAmount > 0 && <span className="text-[9px] text-gray-400 line-through block">Rp {totalItemValue.toLocaleString()}</span>}
                            <span className="font-bold text-orange-600 text-sm">Rp {Number(formData.bundlePrice).toLocaleString()}</span>
                          </div>
                          <button className="w-6 h-6 rounded-full bg-orange-600 text-white flex items-center justify-center font-bold text-xs">+</button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
};
