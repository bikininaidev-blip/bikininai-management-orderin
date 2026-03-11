// src/pages/TableListPage.tsx
import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/Button';
import { useAuth } from '../context/AuthContext';
import { useResource } from '../hooks/useResource';
import type { Outlet, Brand, OutletSection, OutletTable } from '../types';

// --- Types (UI) ---
type SectionStat = { name: string; capacity: number };

type OutletStats = {
  outletName: string;
  tableCount: number;
  capacity: number;
  sections: SectionStat[];
};

// --- Modal Component ---
const CapacityDetailModal = ({
  isOpen,
  onClose,
  data
}: {
  isOpen: boolean;
  onClose: () => void;
  data: OutletStats | null;
}) => {
  if (!isOpen || !data) return null;

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-fade-in">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-sm overflow-hidden">
        <div className="flex justify-between items-center p-4 border-b border-gray-100 bg-gray-50">
          <div>
            <h3 className="text-lg font-bold text-gray-900">Detail Kapasitas</h3>
            <p className="text-xs text-gray-500">{data.outletName}</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="p-4 space-y-3">
          {data.sections.length > 0 ? (
            data.sections.map((section, idx) => (
              <div key={idx} className="flex justify-between items-center p-3 bg-gray-50 rounded-lg border border-gray-100">
                <span className="font-medium text-gray-700">{section.name}</span>
                <span className="font-bold text-indigo-600">{section.capacity} Kursi</span>
              </div>
            ))
          ) : (
            <div className="text-center text-gray-500 text-sm py-4">Belum ada layout diatur.</div>
          )}

          <div className="flex justify-between items-center pt-3 border-t border-gray-100 mt-2">
            <span className="text-sm font-bold text-gray-900 uppercase">Total Kapasitas</span>
            <span className="text-lg font-bold text-gray-900">{data.capacity} Kursi</span>
          </div>
        </div>

        <div className="p-4 border-t border-gray-100 bg-gray-50 text-right">
          <Button onClick={onClose} className="w-full">
            Tutup
          </Button>
        </div>
      </div>
    </div>
  );
};

