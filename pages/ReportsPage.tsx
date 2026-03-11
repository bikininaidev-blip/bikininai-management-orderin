import React, { useMemo, useState } from 'react';
import { Button } from '../components/Button';
import { useAuth } from '../context/AuthContext';
import { useResource } from '../hooks/useResource';
import type {
  Company,
  Brand,
  Outlet,
  Order,
  RawMaterial,
  SalesReportItem,
  MenuReportItem,
  StockReportItem,
  PnLReportItem
} from '../types';

// --- UTILS ---

interface FilterState {
  companyId: string;
  brandId: string;
  outletId: string;
  startDate: string;
  endDate: string;
}

const downloadCSV = (data: any[], filename: string) => {
  if (!data || data.length === 0) {
    alert('Tidak ada data untuk diunduh.');
    return;
  }

  const headers = Object.keys(data[0]);

  const csvContent = [
    headers.join(','),
    ...data.map((row) =>
      headers
        .map((fieldName) => {
          const val = row[fieldName];
          return typeof val === 'string' && val.includes(',') ? `"${val}"` : val;
        })
        .join(',')
    )
  ].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', `${filename}_${new Date().toISOString().slice(0, 10)}.csv`);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

const buildOutletMap = (outlets: Outlet[]) => {
  const map: Record<string, Outlet> = {};
  for (const o of outlets || []) map[o.id] = o;
  return map;
};

const toDateOnly = (value?: string | null) => {
  if (!value) return '';
  const s = String(value);
  return s.includes('T') ? s.split('T')[0] : s;
};

const getLast30DaysIncludingTodayRange = () => {
  const endDate = new Date();
  const startDate = new Date(endDate);
  startDate.setDate(startDate.getDate() - 29);
  return {
    startDate: startDate.toISOString().split('T')[0],
    endDate: endDate.toISOString().split('T')[0],
  };
};

const normalizeMenuIdentity = (item: any) => {
  const menuId = String(item?.itemId || item?.item_id || item?.id || item?.sku || item?.name || '').trim();
  const menuName = String(item?.name || item?.productName || menuId).trim();
  const menuImage = item?.image || item?.image_url || item?.productImage || undefined;
  return { menuId, menuName, menuImage };
};

const isCompletedOrder = (order: any) => String(order?.status || '').toLowerCase() === 'completed';

// Build SalesReportItem rows from completed orders only.
const buildSalesReportRowsFromOrders = (orders: Order[], outletsById: Record<string, Outlet>): SalesReportItem[] => {
  const grouped = new Map<string, SalesReportItem>();

  for (const order of orders || []) {
    if (!isCompletedOrder(order)) continue;

    const outletId = String((order as any).outletId || '');
    if (!outletId) continue;

    const date = toDateOnly((order as any).created_at);
    if (!date) continue;

    const subtotal = Number((order as any).subtotal) || 0;
    const tax = Number((order as any).tax) || 0;
    // Do not infer values from total_amount. Only read explicit fields if present.
    const discount = Number((order as any).discount) || 0;
    const service = Number((order as any).service) || 0;

    const key = `${outletId}__${date}`;
    const existing = grouped.get(key);

    if (existing) {
      existing.transactions += 1;
      existing.gross += subtotal;
      existing.discount += discount;
      existing.service += service;
      existing.tax += tax;
      continue;
    }

    grouped.set(key, {
      id: key,
      businessId: String((order as any).businessId || ''),
      date,
      outletId,
      outlet: outletsById[outletId]?.name || '-',
      transactions: 1,
      gross: subtotal,
      discount,
      service,
      tax,
    });
  }

  return Array.from(grouped.values()).sort((a, b) => {
    if (a.outletId === b.outletId) return b.date.localeCompare(a.date);
    return a.outletId.localeCompare(b.outletId);
  });
};

// Build MenuReportItem rows from completed orders only.
// Service/discount are only applied when explicit item-level fields exist (default 0, no inference).
const buildMenuReportRowsFromOrders = (orders: Order[], outletsById: Record<string, Outlet>): MenuReportItem[] => {
  const grouped = new Map<string, MenuReportItem>();

  for (const order of orders || []) {
    if (!isCompletedOrder(order)) continue;

    const outletId = String((order as any).outletId || '');
    if (!outletId) continue;

    const date = toDateOnly((order as any).created_at);
    if (!date) continue;

    const items = Array.isArray((order as any).items) ? ((order as any).items as any[]) : [];
    for (const item of items) {
      const { menuId, menuName, menuImage } = normalizeMenuIdentity(item);
      if (!menuId) continue;

      const qty = Number(item?.quantity) || 0;
      if (qty <= 0) continue;

      const price = Number(item?.price) || 0;
      const itemDiscount = Number(item?.discount) || 0;
      const itemService = Number(item?.service ?? item?.service_charge) || 0;
      const lineTotal = price * qty - itemDiscount + itemService;

      const key = `${outletId}__${date}__${menuId}`;
      const existing = grouped.get(key);
      if (existing) {
        existing.qty += qty;
        existing.total += lineTotal;
        if (!existing.image && menuImage) existing.image = menuImage;
        continue;
      }

      grouped.set(key, {
        id: key,
        businessId: String((order as any).businessId || ''),
        date,
        menuId,
        sku: String(item?.sku || ''),
        menuName,
        image: menuImage,
        outletId,
        outletName: outletsById[outletId]?.name || '-',
        qty,
        total: lineTotal,
      });
    }
  }

  return Array.from(grouped.values()).sort((a, b) => {
    if (a.menuName === b.menuName) {
      if (a.outletId === b.outletId) return b.date.localeCompare(a.date);
      return a.outletId.localeCompare(b.outletId);
    }
    return a.menuName.localeCompare(b.menuName);
  });
};

type RecipeIngredientUsage = { materialId: string; amount: number };
type RecipeRowLike = {
  id: string;
  businessId?: string | null;
  productId?: string | null;
  productName?: string | null;
  ingredients?: any;
  data?: any;
};

const parseRecipeIngredients = (recipe: RecipeRowLike | any): RecipeIngredientUsage[] => {
  const fromIngredients = Array.isArray(recipe?.ingredients) ? recipe.ingredients : null;
  const fromData = Array.isArray(recipe?.data?.ingredients) ? recipe.data.ingredients : null;
  const raw = fromIngredients || fromData || [];

  return raw
    .map((it: any) => ({
      materialId: String(it?.materialId || ''),
      amount: Number(it?.amount) || 0,
    }))
    .filter((it: RecipeIngredientUsage) => !!it.materialId && it.amount > 0);
};

// Build StockReportItem rows from completed orders + recipes + raw materials.
// Notes:
// - `Keluar` is derived from recipe ingredient usage on completed orders only.
// - service/discount do not affect ingredient consumption, so they are intentionally ignored.
// - This project has no per-outlet stock movement table, so `Masuk` is 0.
// - When a single outlet is selected, we use raw_materials.currentStock as an end-of-period snapshot proxy.
const buildStockReportRowsFromOrders = ({
  orders,
  recipes,
  rawMaterials,
  filters,
  validOutletIds,
  outletsById,
}: {
  orders: Order[];
  recipes: RecipeRowLike[];
  rawMaterials: RawMaterial[];
  filters: FilterState;
  validOutletIds: string[];
  outletsById: Record<string, Outlet>;
}): StockReportItem[] => {
  const materialById = new Map<string, RawMaterial>();
  for (const m of rawMaterials || []) materialById.set(m.id, m);

  const recipeByProductId = new Map<string, RecipeRowLike>();
  const recipeByProductName = new Map<string, RecipeRowLike>();
  for (const r of recipes || []) {
    if (r?.productId) recipeByProductId.set(String(r.productId), r);
    if (r?.productName) recipeByProductName.set(String(r.productName).trim().toLowerCase(), r);
  }

  const usageRowsMap = new Map<string, StockReportItem>();

  for (const order of orders || []) {
    if (!isCompletedOrder(order)) continue;

    const outletId = String((order as any).outletId || '');
    if (!outletId) continue;
    if (!validOutletIds.includes(outletId)) continue;

    const date = toDateOnly((order as any).created_at);
    if (!date) continue;

    const items = Array.isArray((order as any).items) ? ((order as any).items as any[]) : [];
    for (const item of items) {
      const productId = String(item?.itemId || item?.item_id || item?.id || '');
      const productName = String(item?.name || '').trim();
      const qty = Number(item?.quantity) || 0;
      if (qty <= 0) continue;

      const recipe =
        (productId ? recipeByProductId.get(productId) : undefined) ||
        (productName ? recipeByProductName.get(productName.toLowerCase()) : undefined);
      if (!recipe) continue;

      for (const ing of parseRecipeIngredients(recipe)) {
        const material = materialById.get(ing.materialId);
        const outQty = ing.amount * qty;
        if (!Number.isFinite(outQty) || outQty <= 0) continue;

        const key = `${outletId}__${date}__${ing.materialId}`;
        const existing = usageRowsMap.get(key);
        if (existing) {
          existing.out += outQty;
          continue;
        }

        usageRowsMap.set(key, {
          id: key,
          businessId: String((order as any).businessId || ''),
          date,
          outletId,
          outlet: outletsById[outletId]?.name || '-',
          item: material?.name || ing.materialId,
          unit: material?.unit || '',
          initial: 0,
          in: 0,
          out: outQty,
          cogs: Number(material?.costPerUnit) || 0,
        });
      }
    }
  }

  const rawUsageRows = Array.from(usageRowsMap.values());
  const filteredUsageRows = filterDataByOutletScope(rawUsageRows, filters, validOutletIds, outletsById);

  // Reconstruct a consistent "initial" so grouped final = snapshot (or 0 if multi-outlet scope).
  const totalOutByOutletMaterial = new Map<string, number>();
  const earliestDateByOutletMaterial = new Map<string, string>();

  for (const row of filteredUsageRows) {
    const k = `${row.outletId}__${row.item}`;
    totalOutByOutletMaterial.set(k, (totalOutByOutletMaterial.get(k) || 0) + (Number(row.out) || 0));
    const prevDate = earliestDateByOutletMaterial.get(k);
    if (!prevDate || row.date < prevDate) earliestDateByOutletMaterial.set(k, row.date);
  }

  const canUseSnapshot = Boolean(filters.outletId); // avoid duplicating business-wide stock across multiple outlets

  return filteredUsageRows
    .map((row) => {
      const material = rawMaterials.find((m) => m.name === row.item);
      const k = `${row.outletId}__${row.item}`;
      const totalOut = totalOutByOutletMaterial.get(k) || 0;
      const isEarliest = earliestDateByOutletMaterial.get(k) === row.date;

      const snapshotFinal = canUseSnapshot ? Number(material?.currentStock) || 0 : 0;
      const openingForRange = snapshotFinal + totalOut; // assumes no inbound stock movements source is available

      return {
        ...row,
        initial: isEarliest ? openingForRange : 0,
        in: 0,
      };
    })
    .sort((a, b) => {
      if (a.outletId === b.outletId) {
        if (a.item === b.item) return a.date.localeCompare(b.date);
        return a.item.localeCompare(b.item);
      }
      return a.outletId.localeCompare(b.outletId);
    });
};

const filterDataByOutletScope = <T extends { outletId: string; date?: string }>(
  data: T[],
  filters: FilterState,
  validOutletIds: string[],
  outletsById: Record<string, Outlet>
) => {
  return (data || []).filter((item) => {
    // 0) Base outlet scope safety
    if (!validOutletIds.includes(item.outletId)) return false;

    const outlet = outletsById[item.outletId];

    // 1) outlet filter
    if (filters.outletId && item.outletId !== filters.outletId) return false;

    // 2) brand filter (based on outlet.brandId)
    if (filters.brandId && !filters.outletId) {
      if (!outlet || outlet.brandId !== filters.brandId) return false;
    }

    // 3) company filter (based on outlet.companyId)
    if (filters.companyId && !filters.brandId && !filters.outletId) {
      if (!outlet || outlet.companyId !== filters.companyId) return false;
    }

    // 4) date filter (string YYYY-MM-DD)
    if (item.date) {
      if (filters.startDate && item.date < filters.startDate) return false;
      if (filters.endDate && item.date > filters.endDate) return false;
    }

    return true;
  });
};

// --- SUB-COMPONENTS ---

const FilterBar = ({
  filters,
  setFilters,
  onApply,
  defaultDateRange
}: {
  filters: FilterState;
  setFilters: (f: FilterState) => void;
  onApply: () => void;
  defaultDateRange?: Pick<FilterState, 'startDate' | 'endDate'>;
}) => {
  const { activeBusiness } = useAuth();
  const [loading, setLoading] = useState(false);

  // centralized data access
  const { data: companies = [] } = useResource<Company>('companies');
  const { data: brands = [] } = useResource<Brand>('brands');
  const { data: outlets = [] } = useResource<Outlet>('outlets');

  // restrict by business
  const businessCompanies = useMemo(
    () => (companies || []).filter((c) => c.businessId === activeBusiness?.id),
    [companies, activeBusiness]
  );

  const businessBrands = useMemo(
    () => (brands || []).filter((b) => (b.businessId ?? '') === (activeBusiness?.id ?? '')),
    [brands, activeBusiness]
  );

  const businessOutlets = useMemo(
    () => (outlets || []).filter((o) => o.businessId === activeBusiness?.id),
    [outlets, activeBusiness]
  );

  // dependent dropdowns
  const filteredBrands = useMemo(() => {
    // we don't assume brand.companyId exists; filter brands by outlets relation if company selected
    if (!filters.companyId) return businessBrands;

    const outletBrandIds = new Set(
      businessOutlets.filter((o) => o.companyId === filters.companyId).map((o) => o.brandId)
    );
    return businessBrands.filter((b) => outletBrandIds.has(b.id));
  }, [filters.companyId, businessBrands, businessOutlets]);

  const filteredOutlets = useMemo(() => {
    if (filters.brandId) return businessOutlets.filter((o) => o.brandId === filters.brandId);
    if (filters.companyId) return businessOutlets.filter((o) => o.companyId === filters.companyId);
    return businessOutlets;
  }, [filters.brandId, filters.companyId, businessOutlets]);

  const handleApply = () => {
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      onApply();
    }, 500);
  };

  const handleReset = () => {
    const fallbackEndDate = new Date();
    fallbackEndDate.setDate(fallbackEndDate.getDate() - 1);
    const fallbackStartDate = new Date(fallbackEndDate);
    fallbackStartDate.setDate(fallbackEndDate.getDate() - 30);

    const resetStartDate = defaultDateRange?.startDate || fallbackStartDate.toISOString().split('T')[0];
    const resetEndDate = defaultDateRange?.endDate || fallbackEndDate.toISOString().split('T')[0];

    setFilters({
      companyId: '',
      brandId: '',
      outletId: '',
      startDate: resetStartDate,
      endDate: resetEndDate
    });
    setTimeout(onApply, 50);
  };

  const handleCompanyChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setFilters({
      ...filters,
      companyId: e.target.value,
      brandId: '',
      outletId: ''
    });
  };

  const handleBrandChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const brandId = e.target.value;
    if (!brandId) {
      setFilters({ ...filters, brandId: '', outletId: '' });
      return;
    }
    // if brand selected, try infer company from any outlet under that brand
    const anyOutlet = businessOutlets.find((o) => o.brandId === brandId);
    setFilters({
      ...filters,
      brandId,
      companyId: anyOutlet?.companyId || filters.companyId,
      outletId: ''
    });
  };

  const handleOutletChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const outletId = e.target.value;
    if (!outletId) {
      setFilters({ ...filters, outletId: '' });
      return;
    }
    const outlet = businessOutlets.find((o) => o.id === outletId);
    if (outlet) {
      setFilters({
        ...filters,
        outletId,
        brandId: outlet.brandId,
        companyId: outlet.companyId
      });
    }
  };

  return (
    <div className="bg-white p-3 rounded-xl border border-gray-200 shadow-sm flex flex-col lg:flex-row items-end gap-3">
      <div className="flex-1 w-full space-y-1">
        <label className="block text-xs font-bold text-gray-500 uppercase">Perusahaan</label>
        <select
          className="w-full text-sm border-gray-300 rounded-lg h-[38px] bg-gray-50 focus:bg-white transition-colors"
          value={filters.companyId}
          onChange={handleCompanyChange}
        >
          <option value="">Semua Perusahaan</option>
          {businessCompanies.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      <div className="flex-1 w-full space-y-1">
        <label className="block text-xs font-bold text-gray-500 uppercase">Brand</label>
        <select
          className="w-full text-sm border-gray-300 rounded-lg h-[38px] bg-gray-50 focus:bg-white transition-colors"
          value={filters.brandId}
          onChange={handleBrandChange}
        >
          <option value="">Semua Brand</option>
          {filteredBrands.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </select>
      </div>

      <div className="flex-1 w-full space-y-1">
        <label className="block text-xs font-bold text-gray-500 uppercase">Outlet</label>
        <select
          className="w-full text-sm border-gray-300 rounded-lg h-[38px] bg-gray-50 focus:bg-white transition-colors"
          value={filters.outletId}
          onChange={handleOutletChange}
        >
          <option value="">Semua Outlet</option>
          {filteredOutlets.map((o) => (
            <option key={o.id} value={o.id}>
              {o.name}
            </option>
          ))}
        </select>
      </div>

      <div className="w-full lg:w-32 space-y-1">
        <label className="block text-xs font-bold text-gray-500 uppercase">Dari</label>
        <input
          type="date"
          className="w-full text-sm border-gray-300 rounded-lg h-[38px]"
          value={filters.startDate}
          onChange={(e) => setFilters({ ...filters, startDate: e.target.value })}
        />
      </div>

      <div className="w-full lg:w-32 space-y-1">
        <label className="block text-xs font-bold text-gray-500 uppercase">Sampai</label>
        <input
          type="date"
          className="w-full text-sm border-gray-300 rounded-lg h-[38px]"
          value={filters.endDate}
          onChange={(e) => setFilters({ ...filters, endDate: e.target.value })}
        />
      </div>

      <div className="flex gap-2">
        <Button variant="secondary" onClick={handleReset} className="h-[38px]" title="Reset Filter">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
            />
          </svg>
        </Button>
        <Button onClick={handleApply} disabled={loading} className="h-[38px] flex items-center justify-center gap-2 px-6">
          {loading ? '...' : 'Terapkan'}
        </Button>
      </div>
    </div>
  );
};

const SalesReportView = ({
  filters,
  validOutletIds,
  outletsById,
  salesData,
  loading
}: {
  filters: FilterState;
  validOutletIds: string[];
  outletsById: Record<string, Outlet>;
  salesData: SalesReportItem[];
  loading: boolean;
}) => {
  const [expandedOutletIds, setExpandedOutletIds] = useState<Set<string>>(new Set());

  const filteredData = useMemo(
    () => filterDataByOutletScope(salesData, filters, validOutletIds, outletsById),
    [salesData, filters, validOutletIds, outletsById]
  );

  const groupedData = useMemo(() => {
    const groups: Record<string, { name: string; items: SalesReportItem[] }> = {};

    filteredData.forEach((item) => {
      const outletName = outletsById[item.outletId]?.name || item.outlet || '-';
      if (!groups[item.outletId]) groups[item.outletId] = { name: outletName, items: [] };
      groups[item.outletId].items.push(item);
    });

    return Object.entries(groups).map(([id, data]) => {
      const totalGross = data.items.reduce((s, i) => s + i.gross, 0);
      const totalDisc = data.items.reduce((s, i) => s + i.discount, 0);
      const totalService = data.items.reduce((s, i) => s + i.service, 0);
      const totalTax = data.items.reduce((s, i) => s + i.tax, 0);
      const totalNet = totalGross - totalDisc + totalService;

      return {
        outletId: id,
        outletName: data.name,
        items: data.items,
        totals: { gross: totalGross, discount: totalDisc, service: totalService, tax: totalTax, net: totalNet }
      };
    });
  }, [filteredData, outletsById]);

  const toggleExpand = (id: string) => {
    const newSet = new Set(expandedOutletIds);
    if (newSet.has(id)) newSet.delete(id);
    else newSet.add(id);
    setExpandedOutletIds(newSet);
  };

  const grandTotalNet = groupedData.reduce((s, g) => s + g.totals.net, 0);

  if (loading) return <div className="py-10 text-center text-gray-500">Memuat laporan...</div>;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left w-10"></th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Outlet</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Gross Sales</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Diskon</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Service</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Net Sales</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase border-l border-gray-200">
                  Pajak (PB1)
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-200 bg-white">
              {groupedData.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-8 text-gray-500">
                    Tidak ada data penjualan pada periode ini.
                  </td>
                </tr>
              ) : (
                groupedData.map((group) => {
                  const isExpanded = expandedOutletIds.has(group.outletId);
                  return (
                    <React.Fragment key={group.outletId}>
                      <tr
                        className="hover:bg-gray-50 transition-colors font-semibold bg-gray-50/50 cursor-pointer"
                        onClick={() => toggleExpand(group.outletId)}
                      >
                        <td className="px-6 py-4 text-center">
                          <button className={`text-gray-400 transform transition-transform ${isExpanded ? 'rotate-90' : ''}`}>
                            ▶
                          </button>
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-900">{group.outletName}</td>
                        <td className="px-6 py-4 text-sm text-right">Rp {group.totals.gross.toLocaleString()}</td>
                        <td className="px-6 py-4 text-sm text-right text-red-600">- Rp {group.totals.discount.toLocaleString()}</td>
                        <td className="px-6 py-4 text-sm text-right">Rp {group.totals.service.toLocaleString()}</td>
                        <td className="px-6 py-4 text-sm text-right text-indigo-700">Rp {group.totals.net.toLocaleString()}</td>
                        <td className="px-6 py-4 text-sm text-right text-gray-500 border-l border-gray-200">
                          Rp {group.totals.tax.toLocaleString()}
                        </td>
                      </tr>

                      {isExpanded &&
                        group.items.map((row, idx) => {
                          const rowNet = row.gross - row.discount + row.service;
                          return (
                            <tr key={`${group.outletId}-${idx}`} className="bg-white border-b border-gray-100 last:border-0">
                              <td></td>
                              <td className="px-6 py-3 text-xs text-gray-500 pl-10 border-l-4 border-indigo-100">
                                {row.date} <span className="text-gray-400 ml-1">({row.transactions} Trx)</span>
                              </td>
                              <td className="px-6 py-3 text-xs text-right font-mono text-gray-600">Rp {row.gross.toLocaleString()}</td>
                              <td className="px-6 py-3 text-xs text-right font-mono text-red-500">- Rp {row.discount.toLocaleString()}</td>
                              <td className="px-6 py-3 text-xs text-right font-mono text-gray-600">Rp {row.service.toLocaleString()}</td>
                              <td className="px-6 py-3 text-xs text-right font-mono font-bold text-gray-800">
                                Rp {rowNet.toLocaleString()}
                              </td>
                              <td className="px-6 py-3 text-xs text-right font-mono text-gray-400 border-l border-gray-100">
                                Rp {row.tax.toLocaleString()}
                              </td>
                            </tr>
                          );
                        })}
                    </React.Fragment>
                  );
                })
              )}
            </tbody>

            <tfoot className="bg-indigo-50 font-bold border-t-2 border-indigo-100">
              <tr>
                <td colSpan={5} className="px-6 py-4 text-right text-sm uppercase text-indigo-900">
                  Total Net Sales (Semua Outlet)
                </td>
                <td className="px-6 py-4 text-right text-sm text-indigo-700">Rp {grandTotalNet.toLocaleString()}</td>
                <td className="px-6 py-4 bg-gray-100"></td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  );
};

