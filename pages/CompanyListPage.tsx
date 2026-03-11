import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/Button';
import { Company, Outlet } from '../types';
import { useResource } from '../hooks/useResource';

// --- Helpers ---
const getOutletCompanyId = (o: any) => (o?.companyId ?? o?.companId ?? '') as string;

// --- MODALS ---
const CompanyBrandsModal = ({
  isOpen,
  onClose,
  companyName,
  companyId,
  outlets
}: {
  isOpen: boolean;
  onClose: () => void;
  companyName: string;
  companyId: string;
  outlets: Outlet[];
}) => {
  if (!isOpen) return null;

  const companyOutlets = outlets.filter(o => getOutletCompanyId(o) === companyId);
  const brandIds = Array.from(new Set(companyOutlets.map(o => o.brandId).filter(Boolean)));

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-fade-in">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-lg overflow-hidden flex flex-col max-h-[80vh]">
        <div className="p-4 border-b border-gray-100 flex justify-between items-center">
          <h3 className="font-bold">Daftar Brand: {companyName}</h3>
          <button onClick={onClose} className="px-2 py-1 rounded hover:bg-gray-100">
            X
          </button>
        </div>

        <div className="p-4 overflow-y-auto">
          {brandIds.length === 0 ? (
            <p className="text-gray-500">Kosong</p>
          ) : (
            <div className="space-y-2">
              {brandIds.map((id) => (
                <div key={id} className="py-2 border-b last:border-b-0">
                  <div className="text-sm font-semibold text-gray-900">{id}</div>
                  <div className="text-xs text-gray-500">Brand ID</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const CompanyOutletsModal = ({
  isOpen,
  onClose,
  companyName,
  companyId,
  outlets
}: {
  isOpen: boolean;
  onClose: () => void;
  companyName: string;
  companyId: string;
  outlets: Outlet[];
}) => {
  if (!isOpen) return null;

  const companyOutlets = outlets
    .filter(o => getOutletCompanyId(o) === companyId)
    .sort((a, b) => (a.name || '').localeCompare(b.name || ''));

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-fade-in">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[80vh]">
        <div className="p-4 border-b border-gray-100 flex justify-between items-center">
          <h3 className="font-bold">Daftar Outlet: {companyName}</h3>
          <button onClick={onClose} className="px-2 py-1 rounded hover:bg-gray-100">
            X
          </button>
        </div>

        <div className="p-4 overflow-y-auto">
          {companyOutlets.length === 0 ? (
            <p className="text-gray-500">Kosong</p>
          ) : (
            <div className="space-y-3">
              {companyOutlets.map((o) => (
                <div key={o.id} className="p-3 rounded-lg border border-gray-200 hover:bg-gray-50">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-gray-900 truncate">{o.name}</div>
                      <div className="text-xs text-gray-600 mt-1">{o.address}</div>

                      <div className="flex flex-wrap items-center gap-2 mt-2">
                        {o.code ? (
                          <span className="text-xs font-mono bg-gray-100 text-gray-600 px-1.5 py-0.5 rounded border border-gray-200">
                            {o.code}
                          </span>
                        ) : null}
                        <span className="text-xs font-mono bg-gray-100 text-gray-600 px-1.5 py-0.5 rounded border border-gray-200">
                          Brand: {o.brandId}
                        </span>
                        {o.phone ? (
                          <span className="text-xs bg-gray-100 text-gray-600 px-1.5 py-0.5 rounded border border-gray-200">
                            {o.phone}
                          </span>
                        ) : null}
                      </div>
                    </div>

                    <span
                      className={`shrink-0 inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${
                        o.isActive
                          ? 'bg-green-50 text-green-700 border-green-200'
                          : 'bg-gray-50 text-gray-600 border-gray-200'
                      }`}
                    >
                      {o.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export const CompanyListPage = () => {
  const navigate = useNavigate();

  const { data: companies, loading, remove } = useResource<Company>('companies');
  const { data: outlets } = useResource<Outlet>('outlets');

  const [searchQuery, setSearchQuery] = useState('');
  const [brandModal, setBrandModal] = useState<{ companyName: string; companyId: string } | null>(null);
  const [outletModal, setOutletModal] = useState<{ companyName: string; companyId: string } | null>(null);

  const filteredCompanies = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return companies;

    return companies.filter((c: any) => {
      const name = (c?.name ?? '').toLowerCase();
      const code = (c?.code ?? '').toLowerCase();
      return name.includes(q) || code.includes(q);
    });
  }, [companies, searchQuery]);

  const handleDelete = async (id: string) => {
    if (window.confirm('Apakah Anda yakin ingin menghapus perusahaan ini?')) {
      await remove(id);
    }
  };

  // Stats derived ONLY from outlets
  const getStats = (companyId: string) => {
    const compOutlets = outlets.filter(o => getOutletCompanyId(o) === companyId);
    const uniqueBrands = new Set(compOutlets.map(o => o.brandId).filter(Boolean));
    return { brands: uniqueBrands.size, outlets: compOutlets.length };
  };

  return (
    <div className="space-y-6">
      {brandModal && (
        <CompanyBrandsModal
          isOpen={true}
          onClose={() => setBrandModal(null)}
          companyName={brandModal.companyName}
          companyId={brandModal.companyId}
          outlets={outlets}
        />
      )}

      {outletModal && (
        <CompanyOutletsModal
          isOpen={true}
          onClose={() => setOutletModal(null)}
          companyName={outletModal.companyName}
          companyId={outletModal.companyId}
          outlets={outlets}
        />
      )}

      <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Daftar Perusahaan</h2>
          <p className="text-gray-500">Kelola entitas badan usaha.</p>
        </div>
        <Button onClick={() => navigate('/app/company/new')}>+ Tambah Perusahaan</Button>
      </div>

      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row gap-3 relative z-10">
        <div className="relative flex-1">
          <input
            type="text"
            className="block w-full px-3 py-2.5 border border-gray-300 rounded-lg"
            placeholder="Cari nama perusahaan atau kode..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-gray-500">Memuat data...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-12">
                    Logo
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Perusahaan
                  </th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Brand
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
                {filteredCompanies.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-12 text-center text-gray-500">
                      Tidak ada perusahaan yang ditemukan.
                    </td>
                  </tr>
                ) : (
                  filteredCompanies.map((company: any) => {
                    const stats = getStats(company.id);

                    return (
                      <tr key={company.id} className="hover:bg-gray-50 transition-colors">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <img
                            src={company.logo}
                            alt={company.name}
                            className="h-10 w-10 rounded-lg object-cover bg-gray-100 border border-gray-200"
                          />
                        </td>

                        <td className="px-6 py-4">
                          <div
                            onClick={() => navigate(`/app/company/${company.id}`)}
                            className="text-sm font-bold text-gray-900 cursor-pointer hover:text-indigo-600 transition-colors"
                          >
                            {company.name}
                          </div>

                          {company.code ? (
                            <div className="flex items-center gap-2 mt-1">
                              <span className="text-xs font-mono bg-gray-100 text-gray-600 px-1.5 py-0.5 rounded border border-gray-200">
                                {company.code}
                              </span>
                            </div>
                          ) : null}
                        </td>

                        <td className="px-6 py-4 whitespace-nowrap text-center">
                          <button
                            onClick={() => setBrandModal({ companyName: company.name, companyId: company.id })}
                            className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-orange-100 text-orange-800 hover:bg-orange-200 transition-colors cursor-pointer border border-transparent hover:border-orange-300"
                          >
                            {stats.brands} Brand
                          </button>
                        </td>

                        <td className="px-6 py-4 whitespace-nowrap text-center">
                          <button
                            onClick={() => setOutletModal({ companyName: company.name, companyId: company.id })}
                            className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-orange-100 text-orange-800 hover:bg-orange-200 transition-colors cursor-pointer border border-transparent hover:border-orange-300"
                          >
                            {stats.outlets} Outlet
                          </button>
                        </td>

                        <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                          <button
                            onClick={() => navigate(`/app/company/${company.id}`)}
                            className="text-indigo-600 hover:text-indigo-900 mr-3"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => handleDelete(company.id)}
                            className="text-red-600 hover:text-red-900"
                          >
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
        )}
      </div>
    </div>
  );
};
