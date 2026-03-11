import React, { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/Button';
import { Brand } from '../types';
import { useAuth } from '../context/AuthContext';
import { useResource } from '../hooks/useResource';

// Internal Component: Modal List Outlet
const BrandOutletsModal = ({
  isOpen,
  onClose,
  brandName,
  brandId
}: {
  isOpen: boolean;
  onClose: () => void;
  brandName: string;
  brandId: string;
}) => {
  const { data: outlets, loading } = useResource<any>(
    'outlets',
    { brandId },
    { autoFetch: isOpen } // only fetch when modal open
  );

  // // ✅ DEBUG: verify useResource in modal
  // useEffect(() => {
  //   console.log('[BrandOutletsModal] isOpen:', isOpen);
  //   console.log('[BrandOutletsModal] brandId:', brandId);
  //   console.log('[BrandOutletsModal] loading:', loading);
  //   console.log('[BrandOutletsModal] outlets:', outlets);
  //   console.log('[BrandOutletsModal] outlets.length:', Array.isArray(outlets) ? outlets.length : 'not-array');
  // }, [isOpen, brandId, loading, outlets]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-fade-in">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-lg overflow-hidden flex flex-col max-h-[80vh]">
        <div className="flex justify-between items-center p-4 border-b border-gray-100 bg-gray-50">
          <div>
            <h3 className="text-lg font-bold text-gray-900">Daftar Outlet</h3>
            <p className="text-xs text-gray-500">
              Brand: <span className="font-semibold text-indigo-600">{brandName}</span>
            </p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-0">
          {loading ? (
            <div className="p-8 text-center text-gray-500">Memuat outlet...</div>
          ) : !Array.isArray(outlets) || outlets.length === 0 ? (
            <div className="p-8 text-center text-gray-500">Tidak ada outlet terdaftar.</div>
          ) : (
            <table className="min-w-full divide-y divide-gray-100">
              <thead className="bg-gray-50 sticky top-0">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Nama Outlet</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {outlets.map((outlet: any) => (
                  <tr key={outlet.id} className="hover:bg-gray-50">
                    <td className="px-6 py-3">
                      <div className="text-sm font-medium text-gray-900">{outlet.name}</div>
                      <div className="text-xs text-gray-500 truncate max-w-xs">{outlet.address}</div>
                    </td>
                    <td className="px-6 py-3 text-right">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                          outlet.isActive ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                        }`}
                      >
                        {outlet.isActive ? 'Aktif' : 'Non-Aktif'}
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

export const BrandListPage = () => {
  const navigate = useNavigate();
  const { activeBusiness } = useAuth();

  const {
    data: brands,
    loading: brandsLoading,
    error: brandsError,
    remove: removeBrand
  } = useResource<Brand>('brands');

  // Preload outlet counts (single list call)
  const { data: allOutlets, loading: outletsLoading, error: outletsError } = useResource<any>('outlets');

  // Modal State
  const [outletModal, setOutletModal] = useState<{ isOpen: boolean; brandName: string; brandId: string } | null>(null);

  const [searchQuery, setSearchQuery] = useState('');

  // // ✅ DEBUG: verify useResource for brands
  // useEffect(() => {
  //   console.log('[BrandListPage] brandsLoading:', brandsLoading);
  //   console.log('[BrandListPage] brandsError:', brandsError);
  //   console.log('[BrandListPage] brands:', brands);
  //   console.log('[BrandListPage] brands.length:', Array.isArray(brands) ? brands.length : 'not-array');
  // }, [brandsLoading, brandsError, brands]);

  // // ✅ DEBUG: verify useResource for outlets preload
  // useEffect(() => {
  //   console.log('[BrandListPage] outletsLoading:', outletsLoading);
  //   console.log('[BrandListPage] outletsError:', outletsError);
  //   console.log('[BrandListPage] allOutlets:', allOutlets);
  //   console.log('[BrandListPage] allOutlets.length:', Array.isArray(allOutlets) ? allOutlets.length : 'not-array');
  // }, [outletsLoading, outletsError, allOutlets]);

  const filteredBrands = useMemo(() => {
    const q = searchQuery.toLowerCase();
    const list = (Array.isArray(brands) ? brands : []).filter(
      (b) => b.name.toLowerCase().includes(q) || b.code.toLowerCase().includes(q)
    );

    return list;
  }, [brands, searchQuery]);

  // // ✅ DEBUG: filtered list
  // useEffect(() => {
  //   console.log('[BrandListPage] searchQuery:', searchQuery);
  //   console.log('[BrandListPage] filteredBrands:', filteredBrands);
  //   console.log('[BrandListPage] filteredBrands.length:', filteredBrands.length);
  // }, [searchQuery, filteredBrands]);

  const outletCounts = useMemo(() => {
    const map: Record<string, number> = {};
    const list = Array.isArray(allOutlets) ? allOutlets : [];

    for (const o of list) {
      if (!o.brandId) continue;
      map[o.brandId] = (map[o.brandId] || 0) + 1;
    }

    // // ✅ DEBUG: count map
    // console.log('[BrandListPage] outletCounts map:', map);

    return map;
  }, [allOutlets]);

  const handleDelete = async (id: string) => {
    if (
      window.confirm('Apakah Anda yakin ingin menghapus brand ini? Data outlet terkait mungkin akan terpengaruh.')
    ) {
      // console.log('[BrandListPage] removeBrand id:', id);
      await removeBrand(id);
      // console.log('[BrandListPage] removeBrand done id:', id);
    }
  };

  const getOutletCount = (brandId: string) => {
    const count = outletCounts[brandId] || 0;
    // console.log('[BrandListPage] getOutletCount brandId:', brandId, '=>', count);
    return count;
  };

  return (
    <div className="space-y-6">
      {/* Outlet List Modal */}
      {outletModal && (
        <BrandOutletsModal
          isOpen={outletModal.isOpen}
          onClose={() => setOutletModal(null)}
          brandName={outletModal.brandName}
          brandId={outletModal.brandId}
        />
      )}

      {/* Header */}
      <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Daftar Brand</h2>
          <p className="text-gray-500">
            Kelola merek dagang untuk <strong>{activeBusiness?.name}</strong>.
          </p>
        </div>
        <Button onClick={() => navigate('/app/brand/new')}>+ Tambah Brand</Button>
      </div>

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
            placeholder="Cari nama brand atau kode..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      {/* States */}
      {brandsError && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg p-3 text-sm">{brandsError}</div>
      )}

      {outletsError && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg p-3 text-sm">
          Error load outlets: {outletsError}
        </div>
      )}

      {/* Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-16">
                  Logo
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Brand Info
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Business
                </th>
                <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Outlet
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Action
                </th>
              </tr>
            </thead>

            <tbody className="bg-white divide-y divide-gray-200">
              {brandsLoading ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-gray-500">
                    Memuat data brand...
                  </td>
                </tr>
              ) : filteredBrands.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-gray-500">
                    Tidak ada brand yang ditemukan.
                  </td>
                </tr>
              ) : (
                filteredBrands.map((brand) => {
                  const outletCount = getOutletCount(brand.id);

                  return (
                    <tr key={brand.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <img
                          src={brand.logo}
                          alt={brand.name}
                          className="h-10 w-10 rounded-lg object-cover bg-gray-100 border border-gray-200"
                        />
                      </td>
                      <td className="px-6 py-4">
                        <div
                          onClick={() => navigate(`/app/brand/${brand.id}`)}
                          className="text-sm font-bold text-gray-900 cursor-pointer hover:text-indigo-600 transition-colors"
                        >
                          {brand.name}
                        </div>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-xs font-mono bg-gray-100 text-gray-600 px-1.5 py-0.5 rounded border border-gray-200">
                            {brand.code}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600">{activeBusiness?.name || '-'}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-center">
                        <button
                          onClick={() => {
                            console.log('[BrandListPage] open modal brand:', brand.id, brand.name);
                            setOutletModal({ isOpen: true, brandName: brand.name, brandId: brand.id });
                          }}
                          className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-orange-100 text-orange-800 hover:bg-orange-200 transition-colors cursor-pointer border border-transparent hover:border-orange-300"
                        >
                          {outletCount} Outlet
                        </button>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <div className="flex items-center justify-end gap-3">
                          <button
                            onClick={() => navigate(`/app/brand/${brand.id}`)}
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
                            onClick={() => handleDelete(brand.id)}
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
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

