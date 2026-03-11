// src/pages/AddCatalogsPage.tsx (or AddCatalogPage.tsx based on your routing)
import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button } from '../components/Button';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import type { Category, Product, Catalog, Channel, SalesChannel } from '../types';

// --- Types (UI state) ---
interface CatalogItemState {
  productId: string;
  name: string;
  sku: string;
  image?: string;
  globalStatus: 'active' | 'inactive';
  defaultPrice: number;

  // Catalog specific
  price: number;
  isActive: boolean;
}

interface CatalogSubCategoryState {
  subCategoryId: string;
  name: string;
  items: CatalogItemState[];
  isActive: boolean; // Controls visibility/enabled state of items
  isExpanded: boolean;
}

interface CatalogCategoryState {
  categoryId: string;
  name: string;
  subCategories: CatalogSubCategoryState[];
  isExpanded: boolean;
}

// --- Helper Components (UNCHANGED UI) ---
const DragHandle = ({ className = 'text-gray-400 hover:text-gray-600', ...props }: { className?: string }) => (
  <div className={`cursor-grab active:cursor-grabbing p-2 ${className}`} {...props}>
    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
    </svg>
  </div>
);

const ToggleSwitch = ({
  checked,
  onChange,
  disabled
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
}) => (
  <button
    type="button"
    onClick={(e) => {
      e.stopPropagation();
      if (!disabled) onChange(!checked);
    }}
    className={`relative inline-flex h-5 w-9 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
      checked ? 'bg-green-500' : 'bg-gray-200'
    } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
  >
    <span
      aria-hidden="true"
      className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
        checked ? 'translate-x-4' : 'translate-x-0'
      }`}
    />
  </button>
);

// --- Modals (UI unchanged; now receives centralized categories) ---
const AddCategoryModal = ({
  isOpen,
  onClose,
  existingCategoryIds,
  onAdd,
  categories
}: {
  isOpen: boolean;
  onClose: () => void;
  existingCategoryIds: Set<string>;
  onAdd: (catId: string) => void;
  categories: Category[];
}) => {
  if (!isOpen) return null;

  const availableCategories = (categories || []).filter((c) => !existingCategoryIds.has(c.id));

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-fade-in">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden">
        <div className="p-4 border-b border-gray-100 flex justify-between items-center">
          <h3 className="font-bold text-gray-900">Tambah Kategori ke Katalog</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <div className="p-2 max-h-[60vh] overflow-y-auto">
          {availableCategories.length === 0 ? (
            <div className="p-6 text-center text-gray-500 text-sm">Semua kategori sudah ditambahkan.</div>
          ) : (
            availableCategories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => {
                  onAdd(cat.id);
                  onClose();
                }}
                className="w-full text-left px-4 py-3 hover:bg-gray-50 flex justify-between items-center group transition-colors rounded-lg"
              >
                <span className="font-medium text-gray-700 group-hover:text-indigo-600">{cat.name}</span>
                <svg className="w-4 h-4 text-gray-300 group-hover:text-indigo-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

const InactiveWarningModal = ({
  isOpen,
  onClose,
  onConfirm
}: {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
}) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-fade-in">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-sm overflow-hidden p-6 text-center">
        <div className="w-16 h-16 bg-yellow-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <svg className="w-8 h-8 text-yellow-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
            />
          </svg>
        </div>
        <h3 className="text-lg font-bold text-gray-900 mb-2">Katalog Non-Aktif</h3>
        <p className="text-sm text-gray-600 mb-6">
          Anda menyimpan katalog ini dengan status <strong>Non-Aktif</strong>. Katalog ini tidak akan muncul di POS atau QR Order sampai diaktifkan kembali.
        </p>
        <div className="flex gap-3">
          <Button variant="secondary" onClick={onClose} fullWidth>
            Batal
          </Button>
          <Button onClick={onConfirm} fullWidth>
            Tetap Simpan
          </Button>
        </div>
      </div>
    </div>
  );
};