const MenuReportView = ({
  filters,
  validOutletIds,
  outletsById,
  menuData,
  loading
}: {
  filters: FilterState;
  validOutletIds: string[];
  outletsById: Record<string, Outlet>;
  menuData: MenuReportItem[];
  loading: boolean;
}) => {
  const [expandedItemIds, setExpandedItemIds] = useState<Set<string>>(new Set());
  const [expandedOutletKeys, setExpandedOutletKeys] = useState<Set<string>>(new Set());

  const filteredData = useMemo(
    () => filterDataByOutletScope(menuData, filters, validOutletIds, outletsById),
    [menuData, filters, validOutletIds, outletsById]
  );

  const groupedData = useMemo(() => {
    const menuMap = new Map<string, any>();

    filteredData.forEach((item) => {
      if (!menuMap.has(item.menuId)) {
        menuMap.set(item.menuId, {
          id: item.menuId,
          name: item.menuName,
          sku: item.sku,
          image: item.image,
          totalQty: 0,
          totalSales: 0,
          outlets: new Map<string, any>()
        });
      }

      const menuEntry = menuMap.get(item.menuId);
      if (!menuEntry.image && item.image) menuEntry.image = item.image;
      if (!menuEntry.sku && item.sku) menuEntry.sku = item.sku;
      menuEntry.totalQty += item.qty;
      menuEntry.totalSales += item.total;

      if (!menuEntry.outlets.has(item.outletId)) {
        const outletName = outletsById[item.outletId]?.name || item.outletName || '-';
        menuEntry.outlets.set(item.outletId, {
          outletId: item.outletId,
          outletName,
          totalQty: 0,
          totalSales: 0,
          dates: []
        });
      }

      const outletEntry = menuEntry.outlets.get(item.outletId);
      outletEntry.totalQty += item.qty;
      outletEntry.totalSales += item.total;
      outletEntry.dates.push(item);
    });

    return Array.from(menuMap.values()).map((menu) => ({
      ...menu,
      outlets: Array.from(menu.outlets.values())
    }));
  }, [filteredData, outletsById]);

  const toggleExpandMenu = (id: string) => {
    const newSet = new Set(expandedItemIds);
    if (newSet.has(id)) newSet.delete(id);
    else newSet.add(id);
    setExpandedItemIds(newSet);
  };

  const toggleExpandOutlet = (key: string) => {
    const newSet = new Set(expandedOutletKeys);
    if (newSet.has(key)) newSet.delete(key);
    else newSet.add(key);
    setExpandedOutletKeys(newSet);
  };

  if (loading) return <div className="py-10 text-center text-gray-500">Memuat laporan...</div>;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left w-10"></th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase w-16">Foto</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Item Menu & SKU</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Terjual (Qty)</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Total Penjualan</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-200 bg-white">
              {groupedData.length === 0 ? (
                <tr>
                  <td colSpan={5} className="text-center py-8 text-gray-500">
                    Tidak ada data penjualan menu pada periode ini.
                  </td>
                </tr>
              ) : (
                groupedData.map((menu: any) => {
                  const isMenuExpanded = expandedItemIds.has(menu.id);
                  return (
                    <React.Fragment key={menu.id}>
                      <tr
                        className="hover:bg-gray-50 transition-colors font-semibold bg-gray-50/50 cursor-pointer"
                        onClick={() => toggleExpandMenu(menu.id)}
                      >
                        <td className="px-6 py-4 text-center">
                          <button className={`text-gray-400 transform transition-transform ${isMenuExpanded ? 'rotate-90' : ''}`}>
                            ▶
                          </button>
                        </td>
                        <td className="px-6 py-4">
                          <div className="h-10 w-10 bg-gray-200 rounded-lg overflow-hidden border border-gray-200">
                            {menu.image ? (
                              <img src={menu.image} alt={menu.name} className="w-full h-full object-cover" />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-gray-400">
                                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={1.5}
                                    d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                                  />
                                </svg>
                              </div>
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-900">
                          <div className="font-bold">{menu.name}</div>
                          <div className="text-xs text-gray-500 font-mono mt-0.5">{menu.sku || '-'}</div>
                        </td>
                        <td className="px-6 py-4 text-sm text-right">{menu.totalQty}</td>
                        <td className="px-6 py-4 text-sm text-right text-indigo-700">Rp {menu.totalSales.toLocaleString()}</td>
                      </tr>

                      {isMenuExpanded &&
                        menu.outlets.map((outletGroup: any) => {
                          const outletKey = `${menu.id}-${outletGroup.outletId}`;
                          const isOutletExpanded = expandedOutletKeys.has(outletKey);

                          return (
                            <React.Fragment key={outletKey}>
                              <tr
                                className="bg-white hover:bg-blue-50 cursor-pointer border-b border-gray-100"
                                onClick={() => toggleExpandOutlet(outletKey)}
                              >
                                <td></td>
                                <td></td>
                                <td className="px-6 py-3 pl-10 text-xs text-gray-700 font-medium border-l-4 border-indigo-100 flex items-center gap-2">
                                  <button className={`text-gray-400 transform transition-transform ${isOutletExpanded ? 'rotate-90' : ''}`}>
                                    ▶
                                  </button>
                                  {outletGroup.outletName}
                                </td>
                                <td className="px-6 py-3 text-xs text-right font-medium text-gray-700">{outletGroup.totalQty}</td>
                                <td className="px-6 py-3 text-xs text-right font-medium text-gray-800">
                                  Rp {outletGroup.totalSales.toLocaleString()}
                                </td>
                              </tr>

                              {isOutletExpanded &&
                                outletGroup.dates
                                  .sort((a: any, b: any) => new Date(b.date).getTime() - new Date(a.date).getTime())
                                  .map((dateItem: any, idx: number) => (
                                    <tr key={`${outletKey}-${idx}`} className="bg-gray-50/50 border-b border-gray-100 last:border-0">
                                      <td></td>
                                      <td></td>
                                      <td className="px-6 py-2 pl-20 text-xs text-gray-500 border-l-4 border-gray-200">
                                        {new Date(dateItem.date).toLocaleDateString('id-ID', {
                                          weekday: 'long',
                                          day: 'numeric',
                                          month: 'long',
                                          year: 'numeric'
                                        })}
                                      </td>
                                      <td className="px-6 py-2 text-xs text-right font-mono text-gray-500">{dateItem.qty}</td>
                                      <td className="px-6 py-2 text-xs text-right font-mono text-gray-500">
                                        Rp {dateItem.total.toLocaleString()}
                                      </td>
                                    </tr>
                                  ))}
                            </React.Fragment>
                          );
                        })}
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

const StockReportView = ({
  outletsById,
  stockData,
  loading
}: {
  outletsById: Record<string, Outlet>;
  stockData: StockReportItem[];
  loading: boolean;
}) => {
  const [expandedOutletIds, setExpandedOutletIds] = useState<Set<string>>(new Set());
  const filteredData = stockData;

  const groupedData = useMemo(() => {
    const groups: Record<string, { name: string; items: Record<string, any> }> = {};

    filteredData.forEach((item) => {
      const outletName = outletsById[item.outletId]?.name || item.outlet || '-';
      if (!groups[item.outletId]) groups[item.outletId] = { name: outletName, items: {} };

      const itemKey = item.item;
      if (!groups[item.outletId].items[itemKey]) {
        groups[item.outletId].items[itemKey] = {
          item: item.item,
          unit: item.unit,
          initial: null,
          in: 0,
          out: 0,
          final: 0,
          cogs: item.cogs,
          minDate: item.date
        };
      }

      const entry = groups[item.outletId].items[itemKey];
      entry.in += item.in;
      entry.out += item.out;

      if (item.date <= entry.minDate) {
        entry.initial = item.initial;
        entry.minDate = item.date;
      }
    });

    return Object.entries(groups).map(([id, data]) => {
      const aggregatedItems = Object.values(data.items).map((it: any) => {
        const finalStock = (it.initial || 0) + it.in - it.out;
        return { ...it, final: finalStock, initial: it.initial || 0 };
      });

      const totalValuation = aggregatedItems.reduce((s, it: any) => s + it.final * it.cogs, 0);
      return { outletId: id, outletName: data.name, items: aggregatedItems, totalValuation };
    });
  }, [filteredData, outletsById]);

  const toggleExpand = (id: string) => {
    const newSet = new Set(expandedOutletIds);
    if (newSet.has(id)) newSet.delete(id);
    else newSet.add(id);
    setExpandedOutletIds(newSet);
  };

  if (loading) return <div className="py-10 text-center text-gray-500">Memuat laporan...</div>;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left w-10"></th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Outlet / Item</th>
                <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase">Satuan</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Stok Awal</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-green-600 uppercase">Masuk</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-red-600 uppercase">Keluar</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-900 uppercase">Stok Akhir</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Valuasi Akhir</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-200">
              {groupedData.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center py-8 text-gray-500">
                    Tidak ada data stok pada periode ini.
                  </td>
                </tr>
              ) : (
                groupedData.map((group) => {
                  const isExpanded = expandedOutletIds.has(group.outletId);
                  return (
                    <React.Fragment key={group.outletId}>
                      <tr
                        className="hover:bg-gray-50 transition-colors font-semibold bg-gray-50/50 cursor-pointer"
                        onClick={() => toggleExpand(group.outletId)}
                      >
                        <td className="px-6 py-4 text-center">
                          <button className={`text-gray-400 transform transition-transform ${isExpanded ? 'rotate-90' : ''}`}>▶</button>
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-900" colSpan={6}>
                          {group.outletName}
                        </td>
                        <td className="px-6 py-4 text-sm text-right text-indigo-700">Rp {group.totalValuation.toLocaleString()}</td>
                      </tr>

                      {isExpanded &&
                        group.items.map((row: any, idx: number) => (
                          <tr key={`${group.outletId}-${idx}`} className="bg-white hover:bg-gray-50">
                            <td></td>
                            <td className="px-6 py-3 text-sm font-medium text-gray-700 pl-10 border-l-4 border-indigo-100">
                              {row.item}
                            </td>
                            <td className="px-6 py-3 text-sm text-center text-gray-500">{row.unit}</td>
                            <td className="px-6 py-3 text-sm text-right font-mono text-gray-500">{row.initial}</td>
                            <td className="px-6 py-3 text-sm text-right font-mono text-green-600">+{row.in}</td>
                            <td className="px-6 py-3 text-sm text-right font-mono text-red-600">-{row.out}</td>
                            <td className="px-6 py-3 text-sm text-right font-mono font-bold bg-gray-50">{row.final}</td>
                            <td className="px-6 py-3 text-sm text-right font-mono text-gray-600">
                              Rp {(row.final * row.cogs).toLocaleString()}
                            </td>
                          </tr>
                        ))}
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

const PnLView = ({
  filters,
  validOutletIds,
  outletsById
}: {
  filters: FilterState;
  validOutletIds: string[];
  outletsById: Record<string, Outlet>;
}) => {
  const [expandedOutletIds, setExpandedOutletIds] = useState<Set<string>>(new Set());
  const { data: pnlData = [], loading } = useResource<PnLReportItem>('pnlReports');

  const filteredData = useMemo(
    () => filterDataByOutletScope(pnlData, filters, validOutletIds, outletsById),
    [pnlData, filters, validOutletIds, outletsById]
  );

  const groupedData = useMemo(() => {
    const groups: Record<
      string,
      { outlet: string; outletId: string; revenue: number; cogs: number; expenses: number }
    > = {};

    filteredData.forEach((item) => {
      const outletName = outletsById[item.outletId]?.name || item.outlet || '-';
      if (!groups[item.outletId]) groups[item.outletId] = { outlet: outletName, outletId: item.outletId, revenue: 0, cogs: 0, expenses: 0 };
      groups[item.outletId].revenue += item.revenue;
      groups[item.outletId].cogs += item.cogs;
      groups[item.outletId].expenses += item.expenses;
    });

    return Object.values(groups).map((item) => {
      const grossProfit = item.revenue - item.cogs;
      const netProfit = grossProfit - item.expenses;
      return { ...item, grossProfit, netProfit };
    });
  }, [filteredData, outletsById]);

  const toggleExpand = (id: string) => {
    const newSet = new Set(expandedOutletIds);
    if (newSet.has(id)) newSet.delete(id);
    else newSet.add(id);
    setExpandedOutletIds(newSet);
  };

  const overallNetProfit = groupedData.reduce((s, i) => s + i.netProfit, 0);

  if (loading) return <div className="py-10 text-center text-gray-500">Memuat laporan...</div>;

  return (
    <div className="max-w-5xl mx-auto animate-fade-in">
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-gray-200 bg-gray-50 flex justify-between items-center">
          <h3 className="text-xl font-bold text-gray-900">Laporan Laba Rugi</h3>
          <div className="text-right">
            <p className="text-xs text-gray-500 uppercase font-bold">Total Laba Bersih</p>
            <p className={`text-xl font-bold ${overallNetProfit >= 0 ? 'text-green-600' : 'text-red-600'}`}>
              Rp {overallNetProfit.toLocaleString()}
            </p>
          </div>
        </div>

        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-white">
            <tr>
              <th className="px-6 py-3 text-left w-10"></th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Outlet</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Revenue (Penjualan)</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Gross Profit</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Net Profit</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-gray-200">
            {groupedData.length === 0 ? (
              <tr>
                <td colSpan={5} className="text-center py-8 text-gray-500">
                  Tidak ada data keuangan pada periode ini.
                </td>
              </tr>
            ) : (
              groupedData.map((group) => {
                const isExpanded = expandedOutletIds.has(group.outletId);
                return (
                  <React.Fragment key={group.outletId}>
                    <tr className="hover:bg-gray-50 transition-colors font-medium cursor-pointer" onClick={() => toggleExpand(group.outletId)}>
                      <td className="px-6 py-4 text-center">
                        <button className={`text-gray-400 transform transition-transform ${isExpanded ? 'rotate-90' : ''}`}>▶</button>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-900">{group.outlet}</td>
                      <td className="px-6 py-4 text-sm text-right text-gray-600">Rp {group.revenue.toLocaleString()}</td>
                      <td className="px-6 py-4 text-sm text-right text-blue-700">Rp {group.grossProfit.toLocaleString()}</td>
                      <td className={`px-6 py-4 text-sm text-right font-bold ${group.netProfit >= 0 ? 'text-green-700' : 'text-red-700'}`}>
                        Rp {group.netProfit.toLocaleString()}
                      </td>
                    </tr>

                    {isExpanded && (
                      <tr className="bg-gray-50/50">
                        <td></td>
                        <td colSpan={4} className="p-0">
                          <div className="px-6 py-4 pl-10 border-l-4 border-indigo-100 text-sm space-y-2">
                            <div className="flex justify-between border-b border-gray-200 pb-2">
                              <span className="text-gray-500">Total Penjualan Bersih</span>
                              <span className="font-mono">Rp {group.revenue.toLocaleString()}</span>
                            </div>
                            <div className="flex justify-between text-red-600">
                              <span>(-) Harga Pokok Penjualan (HPP/COGS)</span>
                              <span className="font-mono">Rp {group.cogs.toLocaleString()}</span>
                            </div>
                            <div className="flex justify-between font-bold text-gray-700 pt-1">
                              <span>= LABA KOTOR (GROSS PROFIT)</span>
                              <span className="font-mono">Rp {group.grossProfit.toLocaleString()}</span>
                            </div>
                            <div className="flex justify-between text-red-600 pt-2">
                              <span>(-) Biaya Operasional (Expenses)</span>
                              <span className="font-mono">Rp {group.expenses.toLocaleString()}</span>
                            </div>
                            <div className="flex justify-between font-bold text-lg text-indigo-700 pt-2 border-t border-gray-300 mt-2">
                              <span>= LABA BERSIH (NET PROFIT)</span>
                              <span className="font-mono">Rp {group.netProfit.toLocaleString()}</span>
                            </div>
                          </div>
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
  );
};

// --- Shared Layout Wrapper ---
const ReportLayout = ({ title, children, filters, setFilters, onApplyFilters, onDownload, defaultDateRange }: any) => {
  return (
    <div className="space-y-6 pb-20">
      <header className="flex flex-col md:flex-row md:justify-between md:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">{title}</h2>
          <p className="text-gray-500 text-base">Analisis performa bisnis, keuangan, dan inventaris.</p>
        </div>
        <Button variant="secondary" className="flex items-center gap-2" onClick={onDownload}>
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
            />
          </svg>
          Download Laporan
        </Button>
      </header>

      <FilterBar filters={filters} setFilters={setFilters} onApply={onApplyFilters} defaultDateRange={defaultDateRange} />

      <div className="min-h-[400px]">{children}</div>
    </div>
  );
};

// Helper hook to get valid outlets for active business
const useBusinessOutlets = () => {
  const { activeBusiness } = useAuth();
  const { data: outlets = [] } = useResource<Outlet>('outlets');

  return useMemo(() => {
    if (!activeBusiness) return [];
    return (outlets || []).filter((o) => o.businessId === activeBusiness.id).map((o) => o.id);
  }, [activeBusiness, outlets]);
};

const useOutletsById = () => {
  const { data: outlets = [] } = useResource<Outlet>('outlets');
  return useMemo(() => buildOutletMap(outlets || []), [outlets]);
};

// --- EXPORTED PAGES ---

export const SalesReportPage = () => {
  const defaultDateRange = getLast30DaysIncludingTodayRange();
  const [filters, setFilters] = useState<FilterState>({
    companyId: '',
    brandId: '',
    outletId: '',
    startDate: defaultDateRange.startDate,
    endDate: defaultDateRange.endDate
  });
  const [appliedFilters, setAppliedFilters] = useState(filters);

  const validOutletIds = useBusinessOutlets();
  const outletsById = useOutletsById();

  const { data: orders = [], loading } = useResource<Order>('orders');
  const salesData = useMemo(
    () => buildSalesReportRowsFromOrders(orders, outletsById),
    [orders, outletsById]
  );

  const handleDownload = () => {
    const data = filterDataByOutletScope(salesData, appliedFilters, validOutletIds, outletsById);
    downloadCSV(data, 'Laporan_Penjualan');
  };

  return (
    <ReportLayout
      title="Laporan Penjualan"
      filters={filters}
      setFilters={setFilters}
      onApplyFilters={() => setAppliedFilters(filters)}
      onDownload={handleDownload}
      defaultDateRange={defaultDateRange}
    >
      <SalesReportView
        filters={appliedFilters}
        validOutletIds={validOutletIds}
        outletsById={outletsById}
        salesData={salesData}
        loading={loading}
      />
    </ReportLayout>
  );
};

export const MenuReportPage = () => {
  const defaultEndDate = new Date();
  defaultEndDate.setDate(defaultEndDate.getDate() - 1);
  const defaultStartDate = new Date(defaultEndDate);
  defaultStartDate.setDate(defaultEndDate.getDate() - 29);

  const [filters, setFilters] = useState<FilterState>({
    companyId: '',
    brandId: '',
    outletId: '',
    startDate: defaultStartDate.toISOString().split('T')[0],
    endDate: defaultEndDate.toISOString().split('T')[0]
  });
  const [appliedFilters, setAppliedFilters] = useState(filters);

  const validOutletIds = useBusinessOutlets();
  const outletsById = useOutletsById();

  const { data: orders = [], loading } = useResource<Order>('orders');
  const menuData = useMemo(
    () => buildMenuReportRowsFromOrders(orders, outletsById),
    [orders, outletsById]
  );

  const handleDownload = () => {
    const data = filterDataByOutletScope(menuData, appliedFilters, validOutletIds, outletsById);
    downloadCSV(data, 'Laporan_Menu');
  };

  return (
    <ReportLayout
      title="Laporan Menu"
      filters={filters}
      setFilters={setFilters}
      onApplyFilters={() => setAppliedFilters(filters)}
      onDownload={handleDownload}
    >
      <MenuReportView
        filters={appliedFilters}
        validOutletIds={validOutletIds}
        outletsById={outletsById}
        menuData={menuData}
        loading={loading}
      />
    </ReportLayout>
  );
};

export const StockReportPage = () => {
  const defaultDateRange = getLast30DaysIncludingTodayRange();
  const [filters, setFilters] = useState<FilterState>({
    companyId: '',
    brandId: '',
    outletId: '',
    startDate: defaultDateRange.startDate,
    endDate: defaultDateRange.endDate
  });
  const [appliedFilters, setAppliedFilters] = useState(filters);

  const validOutletIds = useBusinessOutlets();
  const outletsById = useOutletsById();

  const { data: orders = [], loading: ordersLoading } = useResource<Order>('orders');
  const { data: recipes = [], loading: recipesLoading } = useResource<RecipeRowLike>('recipes');
  const { data: rawMaterials = [], loading: materialsLoading } = useResource<RawMaterial>('rawMaterials');
  const stockLoading = ordersLoading || recipesLoading || materialsLoading;

  const stockData = useMemo(
    () =>
      buildStockReportRowsFromOrders({
        orders,
        recipes,
        rawMaterials,
        filters: appliedFilters,
        validOutletIds,
        outletsById,
      }),
    [orders, recipes, rawMaterials, appliedFilters, validOutletIds, outletsById]
  );

  const handleDownload = () => {
    downloadCSV(stockData, 'Laporan_Stok');
  };

  return (
    <ReportLayout
      title="Laporan Stok"
      filters={filters}
      setFilters={setFilters}
      onApplyFilters={() => setAppliedFilters(filters)}
      onDownload={handleDownload}
      defaultDateRange={defaultDateRange}
    >
      <StockReportView outletsById={outletsById} stockData={stockData} loading={stockLoading} />
    </ReportLayout>
  );
};

export const PnLReportPage = () => {
  const [filters, setFilters] = useState<FilterState>({
    companyId: '',
    brandId: '',
    outletId: '',
    startDate: new Date().toISOString().split('T')[0],
    endDate: new Date().toISOString().split('T')[0]
  });
  const [appliedFilters, setAppliedFilters] = useState(filters);

  const validOutletIds = useBusinessOutlets();
  const outletsById = useOutletsById();

  const { data: pnlData = [] } = useResource<PnLReportItem>('pnlReports');

  const handleDownload = () => {
    const data = filterDataByOutletScope(pnlData, appliedFilters, validOutletIds, outletsById);
    downloadCSV(data, 'Laporan_Laba_Rugi');
  };

  return (
    <ReportLayout
      title="Laporan Laba Rugi"
      filters={filters}
      setFilters={setFilters}
      onApplyFilters={() => setAppliedFilters(filters)}
      onDownload={handleDownload}
    >
      <PnLView filters={appliedFilters} validOutletIds={validOutletIds} outletsById={outletsById} />
    </ReportLayout>
  );
};
