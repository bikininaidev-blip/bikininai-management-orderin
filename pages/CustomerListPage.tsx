// src/pages/CustomerListPage.tsx
import React, { useState, useMemo, useEffect } from 'react';
import { Button } from '../components/Button';
import { useAuth } from '../context/AuthContext';
import { useResource } from '../hooks/useResource';
import type { Json, Tables } from '../services/types';

// --- Types ---
type CustomerRow = Tables<'customers'>;
type Company = Tables<'companies'>;
type Brand = Tables<'brands'>;
type Outlet = Tables<'outlets'>;
type LoyaltyTier = Tables<'loyalty_tiers'>;

interface OrderHistory {
  id: string;
  date: string;
  outletId: string;
  outletName: string;
  items: string[];
  total: number;
  status: 'Completed' | 'Cancelled';
}

interface Customer {
  id: string;
  businessId: string;
  name: string;
  phone: string;
  email: string;
  totalOrders: number;
  totalSpend: number;
  firstVisit: string;
  lastVisit: string;
  memberTier: string; // can be '' when no tier exists
  history: OrderHistory[];
}

interface CustomerFormValues {
  name: string;
  phone: string;
  email: string;
}

type SortColumn = 'pelanggan' | 'kontak' | 'statistik' | 'jangkauan' | 'terakhir';
type SortDirection = 'asc' | 'desc';

const NON_MEMBER_FILTER = '__NON_MEMBER__';
const DEFAULT_PAGE_SIZE = 25;
const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];

const todayIso = () => new Date().toISOString().split('T')[0];

const toValidDate = (value: unknown, fallback: string) => {
  if (typeof value !== 'string' || !value) return fallback;
  return Number.isNaN(Date.parse(value)) ? fallback : value;
};

const toHistory = (value: Json): OrderHistory[] => {
  if (!Array.isArray(value)) return [];

  return value
    .map((entry, index) => {
      const safe = entry && typeof entry === 'object' && !Array.isArray(entry) ? (entry as Record<string, unknown>) : {};
      const rawItems = safe.items;

      return {
        id: typeof safe.id === 'string' && safe.id ? safe.id : `H-${index + 1}`,
        date: toValidDate(safe.date, new Date().toISOString()),
        outletId: typeof safe.outletId === 'string' ? safe.outletId : '',
        outletName: typeof safe.outletName === 'string' && safe.outletName ? safe.outletName : 'Outlet',
        items: Array.isArray(rawItems)
          ? rawItems.map((item) => (typeof item === 'string' ? item : String(item ?? '').trim())).filter(Boolean)
          : [],
        total: typeof safe.total === 'number' ? safe.total : Number(safe.total) || 0,
        status: String(safe.status || '').toLowerCase() === 'cancelled' ? 'Cancelled' : 'Completed'
      } as OrderHistory;
    })
    .filter((entry) => Boolean(entry.id));
};

const normalizeCustomer = (row: CustomerRow): Customer => {
  const fallbackDate = todayIso();
  const firstVisit = toValidDate(row.firstVisit, fallbackDate);

  return {
    id: row.id,
    businessId: row.businessId,
    name: row.name || 'Tanpa Nama',
    phone: row.phone || '-',
    email: row.email || '',
    totalOrders: typeof row.totalOrders === 'number' ? row.totalOrders : 0,
    totalSpend: typeof row.totalSpend === 'number' ? row.totalSpend : 0,
    firstVisit,
    lastVisit: toValidDate(row.lastVisit, firstVisit),
    memberTier: row.memberTier || '',
    history: toHistory(row.history)
  };
};