// --- helpers ---
// keep for category.subCategories legacy rows (no id)
const safeSubId = (catId: string, sub: { id?: string; name: string }) => {
  if (sub?.id) return sub.id;
  const slug = (sub?.name || 'sub').toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-_]/g, '');
  return `${catId}::${slug}`;
};

// supports both camelCase and snake_case during migration
const getProdCategoryId = (p: any) => p?.categoryId ?? p?.category_id ?? null;
const getProdSubCategoryId = (p: any) => p?.subCategoryId ?? p?.sub_category_id ?? null;

const buildCategoryState = (cat: Category, products: Product[]): CatalogCategoryState => {
  const subs = (cat.subCategories || []).map((sub: any) => {
    const subId = safeSubId(cat.id, sub);

    const items = (products || [])
      .filter((p: any) => {
        const cId = getProdCategoryId(p);
        const sId = getProdSubCategoryId(p);
        // ✅ ID-based matching
        return cId === cat.id && sId === subId;
      })
      .map((p) => ({
        productId: (p as any).id,
        name: (p as any).name,
        sku: (p as any).sku,
        image: (p as any).image,
        globalStatus: (p as any).status,
        defaultPrice: (p as any).price,
        price: (p as any).price,
        isActive: true
      })) as CatalogItemState[];

    return {
      subCategoryId: subId,
      name: sub?.name,
      isActive: true,
      isExpanded: true,
      items
    } as CatalogSubCategoryState;
  });

  return {
    categoryId: cat.id,
    name: cat.name,
    isExpanded: false,
    subCategories: subs
  };
};

const normalizeChannelKey = (name: string) => name.trim().toLowerCase();

const dedupeChannelsByName = (rows: any[]) => {
  const map = new Map<string, any>();

  for (const ch of rows || []) {
    // 🚫 HIDE coming soon channels completely
    if (ch?.isComingSoon) continue;

    const key = normalizeChannelKey(ch?.name || '');
    if (!key) continue;

    const prev = map.get(key);
    if (!prev) {
      map.set(key, ch);
      continue;
    }

    // Prefer active, then locked
    const score = (x: any) => (x?.isActive ? 100 : 0) + (x?.isLocked ? 10 : 0);

    if (score(ch) > score(prev)) {
      map.set(key, ch);
    }
  }

  return Array.from(map.values());
};