export const TableListPage = () => {
  const navigate = useNavigate();
  const { activeBusiness } = useAuth();

  const { data: outletsRaw = [] } = useResource<Outlet>('outlets');
  const { data: brandsRaw = [] } = useResource<Brand>('brands');
  const { data: tablesRaw = [] } = useResource<OutletTable>('tables');
  const { data: sectionsRaw = [] } = useResource<OutletSection>('sections');

  const [selectedStats, setSelectedStats] = useState<OutletStats | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // ✅ If there is no active business, NEVER show any data (prevents "show all db" leakage)
  const businessId = activeBusiness?.id ? String(activeBusiness.id) : '';

  useEffect(() => {
    setCurrentPage(1);
    setSearchQuery('');
    setSelectedStats(null);
  }, [businessId]);

  const normalizeId = (x: any) => (x == null ? '' : String(x));

  const normalizeOutletId = (obj: any) => normalizeId(obj?.outletId ?? obj?.outlet_id ?? obj?.outletID);
  const normalizeSectionId = (obj: any) => normalizeId(obj?.sectionId ?? obj?.section_id ?? obj?.sectionID);
  const normalizeSeats = (obj: any) => {
    const v = obj?.seats ?? obj?.seat ?? obj?.capacity ?? 0;
    const n = Number(v);
    return Number.isFinite(n) ? n : 0;
  };

  const outlets = useMemo(() => {
    if (!businessId) return [];
    return (outletsRaw || []).filter((o: any) => normalizeId(o?.businessId) === businessId) as Outlet[];
  }, [outletsRaw, businessId]);

  const outletIdSet = useMemo(() => new Set(outlets.map((o) => normalizeId(o.id))), [outlets]);

  const brands = useMemo(() => {
    if (!businessId) return [];
    // brands might have businessId optional; when present, enforce it
    return (brandsRaw || []).filter((b: any) => {
      const bid = normalizeId(b?.businessId);
      return !bid || bid === businessId;
    }) as Brand[];
  }, [brandsRaw, businessId]);

  const tables = useMemo(() => {
    if (!businessId) return [];
    return (tablesRaw || [])
      .map((t: any) => ({
        ...t,
        outletId: normalizeOutletId(t),
        sectionId: normalizeSectionId(t),
        seats: normalizeSeats(t)
      }))
      .filter((t: any) => outletIdSet.has(normalizeId(t.outletId))) as OutletTable[];
  }, [tablesRaw, businessId, outletIdSet]);

  const sections = useMemo(() => {
    if (!businessId) return [];
    return (sectionsRaw || [])
      .map((s: any) => ({
        ...s,
        outletId: normalizeOutletId(s)
      }))
      .filter((s: any) => outletIdSet.has(normalizeId(s.outletId))) as OutletSection[];
  }, [sectionsRaw, businessId, outletIdSet]);

  const getBrandName = (brandId: string) => brands.find((b) => b.id === brandId)?.name || '-';

  const filteredOutlets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return outlets;

    return outlets.filter((outlet) => {
      const brandName = (brands.find((b) => b.id === outlet.brandId)?.name || '').toLowerCase();
      const name = (outlet.name || '').toLowerCase();
      const addr = (outlet.address || '').toLowerCase();
      return name.includes(q) || addr.includes(q) || brandName.includes(q);
    });
  }, [outlets, brands, searchQuery]);

  const getOutletStats = (outlet: Outlet): OutletStats => {
    const outletId = normalizeId(outlet.id);

    const outletTables = tables.filter((t) => normalizeId(t.outletId) === outletId);
    const outletSections = sections.filter((s) => normalizeId(s.outletId) === outletId);

    const totalCapacity = outletTables.reduce((sum, t) => sum + (Number(t.seats) || 0), 0);

    const sectionsStats: SectionStat[] = outletSections
      .map((sec) => {
        const sectionTables = outletTables.filter((t) => normalizeId(t.sectionId) === normalizeId(sec.id));
        const capacity = sectionTables.reduce((sum, t) => sum + (Number(t.seats) || 0), 0);
        return { name: sec.name || '-', capacity };
      })
      .filter((s) => s.capacity > 0);

    const unsectionedCapacity = outletTables
      .filter((t) => !normalizeId(t.sectionId))
      .reduce((sum, t) => sum + (Number(t.seats) || 0), 0);

    const mergedSections =
      unsectionedCapacity > 0 ? [...sectionsStats, { name: 'Tanpa Section', capacity: unsectionedCapacity }] : sectionsStats;

    return {
      outletName: outlet.name,
      tableCount: outletTables.length,
      capacity: totalCapacity,
      sections: mergedSections
    };
  };

  const handleShowDetails = (outlet: Outlet) => {
    setSelectedStats(getOutletStats(outlet));
  };

  const totalItems = filteredOutlets.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / itemsPerPage));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedOutlets = filteredOutlets.slice((safePage - 1) * itemsPerPage, safePage * itemsPerPage);

  const hasBusiness = !!businessId;

  return (
    <div className="space-y-6">
      <CapacityDetailModal isOpen={!!selectedStats} onClose={() => setSelectedStats(null)} data={selectedStats} />

      <header className="flex flex-col md:flex-row md:justify-between md:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Pengaturan Meja</h2>
          <p className="text-gray-500 text-base">
            Kelola tata letak meja (floor plan) untuk setiap outlet di <strong>{activeBusiness?.name || '-'}</strong>.
          </p>
        </div>
      </header>

      <div className="flex flex-col sm:flex-row gap-3 relative z-10">
        <div className="relative flex-1">
          <input
            type="text"
            className="block w-full px-3 py-2.5 border border-gray-300 rounded-lg bg-white disabled:bg-gray-50"
            placeholder={hasBusiness ? 'Cari nama outlet, brand, atau alamat...' : 'Pilih bisnis terlebih dahulu...'}
            value={searchQuery}
            disabled={!hasBusiness}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
          />
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Nama Outlet</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Brand</th>
                <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Total Meja</th>
                <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Total Kapasitas</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Aksi</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {!hasBusiness ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-gray-500">
                    Pilih bisnis terlebih dahulu untuk melihat data outlet.
                  </td>
                </tr>
              ) : filteredOutlets.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-gray-500">
                    Tidak ada outlet yang ditemukan.
                  </td>
                </tr>
              ) : (
                paginatedOutlets.map((outlet) => {
                  const stats = getOutletStats(outlet);
                  return (
                    <tr key={outlet.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4">
                        <div className="text-sm font-bold text-gray-900">{outlet.name}</div>
                        <div className="text-xs text-gray-500">{outlet.address}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">{getBrandName(outlet.brandId)}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-center text-sm font-medium text-gray-900">
                        {stats.tableCount > 0 ? stats.tableCount : <span className="text-gray-400 italic">0</span>}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-center">
                        <button
                          onClick={() => handleShowDetails(outlet)}
                          className={`text-sm font-bold hover:underline decoration-dashed underline-offset-4 ${
                            stats.capacity > 0 ? 'text-indigo-600 hover:text-indigo-800' : 'text-gray-400 cursor-default no-underline'
                          }`}
                          title={stats.capacity > 0 ? 'Klik untuk lihat detail per section' : 'Belum ada layout'}
                          disabled={stats.capacity === 0}
                        >
                          {stats.capacity} Kursi
                        </button>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right">
                        <button
                          onClick={() => navigate(`/app/tables/${outlet.id}`)}
                          className="inline-flex items-center px-3 py-1.5 border border-indigo-600 text-xs font-medium rounded-lg text-indigo-600 bg-white hover:bg-indigo-50 transition-colors"
                        >
                          Kelola Layout
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {hasBusiness && totalItems > 0 && (
          <div className="px-6 py-4 bg-white border-t border-gray-200 flex items-center justify-between">
            <span className="text-sm text-gray-700">
              Showing <span className="font-medium">{(safePage - 1) * itemsPerPage + 1}</span> to{' '}
              <span className="font-medium">{Math.min(safePage * itemsPerPage, totalItems)}</span> of{' '}
              <span className="font-medium">{totalItems}</span> entries
            </span>
            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
                disabled={safePage === 1}
                className="!px-3 !py-1.5 text-xs"
              >
                Previous
              </Button>
              <Button
                variant="secondary"
                onClick={() => setCurrentPage((prev) => Math.min(totalPages, prev + 1))}
                disabled={safePage === totalPages}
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