const OrderHistoryModal = ({
  isOpen,
  onClose,
  customer
}: {
  isOpen: boolean;
  onClose: () => void;
  customer?: Customer;
}) => {
  if (!isOpen || !customer) return null;

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-fade-in">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[80vh]">
        <div className="flex justify-between items-center p-4 border-b border-gray-100 bg-gray-50">
          <div>
            <h3 className="text-lg font-bold text-gray-900">Riwayat Pesanan</h3>
            <p className="text-xs text-gray-500">
              {customer.name} ({customer.phone})
            </p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-0">
          <table className="min-w-full divide-y divide-gray-100">
            <thead className="bg-gray-50 sticky top-0">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Order ID</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Outlet & Tanggal</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Items</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {(customer.history || [])
                .slice()
                .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
                .map((order) => (
                  <tr key={order.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="text-sm font-bold text-indigo-600">{order.id}</span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm font-medium text-gray-900">{order.outletName}</div>
                      <div className="text-xs text-gray-500">{new Date(order.date).toLocaleDateString('id-ID')}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-gray-600">{order.items.join(', ')}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right">
                      <span className="text-sm font-bold text-gray-900">Rp {order.total.toLocaleString()}</span>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
        <div className="p-4 border-t border-gray-100 bg-gray-50 text-right">
          <Button variant="secondary" onClick={onClose}>
            Tutup
          </Button>
        </div>
      </div>
    </div>
  );
};

const CustomerFormModal = ({
  isOpen,
  onClose,
  onSave,
  initialData
}: {
  isOpen: boolean;
  onClose: () => void;
  onSave: (customer: CustomerFormValues) => void;
  initialData?: Customer;
}) => {
  const [formData, setFormData] = useState({ name: '', phone: '', email: '' });

  useEffect(() => {
    if (!isOpen) return;
    if (initialData) setFormData({ name: initialData.name, phone: initialData.phone, email: initialData.email });
    else setFormData({ name: '', phone: '', email: '' });
  }, [isOpen, initialData]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(formData);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-fade-in">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden flex flex-col">
        <div className="flex justify-between items-center p-4 border-b border-gray-100 bg-gray-50">
          <h3 className="text-lg font-bold text-gray-900">{initialData ? 'Edit Pelanggan' : 'Tambah Pelanggan Baru'}</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Nama Lengkap <span className="text-red-500">*</span>
            </label>
            <input
              required
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Nomor Telepon (WhatsApp) <span className="text-red-500">*</span>
            </label>
            <div className="flex">
              <span className="inline-flex items-center px-3 rounded-l-lg border border-r-0 border-gray-300 bg-gray-50 text-gray-500 sm:text-sm">
                +62
              </span>
              <input
                required
                type="tel"
                value={formData.phone.startsWith('0') ? formData.phone.substring(1) : formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value.replace(/\D/g, '') })}
                className="flex-1 min-w-0 block w-full px-3 py-2 border border-gray-300 rounded-r-lg focus:ring-indigo-500 focus:border-indigo-500"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Email <span className="text-gray-400 font-normal">(Opsional)</span>
            </label>
            <input
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500"
            />
          </div>
          <div className="pt-4 flex justify-end gap-3">
            <Button type="button" variant="secondary" onClick={onClose}>
              Batal
            </Button>
            <Button type="submit">Simpan</Button>
          </div>
        </form>
      </div>
    </div>
  );
};

export const CustomerListPage = () => {
  const { activeBusiness } = useAuth();

  const [searchQuery, setSearchQuery] = useState('');

  // States
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | undefined>(undefined);
  const [viewHistoryCustomer, setViewHistoryCustomer] = useState<Customer | undefined>(undefined);
  const [showFilters, setShowFilters] = useState(false);

  // Filter States
  const [filterCompany, setFilterCompany] = useState('');
  const [filterBrand, setFilterBrand] = useState('');
  const [filterOutlet, setFilterOutlet] = useState('');
  const [filterTier, setFilterTier] = useState('');
  const [filterMinSpend, setFilterMinSpend] = useState('');
  const [filterMinOrders, setFilterMinOrders] = useState('');

  // Pagination + Sorting
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  const [sortColumn, setSortColumn] = useState<SortColumn>('pelanggan');
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  useEffect(() => {
    const timeout = window.setTimeout(() => setDebouncedSearch(searchQuery.trim()), 300);
    return () => window.clearTimeout(timeout);
  }, [searchQuery]);

  const hasClientOnlyFilters = useMemo(
    () =>
      Boolean(
        filterCompany ||
          filterBrand ||
          filterOutlet ||
          filterMinSpend ||
          filterMinOrders ||
          filterTier === NON_MEMBER_FILTER ||
          sortColumn === 'jangkauan'
      ),
    [filterCompany, filterBrand, filterOutlet, filterMinSpend, filterMinOrders, filterTier, sortColumn]
  );

  const serverSort = useMemo(() => {
    if (sortColumn === 'jangkauan') return undefined;

    const field =
      sortColumn === 'pelanggan'
        ? 'name'
        : sortColumn === 'kontak'
          ? 'phone'
          : sortColumn === 'statistik'
            ? 'totalOrders'
            : 'lastVisit';

    return `${field}:${sortDirection}`;
  }, [sortColumn, sortDirection]);

  const customerQuery = useMemo(() => {
    const query: Record<string, any> = {};

    if (debouncedSearch) query.q = debouncedSearch;
    if (filterTier && filterTier !== NON_MEMBER_FILTER) query.memberTier = filterTier;
    if (serverSort) query.sort = serverSort;

    // Use server-side pagination by default. Fall back to full dataset when
    // client-only filters are active (history-based scope, min thresholds, non-member, jangkauan sort).
    if (!hasClientOnlyFilters) {
      query.page = currentPage;
      query.limit = pageSize;
    }

    return query;
  }, [debouncedSearch, filterTier, serverSort, hasClientOnlyFilters, currentPage, pageSize]);

  // Customers
  const { data: customerRows, create, update, remove, meta: customerMeta } = useResource<CustomerRow>('customers', customerQuery);
  const customers = useMemo(() => customerRows.map(normalizeCustomer), [customerRows]);

  // Loyalty tiers
  const { data: loyaltyTiers } = useResource<LoyaltyTier>('loyaltyTiers');

  // Hierarchy resources
  const { data: companies } = useResource<Company>('companies');
  const { data: brands } = useResource<Brand>('brands');
  const { data: outlets } = useResource<Outlet>('outlets');

  // Business scoped (useResource already scopes, but keep safe)
  const scopedTiers = useMemo(() => {
    if (!activeBusiness) return loyaltyTiers;
    return (loyaltyTiers || []).filter((t) => !t.businessId || t.businessId === activeBusiness.id);
  }, [loyaltyTiers, activeBusiness]);

  // Default tier = lowest minSpend; if no tiers => ''
  const defaultTierName = useMemo(() => {
    const tiers = (scopedTiers || []).slice();
    if (tiers.length === 0) return '';
    tiers.sort((a, b) => {
      const aMin = typeof a.minSpend === 'number' ? a.minSpend : 0;
      const bMin = typeof b.minSpend === 'number' ? b.minSpend : 0;
      if (aMin !== bMin) return aMin - bMin;
      return (a.name || '').localeCompare(b.name || '');
    });
    return tiers[0]?.name || '';
  }, [scopedTiers]);

  // Dropdown Options
  const businessCompanies = useMemo(() => companies, [companies]);

  const availableBrands = useMemo(() => {
    if (!filterCompany) return brands;
    const companyBrandIds = new Set(outlets.filter((o) => o.companyId === filterCompany).map((o) => o.brandId));
    return brands.filter((b) => companyBrandIds.has(b.id));
  }, [filterCompany, brands, outlets]);

  const availableOutlets = useMemo(() => {
    const brandIds = filterBrand ? [filterBrand] : availableBrands.map((b) => b.id);
    return outlets.filter((o) => brandIds.includes(o.brandId) && (!filterCompany || o.companyId === filterCompany));
  }, [filterBrand, availableBrands, outlets, filterCompany]);

  const filteredCustomers = useMemo(() => {
    return customers.filter((c) => {
      const lowerQuery = searchQuery.toLowerCase();
      const matchesSearch =
        c.name.toLowerCase().includes(lowerQuery) ||
        c.phone.includes(lowerQuery) ||
        (c.email || '').toLowerCase().includes(lowerQuery);

      // Hierarchy Filter (customer history contains visits to selected scope)
      let matchesOutlet = true;

      if (filterOutlet) {
        matchesOutlet = (c.history || []).some((h) => h.outletId === filterOutlet);
      } else if (filterBrand) {
        const brandOutletIds = outlets.filter((o) => o.brandId === filterBrand).map((o) => o.id);
        matchesOutlet = (c.history || []).some((h) => brandOutletIds.includes(h.outletId));
      } else if (filterCompany) {
        const companyOutletIds = outlets.filter((o) => o.companyId === filterCompany).map((o) => o.id);
        matchesOutlet = (c.history || []).some((h) => companyOutletIds.includes(h.outletId));
      }

      const tierValue = (c.memberTier || '').trim();
      const matchesTier =
        !filterTier || (filterTier === NON_MEMBER_FILTER ? tierValue === '' : tierValue === filterTier);

      const matchesMinSpend = !filterMinSpend || c.totalSpend >= Number(filterMinSpend);
      const matchesMinOrders = !filterMinOrders || c.totalOrders >= Number(filterMinOrders);

      return matchesSearch && matchesOutlet && matchesTier && matchesMinSpend && matchesMinOrders;
    });
  }, [
    customers,
    searchQuery,
    filterCompany,
    filterBrand,
    filterOutlet,
    filterTier,
    filterMinSpend,
    filterMinOrders,
    outlets
  ]);

  const sortedCustomers = useMemo(() => {
    const rows = filteredCustomers.slice();
    const numeric = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : Number(v) || 0);
    const sign = sortDirection === 'asc' ? 1 : -1;

    const compare = (a: Customer, b: Customer) => {
      if (sortColumn === 'pelanggan') return a.name.localeCompare(b.name, 'id', { sensitivity: 'base' }) * sign;
      if (sortColumn === 'kontak') return a.phone.localeCompare(b.phone, 'id', { sensitivity: 'base' }) * sign;
      if (sortColumn === 'statistik') return (numeric(a.totalOrders) - numeric(b.totalOrders)) * sign;
      if (sortColumn === 'jangkauan') {
        const aReach = new Set((a.history || []).map((h) => h.outletId)).size;
        const bReach = new Set((b.history || []).map((h) => h.outletId)).size;
        return (aReach - bReach) * sign;
      }
      const aDate = Date.parse(a.lastVisit || '');
      const bDate = Date.parse(b.lastVisit || '');
      return ((Number.isNaN(aDate) ? 0 : aDate) - (Number.isNaN(bDate) ? 0 : bDate)) * sign;
    };

    if (hasClientOnlyFilters || sortColumn === 'jangkauan') {
      rows.sort(compare);
    }

    return rows;
  }, [filteredCustomers, sortColumn, sortDirection, hasClientOnlyFilters]);

  const totalItems = hasClientOnlyFilters ? sortedCustomers.length : Number(customerMeta?.total ?? sortedCustomers.length);
  const totalPages = Math.max(
    1,
    hasClientOnlyFilters ? Math.ceil(totalItems / pageSize) : Number(customerMeta?.totalPages ?? 1)
  );
  const safePage = Math.min(currentPage, totalPages);

  const pagedCustomers = useMemo(() => {
    if (!hasClientOnlyFilters) return sortedCustomers;
    const start = (safePage - 1) * pageSize;
    return sortedCustomers.slice(start, start + pageSize);
  }, [sortedCustomers, hasClientOnlyFilters, safePage, pageSize]);

  useEffect(() => {
    setCurrentPage(1);
  }, [
    activeBusiness?.id,
    debouncedSearch,
    filterCompany,
    filterBrand,
    filterOutlet,
    filterTier,
    filterMinSpend,
    filterMinOrders,
    sortColumn,
    sortDirection,
    pageSize
  ]);

  useEffect(() => {
    if (currentPage > totalPages) setCurrentPage(totalPages);
  }, [currentPage, totalPages]);

  const resetFilters = () => {
    setFilterCompany('');
    setFilterBrand('');
    setFilterOutlet('');
    setFilterTier('');
    setFilterMinSpend('');
    setFilterMinOrders('');
  };

  const handleSort = (column: SortColumn) => {
    setCurrentPage(1);

    if (sortColumn === column) {
      setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
      return;
    }

    setSortColumn(column);
    setSortDirection(column === 'pelanggan' || column === 'kontak' ? 'asc' : 'desc');
  };

  const getSortLabel = (column: SortColumn) => {
    if (sortColumn !== column) return '-';
    if (column === 'pelanggan' || column === 'kontak') return sortDirection === 'asc' ? 'A-Z' : 'Z-A';
    if (column === 'terakhir') return sortDirection === 'asc' ? 'Old-New' : 'New-Old';
    return sortDirection === 'asc' ? '0-9' : '9-0';
  };

  const handleSave = async (data: CustomerFormValues) => {
    if (!activeBusiness) return;
    const payload: Partial<CustomerRow> = {
      name: data.name.trim(),
      phone: data.phone.trim(),
      email: data.email.trim() || null
    };

    if (editingCustomer) {
      await update(editingCustomer.id, payload);
      return;
    }

    const today = todayIso();

    // Always set new customer tier to lowest tier, or null if no tiers exist.
    const tierForNewCustomer = defaultTierName || null;

    await create({
      ...payload,
      id: `CUST-${Date.now()}`,
      businessId: activeBusiness.id,
      totalOrders: 0,
      totalSpend: 0,
      firstVisit: today,
      lastVisit: today,
      memberTier: tierForNewCustomer,
      history: []
    });
  };

  const getTierStyle = (tierName: string) => {
    const name = (tierName || '').trim();
    if (!name) return 'bg-gray-100 text-gray-700 border-gray-200';

    const tier = scopedTiers.find((t) => t.name === name);
    const color = (tier?.color || '').toLowerCase();

    if (color.includes('orange')) return 'bg-orange-100 text-orange-800 border-orange-200';
    if (color.includes('gray') || color.includes('slate')) return 'bg-gray-100 text-gray-800 border-gray-200';
    if (color.includes('yellow')) return 'bg-yellow-100 text-yellow-800 border-yellow-200';
    if (color.includes('green')) return 'bg-green-100 text-green-800 border-green-200';
    if (color.includes('red')) return 'bg-red-100 text-red-800 border-red-200';
    if (color.includes('purple')) return 'bg-purple-100 text-purple-800 border-purple-200';

    return 'bg-blue-100 text-blue-800 border-blue-200';
  };

  const getTierLabel = (tierName: string) => {
    const name = (tierName || '').trim();
    return name ? `${name} Member` : 'Non-member';
  };

  // Helper to count unique outlets visited
  const getUniqueOutlets = (history: OrderHistory[]) => {
    if (!history) return 0;
    return new Set(history.map((h) => h.outletId)).size;
  };

  const handleDelete = async (id: string) => {
    if (confirm('Hapus pelanggan ini?')) {
      await remove(id);
    }
  };

  return (
    <div className="space-y-6">
      <CustomerFormModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSave}
        initialData={editingCustomer}
      />
      <OrderHistoryModal
        isOpen={!!viewHistoryCustomer}
        onClose={() => setViewHistoryCustomer(undefined)}
        customer={viewHistoryCustomer}
      />

      <header className="flex flex-col md:flex-row md:justify-between md:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Pelanggan (CRM)</h2>
          <p className="text-gray-500 text-base">
            Kelola data pelanggan dan riwayat pesanan untuk <strong>{activeBusiness?.name}</strong>.
          </p>
        </div>
        <Button
          onClick={() => {
            setEditingCustomer(undefined);
            setIsModalOpen(true);
          }}
        >
          + Tambah Pelanggan
        </Button>
      </header>

      {/* Main Toolbar */}
      <div className="bg-white p-3 rounded-xl border border-gray-200 shadow-sm flex flex-col gap-3">
        <div className="flex gap-3">
          <div className="relative flex-1">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <svg className="h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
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
              className="block w-full pl-10 pr-3 py-2.5 rounded-lg bg-gray-50 border-transparent focus:bg-white focus:border-indigo-500 focus:ring-0 text-sm transition-colors"
              placeholder="Cari nama, nomor HP, atau email..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`px-4 py-2 rounded-lg border text-sm font-medium flex items-center gap-2 transition-colors ${
              showFilters
                ? 'bg-indigo-50 border-indigo-200 text-indigo-700'
                : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50'
            }`}
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z"
              />
            </svg>
            Filter
          </button>
        </div>

        {/* Advanced Filters Panel */}
        {showFilters && (
          <div className="pt-3 border-t border-gray-100 grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4 animate-fade-in">
            {/* Hierarchy */}
            <div>
              <label className="text-xs font-bold text-gray-500 uppercase mb-1 block">Perusahaan</label>
              <select
                value={filterCompany}
                onChange={(e) => setFilterCompany(e.target.value)}
                className="w-full text-sm border-gray-300 rounded-lg"
              >
                <option value="">Semua Perusahaan</option>
                {businessCompanies.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-bold text-gray-500 uppercase mb-1 block">Brand</label>
              <select
                value={filterBrand}
                onChange={(e) => setFilterBrand(e.target.value)}
                className="w-full text-sm border-gray-300 rounded-lg"
              >
                <option value="">Semua Brand</option>
                {availableBrands.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-bold text-gray-500 uppercase mb-1 block">Pernah Berkunjung Ke</label>
              <select
                value={filterOutlet}
                onChange={(e) => setFilterOutlet(e.target.value)}
                className="w-full text-sm border-gray-300 rounded-lg"
              >
                <option value="">Semua Outlet</option>
                {availableOutlets.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Metrics */}
            <div>
              <label className="text-xs font-bold text-gray-500 uppercase mb-1 block">Member Tier</label>
              <select
                value={filterTier}
                onChange={(e) => setFilterTier(e.target.value)}
                className="w-full text-sm border-gray-300 rounded-lg"
              >
                <option value="">Semua Level</option>
                <option value={NON_MEMBER_FILTER}>(Non-member)</option>
                {scopedTiers.map((t) => (
                  <option key={t.id} value={t.name}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-bold text-gray-500 uppercase mb-1 block">Min. Total Belanja (Rp)</label>
              <input
                type="number"
                value={filterMinSpend}
                onChange={(e) => setFilterMinSpend(e.target.value)}
                className="w-full text-sm border-gray-300 rounded-lg"
                placeholder="0"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-gray-500 uppercase mb-1 block">Min. Jumlah Order</label>
              <input
                type="number"
                value={filterMinOrders}
                onChange={(e) => setFilterMinOrders(e.target.value)}
                className="w-full text-sm border-gray-300 rounded-lg"
                placeholder="0"
              />
            </div>

            <div className="flex items-end">
              <button onClick={resetFilters} className="text-sm text-red-600 font-medium hover:underline pb-2">
                Reset Filter
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  <button
                    type="button"
                    onClick={() => handleSort('pelanggan')}
                    className="inline-flex items-center gap-1 hover:text-indigo-600"
                  >
                    <span>Pelanggan</span>
                    <span className="text-[10px] normal-case">{getSortLabel('pelanggan')}</span>
                  </button>
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  <button
                    type="button"
                    onClick={() => handleSort('kontak')}
                    className="inline-flex items-center gap-1 hover:text-indigo-600"
                  >
                    <span>Kontak</span>
                    <span className="text-[10px] normal-case">{getSortLabel('kontak')}</span>
                  </button>
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  <button
                    type="button"
                    onClick={() => handleSort('statistik')}
                    className="inline-flex items-center gap-1 hover:text-indigo-600"
                  >
                    <span>Statistik</span>
                    <span className="text-[10px] normal-case">{getSortLabel('statistik')}</span>
                  </button>
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  <button
                    type="button"
                    onClick={() => handleSort('jangkauan')}
                    className="inline-flex items-center gap-1 hover:text-indigo-600"
                  >
                    <span>Jangkauan</span>
                    <span className="text-[10px] normal-case">{getSortLabel('jangkauan')}</span>
                  </button>
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  <button
                    type="button"
                    onClick={() => handleSort('terakhir')}
                    className="inline-flex items-center gap-1 hover:text-indigo-600"
                  >
                    <span>Terakhir Berkunjung</span>
                    <span className="text-[10px] normal-case">{getSortLabel('terakhir')}</span>
                  </button>
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Aksi
                </th>
              </tr>
            </thead>

            <tbody className="bg-white divide-y divide-gray-200">
              {totalItems === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-gray-500">
                    Tidak ada pelanggan ditemukan sesuai filter.
                  </td>
                </tr>
              ) : (
                pagedCustomers.map((customer) => {
                  const tierLabel = getTierLabel(customer.memberTier);
                  return (
                    <tr key={customer.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <div className="h-10 w-10 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-700 font-bold text-sm mr-3 border border-indigo-200">
                            {customer.name.substring(0, 2).toUpperCase()}
                          </div>
                          <div>
                            <div className="text-sm font-bold text-gray-900">{customer.name}</div>
                            <span
                              className={`inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium border mt-0.5 ${getTierStyle(
                                customer.memberTier
                              )}`}
                            >
                              {tierLabel}
                            </span>
                          </div>
                        </div>
                      </td>

                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">{customer.phone}</div>
                        <div className="text-xs text-gray-500">{customer.email || '-'}</div>
                      </td>

                      <td className="px-6 py-4 whitespace-nowrap">
                        <button onClick={() => setViewHistoryCustomer(customer)} className="text-left group">
                          <div className="text-sm text-gray-900 font-medium group-hover:text-blue-600 group-hover:underline">
                            {customer.totalOrders} Pesanan
                          </div>
                          <div className="text-xs text-gray-500 group-hover:text-blue-500">
                            Total: Rp {customer.totalSpend.toLocaleString()}
                          </div>
                        </button>
                      </td>

                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="inline-flex items-center px-2 py-1 rounded bg-gray-100 text-xs font-medium text-gray-600">
                          {getUniqueOutlets(customer.history)} Outlet
                        </span>
                      </td>

                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        <div>
                          {new Date(customer.lastVisit).toLocaleDateString('id-ID', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric'
                          })}
                        </div>
                        <div className="text-xs text-gray-400">Pertama: {new Date(customer.firstVisit).getFullYear()}</div>
                      </td>

                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <button
                          onClick={() => {
                            setEditingCustomer(customer);
                            setIsModalOpen(true);
                          }}
                          className="text-indigo-600 hover:text-indigo-900 mr-3"
                        >
                          Edit
                        </button>
                        <button onClick={() => handleDelete(customer.id)} className="text-red-600 hover:text-red-900">
                          Hapus
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-t border-gray-200 px-4 py-3 bg-gray-50">
          <div className="text-sm text-gray-600">
            Total {totalItems} pelanggan • Halaman {safePage} dari {totalPages}
          </div>

          <div className="flex items-center gap-2">
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setCurrentPage(1);
              }}
              className="text-sm border border-gray-300 rounded-lg px-2 py-1.5 bg-white"
            >
              {PAGE_SIZE_OPTIONS.map((size) => (
                <option key={size} value={size}>
                  {size} / halaman
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={safePage <= 1}
              className="px-3 py-1.5 text-sm border border-gray-300 rounded-lg bg-white text-gray-700 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-100"
            >
              Prev
            </button>
            <button
              type="button"
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={safePage >= totalPages}
              className="px-3 py-1.5 text-sm border border-gray-300 rounded-lg bg-white text-gray-700 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-100"
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
