// src/pages/AddProductPage.tsx
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button } from '../components/Button';
import type { OptionGroup, Category } from '../types';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

// --- UI Helper Components ---
const ToggleSwitch = ({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) => (
  <button
    type="button"
    onClick={() => onChange(!checked)}
    className={`${
      checked ? 'bg-indigo-600' : 'bg-gray-200'
    } relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none`}
  >
    <span
      className={`${
        checked ? 'translate-x-5' : 'translate-x-0'
      } pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out`}
    />
  </button>
);

const OptionGroupSelectionModal = ({
  isOpen,
  onClose,
  onAdd,
  businessId,
  existingIds,
}: {
  isOpen: boolean;
  onClose: () => void;
  onAdd: (groups: OptionGroup[]) => void;
  businessId: string;
  existingIds: Set<string>;
}) => {
  const [groups, setGroups] = useState<OptionGroup[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isOpen || !businessId) return;
    setLoading(true);
    api.optionGroups
      .list({ businessId })
      .then((res) => setGroups((res.data || []) as OptionGroup[]))
      .finally(() => setLoading(false));
  }, [isOpen, businessId]);

  if (!isOpen) return null;

  const availableGroups = groups.filter((g) => !existingIds.has(g.id));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-fade-in">
      <div className="bg-white p-6 rounded-xl shadow-xl max-w-md w-full flex flex-col max-h-[80vh]">
        <h3 className="font-bold text-lg mb-4">Pilih Grup Opsi</h3>

        <div className="flex-1 overflow-y-auto min-h-[200px] space-y-2">
          {loading ? (
            <p className="text-gray-500 text-center py-4">Memuat...</p>
          ) : availableGroups.length === 0 ? (
            <p className="text-gray-500 text-center py-4 text-sm">
              Tidak ada grup opsi tersedia atau semua sudah dipilih.
            </p>
          ) : (
            availableGroups.map((group) => (
              <div
                key={group.id}
                className="flex justify-between items-center p-3 border rounded-lg hover:bg-gray-50 cursor-pointer"
                onClick={() => {
                  onAdd([group]);
                  onClose();
                }}
              >
                <div>
                  <p className="font-medium text-gray-900">{group.name}</p>
                  <p className="text-xs text-gray-500">
                    {group.type} • {group.options.length} opsi
                  </p>
                </div>
                <span className="text-indigo-600 font-bold">+</span>
              </div>
            ))
          )}
        </div>

        <div className="flex justify-end gap-2 mt-4 pt-4 border-t">
          <Button variant="secondary" onClick={onClose}>
            Tutup
          </Button>
        </div>
      </div>
    </div>
  );
};

// --- Category helpers (Supabase: categories have subCategories array) ---
type SubCategoryItem = { id: string; name: string; code?: string };

const getCatId = (c: any) => String(c?.id ?? '');
const getCatName = (c: any) => String(c?.name ?? '');
const getCatBusinessId = (c: any) => c?.businessId ?? c?.business_id ?? null;

const isEmpty = (v: any) => v === null || v === undefined || String(v).trim() === '';