export const AddCatalogPage = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const { activeBusiness } = useAuth();
  const isEditMode = Boolean(id);

  // Form Metadata
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    isActive: true,
    isFinalPrice: false
  });

  // Centralized data
  const [allCategories, setAllCategories] = useState<Category[]>([]);
  const [allProducts, setAllProducts] = useState<Product[]>([]);

  // The Main Tree State
  const [catalogData, setCatalogData] = useState<CatalogCategoryState[]>([]);
  const [isAddCatModalOpen, setIsAddCatModalOpen] = useState(false);
  const [showInactiveWarning, setShowInactiveWarning] = useState(false);

  const [channels, setChannels] = useState<Channel[]>([]);
  const [selectedChannels, setSelectedChannels] = useState<SalesChannel[]>([]);

  // Drag State
  const [dragState, setDragState] = useState<{
    type: 'category' | 'subcategory' | 'item';
    path: number[]; // [catIndex, subIndex?, itemIndex?]
  } | null>(null);

  // Initialization (centralized)
  useEffect(() => {
    const run = async () => {
      if (!activeBusiness?.id) return;

      const [catsRes, prodsRes, chRes] = await Promise.all([
        api.categories.list({ businessId: activeBusiness.id }),
        api.products.list({ businessId: activeBusiness.id }),
        api.channels.list({ businessId: activeBusiness.id })
      ]);

      const rawChannels = chRes.data || [];
      const uniqueChannels = dedupeChannelsByName(rawChannels);

      setChannels(uniqueChannels);

      const defaultSelected = uniqueChannels.filter((c) => c.isActive).map((c) => c.name as SalesChannel);
      setSelectedChannels(defaultSelected.length ? defaultSelected : (['POS'] as SalesChannel[]));

      const cats = (catsRes.data || []) as Category[];
      const prods = (prodsRes.data || []) as Product[];

      setAllCategories(cats);
      setAllProducts(prods);

      // Default tree from centralized data (✅ ID based)
      const defaultTree = cats.map((c) => buildCategoryState(c, prods));

      if (isEditMode && id) {
        const catRes = await api.catalogs.get(id);
        const found = catRes.data as Catalog | undefined;

        setSelectedChannels(((found?.channels || []) as SalesChannel[]).length ? (found?.channels as SalesChannel[]) : (['POS'] as SalesChannel[]));

        if (found) {
          setFormData({
            name: found.name || '',
            description: found.description || '',
            isActive: !!found.isActive,
            isFinalPrice: !!(found as any).isFinalPrice
          });

          // NOTE: we still build tree from current categories/products (structure persistence can be added later)
          setCatalogData(defaultTree);
          return;
        }
      }

      setCatalogData(defaultTree);
    };

    run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeBusiness?.id, isEditMode, id]);

  // --- Handlers ---
  const handleAddCategory = (catId: string) => {
    const globalCat = allCategories.find((c) => c.id === catId);
    if (!globalCat) return;

    const newCatState: CatalogCategoryState = {
      categoryId: globalCat.id,
      name: globalCat.name,
      isExpanded: true, // Automatically expand new category
      subCategories: (globalCat.subCategories || []).map((sub: any) => {
        const subId = safeSubId(globalCat.id, sub);

        return {
          subCategoryId: subId,
          name: sub.name,
          isActive: true,
          isExpanded: true,
          items: (allProducts || [])
            .filter((p: any) => getProdCategoryId(p) === globalCat.id && getProdSubCategoryId(p) === subId)
            .map((p: any) => ({
              productId: p.id,
              name: p.name,
              sku: p.sku,
              image: p.image,
              globalStatus: p.status,
              defaultPrice: p.price,
              price: p.price,
              isActive: true
            }))
        };
      })
    };

    // Collapse others when adding new one
    setCatalogData((prev) => [...prev.map((c) => ({ ...c, isExpanded: false })), newCatState]);
  };

  const handleRemoveCategory = (index: number) => {
    if (window.confirm('Hapus kategori ini dari katalog?')) {
      const newData = [...catalogData];
      newData.splice(index, 1);
      setCatalogData(newData);
    }
  };

  const toggleCategoryExpand = (index: number) => {
    setCatalogData((prevData) => {
      const isCurrentlyExpanded = prevData[index]?.isExpanded;

      if (isCurrentlyExpanded) {
        return prevData.map((cat, idx) => (idx === index ? { ...cat, isExpanded: false } : cat));
      }

      return prevData.map((cat, idx) => ({
        ...cat,
        isExpanded: idx === index
      }));
    });
  };

  // SubCategory Handlers
  const toggleSubCategoryStatus = (catIdx: number, subIdx: number) => {
    const newData = [...catalogData];
    newData[catIdx].subCategories[subIdx].isActive = !newData[catIdx].subCategories[subIdx].isActive;
    setCatalogData(newData);
  };

  const toggleSubCategoryExpand = (catIdx: number, subIdx: number) => {
    const newData = [...catalogData];
    newData[catIdx].subCategories[subIdx].isExpanded = !newData[catIdx].subCategories[subIdx].isExpanded;
    setCatalogData(newData);
  };

  const toggleChannel = (name: SalesChannel) => {
    setSelectedChannels((prev) => {
      const has = prev.includes(name);
      const next = has ? prev.filter((x) => x !== name) : [...prev, name];
      // optional safety: never allow empty
      return next.length ? next : (['POS'] as SalesChannel[]);
    });
  };

  // Item Handlers
  const toggleItemStatus = (catIdx: number, subIdx: number, itemIdx: number) => {
    const newData = [...catalogData];
    const item = newData[catIdx].subCategories[subIdx].items[itemIdx];
    item.isActive = !item.isActive;
    setCatalogData(newData);
  };

  const updateItemPrice = (catIdx: number, subIdx: number, itemIdx: number, val: string) => {
    const newData = [...catalogData];
    let numVal = parseInt(val);
    if (isNaN(numVal)) numVal = 0;

    newData[catIdx].subCategories[subIdx].items[itemIdx].price = numVal;
    setCatalogData(newData);
  };

  const handlePriceBlur = (catIdx: number, subIdx: number, itemIdx: number) => {
    const newData = [...catalogData];
    const item = newData[catIdx].subCategories[subIdx].items[itemIdx];
    if (item.price < 1) item.price = 1; // Enforce min 1
    setCatalogData(newData);
  };

  // --- Drag & Drop Logic ---
  const handleDragStart = (e: React.DragEvent, type: 'category' | 'subcategory' | 'item', path: number[]) => {
    e.stopPropagation();
    setDragState({ type, path });
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleDrop = (e: React.DragEvent, targetType: 'category' | 'subcategory' | 'item', targetPath: number[]) => {
    e.preventDefault();
    e.stopPropagation();

    if (!dragState) return;
    if (dragState.type !== targetType) return;

    // Deep copy state
    const newData = JSON.parse(JSON.stringify(catalogData));

    if (targetType === 'category') {
      const [srcIdx] = dragState.path;
      const [tgtIdx] = targetPath;
      if (srcIdx === tgtIdx) return;

      const [moved] = newData.splice(srcIdx, 1);
      newData.splice(tgtIdx, 0, moved);
      setCatalogData(newData);
    }

    if (targetType === 'subcategory') {
      const [srcCat, srcSub] = dragState.path;
      const [tgtCat, tgtSub] = targetPath;

      if (srcCat !== tgtCat) return;
      if (srcSub === tgtSub) return;

      const subList = newData[srcCat].subCategories;
      const [moved] = subList.splice(srcSub, 1);
      subList.splice(tgtSub, 0, moved);
      setCatalogData(newData);
    }

    if (targetType === 'item') {
      const [srcCat, srcSub, srcItem] = dragState.path;
      const [tgtCat, tgtSub, tgtItem] = targetPath;

      if (srcCat !== tgtCat || srcSub !== tgtSub) return;
      if (srcItem === tgtItem) return;

      const itemList = newData[srcCat].subCategories[srcSub].items;
      const [moved] = itemList.splice(srcItem, 1);
      itemList.splice(tgtItem, 0, moved);
      setCatalogData(newData);
    }

    setDragState(null);
  };

  // --- Save Logic (centralized) ---
  const processSave = async () => {
    if (!activeBusiness) return;

    let itemCount = 0;
    catalogData.forEach((cat) => cat.subCategories.forEach((sub) => (itemCount += sub.items.length)));

    const payload: Partial<Catalog> & { isFinalPrice?: boolean } = {
      ...formData,
      businessId: activeBusiness.id,
      channels: selectedChannels,
      itemCount
    };

    if (isEditMode && id) {
      await api.catalogs.update(id, payload as any);
    } else {
      await api.catalogs.create(payload as any);
    }

    navigate('/app/catalogs');
  };

  const handleSaveClick = (e?: React.FormEvent) => {
    if (e) e.preventDefault();

    if (!formData.isActive) {
      setShowInactiveWarning(true);
    } else {
      processSave();
    }
  };

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    if (val.length <= 100) setFormData({ ...formData, name: val });
  };

  const handleDescChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    if (val.length <= 150) setFormData({ ...formData, description: val });
  };

  return (
    <div className="max-w-full pb-20">
      <AddCategoryModal
        isOpen={isAddCatModalOpen}
        onClose={() => setIsAddCatModalOpen(false)}
        existingCategoryIds={new Set(catalogData.map((c) => c.categoryId))}
        onAdd={handleAddCategory}
        categories={allCategories}
      />

      <InactiveWarningModal
        isOpen={showInactiveWarning}
        onClose={() => setShowInactiveWarning(false)}
        onConfirm={() => {
          setShowInactiveWarning(false);
          processSave();
        }}
      />

      <header className="mb-6 flex flex-col md:flex-row md:justify-between md:items-center gap-4">
        <div className="flex items-center gap-4">
          <button onClick={() => navigate('/app/catalogs')} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
            <svg className="w-5 h-5 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
          </button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{isEditMode ? 'Edit Katalog' : 'Buat Katalog Baru'}</h1>
            <p className="text-sm text-gray-500">Atur struktur menu, harga, dan ketersediaan untuk katalog ini.</p>
          </div>
        </div>
        <div className="flex gap-3">
          <Button variant="secondary" type="button" onClick={() => navigate('/app/catalogs')}>
            Batal
          </Button>
          <Button type="submit" onClick={handleSaveClick}>
            Simpan Katalog
          </Button>
        </div>
      </header>

      <form onSubmit={handleSaveClick} className="space-y-8">
        {/* Basic Info */}
        <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm h-fit">
          <h2 className="text-lg font-semibold text-gray-900 border-b border-gray-100 pb-4 mb-4">Informasi Katalog</h2>
          <div className="space-y-5">
            {/* Channel Penjualan */}
            <div className="p-3 bg-gray-50 rounded-lg border border-gray-200">
              <div className="flex items-center justify-between mb-2">
                <div>
                  <label className="text-sm font-semibold text-gray-900 block">Channel Penjualan</label>
                  <p className="text-xs text-gray-500">Pilih channel yang memakai katalog ini.</p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {channels.map((ch) => {
                  const name = ch.name as SalesChannel;
                  const active = selectedChannels.includes(name);

                  return (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => toggleChannel(name)}
                      className={`px-3 py-1.5 rounded-full text-xs border transition ${
                        active
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'bg-white text-gray-700 border-gray-300 hover:border-indigo-300'
                      }`}
                    >
                      {ch.name}
                    </button>
                  );
                })}
              </div>

              {channels.length === 0 && <div className="text-xs text-gray-400 italic">Belum ada channel. Silakan buat channel terlebih dahulu.</div>}
            </div>

            <div className="flex flex-col md:flex-row gap-6">
              {/* Name + Status */}
              <div className="flex-1">
                <div className="flex justify-between items-center mb-1">
                  <label className="block text-sm font-medium text-gray-700">
                    Nama Katalog <span className="text-red-500">*</span>
                  </label>
                  <span className={`text-xs ${formData.name.length >= 100 ? 'text-red-500 font-bold' : 'text-gray-400'}`}>
                    {formData.name.length}/100
                  </span>
                </div>
                <div className="flex gap-4">
                  <input
                    required
                    value={formData.name}
                    onChange={handleNameChange}
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500"
                    placeholder="Contoh: Menu Online (GrabFood)"
                  />
                  <div className="flex items-center gap-2 bg-gray-50 px-3 rounded-lg border border-gray-200">
                    <span className={`text-sm font-medium ${formData.isActive ? 'text-green-600' : 'text-gray-500'}`}>
                      {formData.isActive ? 'Aktif' : 'Inactive'}
                    </span>
                    <ToggleSwitch checked={formData.isActive} onChange={(v) => setFormData((prev) => ({ ...prev, isActive: v }))} />
                  </div>
                </div>
              </div>
            </div>

            {/* Description */}
            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="block text-sm font-medium text-gray-700">Deskripsi</label>
                <span className={`text-xs ${formData.description.length >= 150 ? 'text-red-500 font-bold' : 'text-gray-400'}`}>
                  {formData.description.length}/150
                </span>
              </div>
              <textarea
                value={formData.description}
                onChange={handleDescChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500"
                rows={3}
                placeholder="Deskripsi singkat mengenai katalog ini..."
              />
            </div>

            {/* Final Price Toggle */}
            <div className="flex items-center justify-between p-3 bg-indigo-50/50 rounded-lg border border-indigo-100">
              <div className="pr-4">
                <label className="text-sm font-semibold text-gray-900 block mb-0.5">Harga Menu Final</label>
                <p className="text-xs text-gray-500 leading-snug">Harga setiap menu pada katalog sudah termasuk pajak dan service charge.</p>
              </div>
              <ToggleSwitch checked={formData.isFinalPrice} onChange={(v) => setFormData((prev) => ({ ...prev, isFinalPrice: v }))} />
            </div>
          </div>
        </div>

        {/* Catalog Builder */}
        <div className="bg-gray-50 rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="p-4 bg-white border-b border-gray-200 flex justify-between items-center">
            <div>
              <h2 className="text-lg font-bold text-gray-900">Struktur Menu</h2>
              <p className="text-xs text-gray-500">Drag & Drop untuk mengurutkan. Matikan toggle untuk menyembunyikan item.</p>
            </div>
            <Button type="button" onClick={() => setIsAddCatModalOpen(true)} className="text-sm">
              + Tambah Kategori
            </Button>
          </div>

          <div className="p-4 space-y-3">
            {catalogData.map((cat, catIdx) => (
              <div
                key={cat.categoryId}
                draggable
                onDragStart={(e) => handleDragStart(e, 'category', [catIdx])}
                onDragOver={handleDragOver}
                onDrop={(e) => handleDrop(e, 'category', [catIdx])}
                className={`bg-white rounded-lg border transition-all ${
                  dragState?.type === 'category' && dragState.path[0] === catIdx ? 'opacity-50 border-indigo-400' : 'border-gray-200 shadow-sm'
                }`}
              >
                {/* Category Header */}
                <div className="flex items-center p-3 bg-gray-50/50 rounded-t-lg border-b border-gray-100">
                  <DragHandle />
                  <div
                    className="flex-1 ml-2 font-bold text-gray-900 cursor-pointer select-none flex items-center gap-2"
                    onClick={() => toggleCategoryExpand(catIdx)}
                  >
                    <svg
                      className={`w-4 h-4 text-gray-400 transition-transform ${cat.isExpanded ? 'rotate-90' : ''}`}
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                    {cat.name}
                    <span className="text-xs font-normal text-gray-500 bg-gray-200 px-2 py-0.5 rounded-full">{cat.subCategories.length} Sub</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemoveCategory(catIdx)}
                    className="text-gray-400 hover:text-red-500 p-1 rounded-md hover:bg-red-50 transition-colors"
                    title="Hapus Kategori dari Katalog"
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

                {/* Subcategories List */}
                {cat.isExpanded && (
                  <div className="p-3 space-y-3 bg-white rounded-b-lg">
                    {cat.subCategories.map((sub, subIdx) => {
                      const archivedCount = sub.items.filter((i) => i.globalStatus === 'inactive').length;
                      const isDisabled = !sub.isActive;

                      return (
                        <div
                          key={sub.subCategoryId}
                          draggable
                          onDragStart={(e) => handleDragStart(e, 'subcategory', [catIdx, subIdx])}
                          onDragOver={handleDragOver}
                          onDrop={(e) => handleDrop(e, 'subcategory', [catIdx, subIdx])}
                          className={`border rounded-lg transition-all ${
                            dragState?.type === 'subcategory' && dragState.path[1] === subIdx ? 'opacity-50 border-indigo-400' : 'border-gray-100 hover:border-gray-200'
                          }`}
                        >
                          {/* Subcategory Header */}
                          <div className="flex items-center p-2 bg-[#F6E3DB] border-b border-[#e3cec5] rounded-t-lg">
                            <DragHandle className="text-[#C2450C]/70 hover:text-[#C2450C]" />
                            <div
                              className="flex-1 ml-2 flex items-center gap-2 cursor-pointer select-none"
                              onClick={() => toggleSubCategoryExpand(catIdx, subIdx)}
                            >
                              <svg
                                className={`w-3 h-3 text-[#C2450C] transition-transform ${sub.isExpanded ? 'rotate-90' : ''}`}
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                              >
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                              </svg>
                              <span className="font-semibold text-sm text-[#C2450C]">{sub.name}</span>
                              <span className="text-[10px] text-white bg-[#C2450C] px-1.5 py-0.5 rounded border border-[#C2450C]/20 font-bold">
                                {sub.items.length}
                              </span>

                              {archivedCount > 0 && (
                                <div className="group relative" onClick={(e) => e.stopPropagation()}>
                                  <svg className="w-4 h-4 text-orange-600 cursor-help" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                      strokeWidth={2}
                                      d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                                    />
                                  </svg>
                                  <div className="absolute left-full top-1/2 -translate-y-1/2 ml-2 w-48 p-2 bg-gray-800 text-white text-xs rounded shadow-lg opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-10">
                                    Tidak semua Item menu muncul, Terdapat {archivedCount} produk yang dalam archive.
                                  </div>
                                </div>
                              )}
                            </div>
                            <ToggleSwitch checked={sub.isActive} onChange={() => toggleSubCategoryStatus(catIdx, subIdx)} />
                          </div>

                          {/* Items List */}
                          {sub.isExpanded && (
                            <div className={`p-2 space-y-1 bg-white border-t-0 rounded-b-lg ${isDisabled ? 'opacity-50 pointer-events-none bg-gray-50' : ''}`}>
                              {sub.items.map((item, itemIdx) => (
                                <div
                                  key={item.productId}
                                  draggable={!isDisabled}
                                  onDragStart={(e) => handleDragStart(e, 'item', [catIdx, subIdx, itemIdx])}
                                  onDragOver={handleDragOver}
                                  onDrop={(e) => handleDrop(e, 'item', [catIdx, subIdx, itemIdx])}
                                  className={`flex items-center p-2 rounded-md transition-all ${
                                    dragState?.type === 'item' && dragState.path[2] === itemIdx ? 'opacity-50 bg-indigo-50' : 'hover:bg-gray-50'
                                  }`}
                                >
                                  <DragHandle />
                                  <div className="w-8 h-8 bg-gray-100 rounded overflow-hidden mx-3 shrink-0">
                                    {item.image ? (
                                      <img src={item.image} className="w-full h-full object-cover" />
                                    ) : (
                                      <div className="w-full h-full flex items-center justify-center text-[8px]">IMG</div>
                                    )}
                                  </div>
                                  <div className="flex-1">
                                    <div className="text-sm font-medium text-gray-900">{item.name}</div>
                                    {item.globalStatus === 'inactive' && <span className="text-[10px] text-red-500 bg-red-50 px-1 rounded">Archived</span>}
                                  </div>

                                  <div className="flex items-center gap-4">
                                    <div className="text-right">
                                      {item.price !== item.defaultPrice && (
                                        <div className="text-[10px] text-gray-400">Default: Rp {item.defaultPrice.toLocaleString()}</div>
                                      )}
                                      <div className="flex items-center gap-1">
                                        <span className="text-xs text-gray-500">Rp</span>
                                        <input
                                          type="number"
                                          min="1"
                                          value={item.price}
                                          onChange={(e) => updateItemPrice(catIdx, subIdx, itemIdx, e.target.value)}
                                          onBlur={() => handlePriceBlur(catIdx, subIdx, itemIdx)}
                                          className="w-24 px-2 py-1 text-sm border border-gray-300 rounded focus:ring-indigo-500 focus:border-indigo-500 text-right"
                                        />
                                      </div>
                                    </div>
                                    <ToggleSwitch checked={item.isActive} onChange={() => toggleItemStatus(catIdx, subIdx, itemIdx)} />
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}

                    {cat.subCategories.length === 0 && <div className="text-center text-xs text-gray-400 py-4 italic">Kategori ini kosong (tidak ada sub kategori).</div>}
                  </div>
                )}
              </div>
            ))}

            {catalogData.length === 0 && (
              <div className="p-8 text-center text-gray-500 border-2 border-dashed border-gray-300 rounded-lg">Belum ada kategori di katalog ini.</div>
            )}
          </div>
        </div>
      </form>
    </div>
  );
};