export const AddProductPage = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const { activeBusiness } = useAuth();
  const isEditMode = Boolean(id);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [formData, setFormData] = useState({
    name: '',
    sku: '',
    category: '',
    subCategory: '',
    categoryId: '',
    subCategoryId: '',
    description: '',
    price: '',
    status: 'active',
    isTaxable: true,
    isServiceCharge: true,
  });

  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [skuError, setSkuError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  // Option Groups State
  const [selectedOptionGroups, setSelectedOptionGroups] = useState<OptionGroup[]>([]);
  const [isOptionGroupModalOpen, setIsOptionGroupModalOpen] = useState(false);

  // Categories State
  const [allCategories, setAllCategories] = useState<Category[]>([]);
  const [loadingCategories, setLoadingCategories] = useState(false);

  const categories = useMemo(() => (allCategories || []) as any[], [allCategories]);

  const categoryOptions = useMemo(() => {
    const bizId = activeBusiness?.id;
    return categories.filter((c) => {
      const cb = getCatBusinessId(c);
      return !bizId || cb === null || cb === undefined ? true : String(cb) === String(bizId);
    });
  }, [categories, activeBusiness?.id]);

  const selectedCategoryObj = useMemo(() => {
    if (!formData.categoryId) return null;
    return categoryOptions.find((c) => String(getCatId(c)) === String(formData.categoryId)) ?? null;
  }, [categoryOptions, formData.categoryId]);

  const subCategoryOptions: SubCategoryItem[] = useMemo(() => {
    const arr = (selectedCategoryObj as any)?.subCategories;
    return Array.isArray(arr) ? (arr as SubCategoryItem[]) : [];
  }, [selectedCategoryObj]);

  const selectedSubCategoryObj = useMemo(() => {
    if (!formData.subCategoryId) return null;
    return subCategoryOptions.find((s) => String(s?.id) === String(formData.subCategoryId)) ?? null;
  }, [subCategoryOptions, formData.subCategoryId]);

  // Load categories
  useEffect(() => {
    if (!activeBusiness?.id) return;
    setLoadingCategories(true);
    api.categories
      .list({ businessId: activeBusiness.id })
      .then((res) => setAllCategories((res.data || []) as Category[]))
      .finally(() => setLoadingCategories(false));
  }, [activeBusiness?.id]);

  // Load product & option groups (edit mode)
  useEffect(() => {
    const run = async () => {
      if (!activeBusiness?.id) return;

      // keep categories warmed for mapping (safe)
      if (!allCategories.length) {
        try {
          const cats = await api.categories.list({ businessId: activeBusiness.id });
          setAllCategories((cats.data || []) as Category[]);
        } catch {}
      }

      if (!isEditMode || !id) return;

      const productRes = await api.products.get(id);
      const prod: any = productRes.data;
      if (!prod) return;

      setFormData((prev) => ({
        ...prev,
        name: prod.name ?? '',
        sku: prod.sku ?? '',
        category: prod.category ?? '',
        subCategory: prod.subCategory ?? prod['subCategory'] ?? '',
        categoryId: prod.categoryId ?? prod['categoryId'] ?? '',
        subCategoryId: prod.subCategoryId ?? prod['subCategoryId'] ?? '',
        description: prod.description ?? '',
        price: prod.price != null ? String(prod.price) : '',
        status: prod.status || 'active',
        isTaxable: prod.isTaxable ?? true,
        isServiceCharge: prod.isServiceCharge ?? true,
      }));

      if (prod.image) setImagePreview(prod.image);

      const groupsRes = await api.optionGroups.list({ businessId: activeBusiness.id });
      const allGroups = (groupsRes.data || []) as OptionGroup[];
      const productGroupIds = prod.optionGroups || prod['optionGroups'] || [];
      const linkedGroups = allGroups.filter((g: any) => {
        const isLinkedByProduct = Array.isArray(productGroupIds) && productGroupIds.includes(g.id);
        const isLinkedByGroup = g.linkedProducts?.some((p: any) => p.id === id);
        return isLinkedByProduct || isLinkedByGroup;
      });
      setSelectedOptionGroups(linkedGroups);
    };

    run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isEditMode, id, activeBusiness?.id]);

  // Heal old data: if only names exist, map to ids using categories.subCategories array
  useEffect(() => {
    if (!categoryOptions.length) return;

    // category name -> categoryId
    if (!formData.categoryId && !isEmpty(formData.category)) {
      const hit = categoryOptions.find((c: any) => getCatName(c).toLowerCase() === String(formData.category).toLowerCase());
      if (hit) {
        setFormData((p) => ({
          ...p,
          categoryId: getCatId(hit),
          category: getCatName(hit),
          subCategoryId: '',
          subCategory: '',
        }));
      }
    }

    // subCategory name -> subCategoryId (under selected category)
    if (formData.categoryId && !formData.subCategoryId && !isEmpty(formData.subCategory)) {
      const cat = categoryOptions.find((c: any) => String(getCatId(c)) === String(formData.categoryId));
      const subs = Array.isArray((cat as any)?.subCategories) ? ((cat as any).subCategories as SubCategoryItem[]) : [];
      const hit = subs.find((s) => String(s?.name || '').toLowerCase() === String(formData.subCategory).toLowerCase());
      if (hit) {
        setFormData((p) => ({ ...p, subCategoryId: String(hit.id), subCategory: String(hit.name) }));
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [categoryOptions]);

  // keep names synced from IDs
  useEffect(() => {
    if (!formData.categoryId) return;
    const nm = selectedCategoryObj ? getCatName(selectedCategoryObj) : '';
    if (nm) setFormData((p) => (p.category === nm ? p : { ...p, category: nm }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [formData.categoryId, selectedCategoryObj]);

  useEffect(() => {
    if (!formData.subCategoryId) return;
    const nm = selectedSubCategoryObj ? String(selectedSubCategoryObj?.name ?? '') : '';
    if (nm) setFormData((p) => (p.subCategory === nm ? p : { ...p, subCategory: nm }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [formData.subCategoryId, selectedSubCategoryObj]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    let newValue = value;
    if (name === 'price' && newValue.length > 1 && newValue.startsWith('0')) newValue = newValue.replace(/^0+/, '');
    setFormData((prev) => ({ ...prev, [name]: newValue }));
  };

  const handleCategoryChange = (categoryId: string) => {
    const cat = categoryOptions.find((c: any) => String(getCatId(c)) === String(categoryId)) ?? null;
    setFormData((prev) => ({
      ...prev,
      categoryId: categoryId || '',
      category: cat ? getCatName(cat) : '',
      subCategoryId: '',
      subCategory: '',
    }));
  };

  const handleSubCategoryChange = (subId: string) => {
    const sub = subCategoryOptions.find((s) => String(s?.id) === String(subId)) ?? null;
    setFormData((prev) => ({
      ...prev,
      subCategoryId: subId || '',
      subCategory: sub ? String(sub.name) : '',
    }));
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || !e.target.files[0]) return;
    const file = e.target.files[0];

    setIsUploading(true);
    try {
      const publicUrl = await api.storage.upload('item_menu', `products/${Date.now()}-${file.name}`, file);
      setImagePreview(publicUrl);
    } catch (err: any) {
      alert('Gagal mengupload gambar: ' + (err?.message || String(err)));
    } finally {
      setIsUploading(false);
    }
  };

  const handleAutoGenerateSKU = async () => {
    const catName = formData.category || (selectedCategoryObj ? getCatName(selectedCategoryObj) : '');
    let prefix = 'ITM';
    if (catName) prefix = catName.substring(0, 3).toUpperCase();

    const res = await api.products.list({ businessId: activeBusiness?.id });
    const existingProducts = (res.data || []) as any[];

    let newSku = '';
    let isUnique = false;
    let attempts = 0;

    while (!isUnique && attempts < 50) {
      const randomNum = Math.floor(1000 + Math.random() * 9000);
      newSku = `${prefix}-${randomNum}`;
      const exists = existingProducts.some((p: any) => String(p?.sku || '').toLowerCase() === newSku.toLowerCase());
      if (!exists) isUnique = true;
      attempts++;
    }

    if (isUnique) {
      setFormData((prev) => ({ ...prev, sku: newSku }));
      setSkuError(null);
    }
  };

  const removeOptionGroup = (groupId: string) => {
    setSelectedOptionGroups((prev) => prev.filter((g) => g.id !== groupId));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSkuError(null);

    if (!activeBusiness?.id) {
      alert('Error: No active business found.');
      return;
    }

    if (!formData.sku || formData.sku.trim() === '') {
      setSkuError('SKU wajib diisi.');
      return;
    }

    if (!formData.categoryId) {
      alert('Kategori wajib dipilih dari dropdown.');
      return;
    }

    setIsSubmitting(true);

    try {
      const res = await api.products.list({ businessId: activeBusiness.id });
      const existingProducts = (res.data || []) as any[];

      const duplicateSKU = existingProducts.find(
        (p: any) =>
          String(p?.sku || '').toLowerCase() === formData.sku.toLowerCase() && String(p?.id || '') !== String(id || '')
      );

      if (duplicateSKU) {
        setSkuError(`SKU "${formData.sku}" sudah digunakan oleh menu: ${duplicateSKU.name}`);
        return;
      }

      const payload: any = {
        name: formData.name,
        sku: formData.sku,
        price: Number(formData.price || 0),
        description: formData.description || null,
        status: formData.status,
        isTaxable: formData.isTaxable,
        isServiceCharge: formData.isServiceCharge,

        businessId: activeBusiness.id,

        category: formData.category || (selectedCategoryObj ? getCatName(selectedCategoryObj) : ''),
        subCategory: formData.subCategory || (selectedSubCategoryObj ? String(selectedSubCategoryObj.name) : null),
        categoryId: formData.categoryId,
        subCategoryId: formData.subCategoryId || null,

        image: imagePreview,
        optionGroups: selectedOptionGroups.map((g) => g.id),
        catalogs: ['Menu Dine-In Standar'],
      };

      if (isEditMode && id) await api.products.update(id, payload);
      else await api.products.create(payload);

      navigate('/app/products');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-full pb-10">
      <OptionGroupSelectionModal
        isOpen={isOptionGroupModalOpen}
        onClose={() => setIsOptionGroupModalOpen(false)}
        onAdd={(groups) => setSelectedOptionGroups((prev) => [...prev, ...groups])}
        businessId={activeBusiness?.id || ''}
        existingIds={new Set(selectedOptionGroups.map((g) => g.id))}
      />

      <header className="mb-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <button onClick={() => navigate('/app/products')} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
            <svg className="w-6 h-6 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
          </button>
          <h1 className="text-2xl font-bold text-gray-900">{isEditMode ? 'Detail Menu' : 'Tambah Menu Baru'}</h1>
        </div>
        <div className="flex gap-3">
          <Button variant="secondary" onClick={() => navigate('/app/products')} disabled={isSubmitting}>
            Batal
          </Button>
          <Button type="submit" onClick={handleSubmit} disabled={isSubmitting || isUploading}>
            {isSubmitting ? 'Menyimpan...' : 'Simpan Menu'}
          </Button>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Left Column */}
        <div className="space-y-6">
          <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
            <h3 className="font-bold text-gray-900 mb-4 border-b pb-2">Informasi Utama</h3>

            {/* Image Upload Section */}
            <div className="flex items-start gap-4 mb-6">
              <div
                onClick={() => !isUploading && fileInputRef.current?.click()}
                className={`w-24 h-24 rounded-lg border-2 border-dashed border-gray-300 flex items-center justify-center cursor-pointer hover:bg-gray-50 overflow-hidden relative ${
                  isUploading ? 'opacity-50 cursor-wait' : ''
                }`}
              >
                {isUploading ? (
                  <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-indigo-600" />
                ) : imagePreview ? (
                  <img src={imagePreview} alt="Menu" className="w-full h-full object-cover" />
                ) : (
                  <div className="text-center text-gray-400">
                    <span className="text-xs">Upload Foto</span>
                  </div>
                )}
                <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleFileChange} />
              </div>
              <div className="flex-1">
                <label className="block text-sm font-medium text-gray-700 mb-1">Nama Menu</label>
                <input
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  placeholder="Contoh: Nasi Goreng Spesial"
                  className="w-full border border-gray-300 p-2 rounded-lg focus:ring-indigo-500 focus:border-indigo-500"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Foto menu disarankan rasio 1:1, max 800px. Otomatis dikompres ke WebP.
                </p>
              </div>
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">SKU (Kode Unik)</label>
                  <div className="flex gap-2">
                    <input
                      name="sku"
                      value={formData.sku}
                      onChange={handleInputChange}
                      placeholder="FOOD-001"
                      className={`w-full border p-2 rounded-lg ${skuError ? 'border-red-500' : 'border-gray-300'}`}
                    />
                    <button
                      type="button"
                      onClick={handleAutoGenerateSKU}
                      className="bg-gray-100 px-3 rounded-lg text-xs font-bold text-gray-600 hover:bg-gray-200"
                    >
                      Auto
                    </button>
                  </div>
                  {skuError && <p className="text-xs text-red-500 mt-1">{skuError}</p>}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Harga Jual (Rp)</label>
                  <input
                    name="price"
                    type="number"
                    value={formData.price}
                    onChange={handleInputChange}
                    placeholder="0"
                    className="w-full border border-gray-300 p-2 rounded-lg"
                  />
                </div>
              </div>

              {/* ✅ Category dropdown (required) */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Kategori</label>
                <select
                  value={formData.categoryId}
                  onChange={(e) => handleCategoryChange(e.target.value)}
                  className="w-full border border-gray-300 p-2 rounded-lg bg-white"
                  disabled={loadingCategories}
                >
                  <option value="">{loadingCategories ? 'Memuat kategori...' : 'Pilih kategori'}</option>
                  {categoryOptions.map((c: any) => (
                    <option key={getCatId(c)} value={getCatId(c)}>
                      {getCatName(c)}
                    </option>
                  ))}
                </select>
                {!formData.categoryId && (
                  <p className="text-xs text-gray-500 mt-1">Kategori wajib dipilih dari dropdown (bukan input manual).</p>
                )}
              </div>

              {/* ✅ SubCategory dropdown (optional, derived from selectedCategory.subCategories) */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Sub Kategori (Opsional)</label>
                <select
                  value={formData.subCategoryId}
                  onChange={(e) => handleSubCategoryChange(e.target.value)}
                  className="w-full border border-gray-300 p-2 rounded-lg bg-white"
                  disabled={!formData.categoryId || loadingCategories || subCategoryOptions.length === 0}
                >
                  <option value="">
                    {!formData.categoryId
                      ? 'Pilih kategori dulu'
                      : subCategoryOptions.length
                        ? 'Pilih sub kategori'
                        : 'Tidak ada sub kategori'}
                  </option>
                  {subCategoryOptions.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Deskripsi</label>
                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleInputChange}
                  rows={3}
                  placeholder="Penjelasan singkat menu..."
                  className="w-full border border-gray-300 p-2 rounded-lg"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Right Column */}
        <div className="space-y-6">
          <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
            <div className="flex justify-between items-center mb-4 border-b pb-2">
              <h3 className="font-bold text-gray-900">Grup Opsi & Variasi</h3>
              <button type="button" onClick={() => setIsOptionGroupModalOpen(true)} className="text-sm text-indigo-600 font-medium">
                + Tambah Grup
              </button>
            </div>

            {selectedOptionGroups.length === 0 ? (
              <p className="text-sm text-gray-500 text-center py-4">Belum ada grup opsi yang dipilih.</p>
            ) : (
              <div className="space-y-2">
                {selectedOptionGroups.map((g) => (
                  <div
                    key={g.id}
                    className="flex justify-between items-center p-3 bg-gray-50 rounded-lg border border-gray-100 group"
                  >
                    <div>
                      <span className="font-medium text-sm text-gray-700 block">{g.name}</span>
                      <span className="text-xs text-gray-500">{g.type}</span>
                    </div>
                    <button onClick={() => removeOptionGroup(g.id)} className="text-gray-400 hover:text-red-600 p-1">
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
            <h3 className="font-bold text-gray-900 mb-4 border-b pb-2">Pengaturan Tambahan</h3>
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-700">Status Menu</span>
                <div className="flex items-center gap-2">
                  <span className={`text-xs font-bold uppercase ${formData.status === 'active' ? 'text-green-600' : 'text-gray-400'}`}>
                    {formData.status}
                  </span>
                  <ToggleSwitch checked={formData.status === 'active'} onChange={(v) => setFormData((prev) => ({ ...prev, status: v ? 'active' : 'inactive' }))} />
                </div>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-700">Kena Pajak (Tax)</span>
                <ToggleSwitch checked={formData.isTaxable} onChange={(v) => setFormData((prev) => ({ ...prev, isTaxable: v }))} />
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-700">Kena Service Charge</span>
                <ToggleSwitch checked={formData.isServiceCharge} onChange={(v) => setFormData((prev) => ({ ...prev, isServiceCharge: v }))} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
