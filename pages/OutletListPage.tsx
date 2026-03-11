// src/pages/OutletListPage.tsx
import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/Button';
import type { Outlet, Brand, Company, Channel, ChannelTemplate } from '../types';
import { useAuth } from '../context/AuthContext';
import { useResource } from '../hooks/useResource';

const FeatureDevelopmentModal = ({ isOpen }: any) => {
  if (!isOpen) return null;
  return <div />;
};

export const OutletListPage = () => {
  const navigate = useNavigate();
  const { activeBusiness } = useAuth();

  const { data: outlets, loading, update, remove, create } = useResource<Outlet>('outlets');
  const { data: brands } = useResource<Brand>('brands');
  const { data: companies } = useResource<Company>('companies');

  // ✅ templates + channels (auto inject on new outlet)
  const { data: channelTemplates } = useResource<ChannelTemplate>(
    'channels_template',
    {},
    { autoFetch: true, businessScoped: false }
  );

  const { create: createChannel } = useResource<Channel>('channels');

  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'card' | 'table'>('card');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDevModalOpen, setIsDevModalOpen] = useState(false);

  // ✅ NEW: tiny toast state for copy feedback
  const [copiedOutletId, setCopiedOutletId] = useState<string | null>(null);

  // Quick Add Form
  const [formData, setFormData] = useState({ name: '', address: '', phone: '' });

  // Helpers
  const getBrand = (brandId: string) => brands.find((b) => b.id === brandId);
  const getCompany = (companyId: string) => companies.find((c) => c.id === companyId);

  // ✅ NEW: copy helper (copies ONLY outlet.id)
  const copyOutletId = async (outletId: string) => {
    try {
      await navigator.clipboard.writeText(String(outletId ?? ''));
      setCopiedOutletId(outletId);
      window.setTimeout(() => setCopiedOutletId((v) => (v === outletId ? null : v)), 900);
    } catch (e) {
      // fallback for older/blocked clipboard API
      try {
        const el = document.createElement('textarea');
        el.value = String(outletId ?? '');
        el.setAttribute('readonly', 'true');
        el.style.position = 'fixed';
        el.style.left = '-9999px';
        document.body.appendChild(el);
        el.select();
        document.execCommand('copy');
        document.body.removeChild(el);
        setCopiedOutletId(outletId);
        window.setTimeout(() => setCopiedOutletId((v) => (v === outletId ? null : v)), 900);
      } catch (err) {
        console.error('[outlets] copy failed', err, e);
        alert('Gagal menyalin Outlet ID. Silakan copy manual.');
      }
    }
  };

  // Scope by active business
  const scopedBrands = useMemo(() => {
    const bizId = activeBusiness?.id;
    if (!bizId) return [];
    return brands.filter((b) => (b.businessId ?? '') === bizId);
  }, [brands, activeBusiness?.id]);

  const scopedCompanies = useMemo(() => {
    const bizId = activeBusiness?.id;
    if (!bizId) return [];
    return companies.filter((c) => c.businessId === bizId);
  }, [companies, activeBusiness?.id]);

  const scopedOutlets = useMemo(() => {
    const bizId = activeBusiness?.id;
    if (!bizId) return [];

    const brandSet = new Set(scopedBrands.map((b) => b.id));
    const companySet = new Set(scopedCompanies.map((c) => c.id));

    // ✅ FIX: only use companyId (companId was a typo and breaks Supabase schema)
    return outlets.filter((o) => brandSet.has(o.brandId) && companySet.has(o.companyId));
  }, [outlets, scopedBrands, scopedCompanies, activeBusiness?.id]);

  // Filter Logic
  const filteredOutlets = useMemo(() => {
    if (!searchQuery) return scopedOutlets;

    const q = searchQuery.toLowerCase();
    return scopedOutlets.filter((outlet) => {
      const brand = getBrand(outlet.brandId);
      const company = outlet.companyId ? getCompany(outlet.companyId) : undefined;

      return (
        outlet.name.toLowerCase().includes(q) ||
        outlet.address.toLowerCase().includes(q) ||
        (brand?.name ?? '').toLowerCase().includes(q) ||
        (company?.name ?? '').toLowerCase().includes(q) ||
        (outlet.id ?? '').toLowerCase().includes(q) // ✅ allow search by outletId
      );
    });
  }, [scopedOutlets, brands, companies, searchQuery]);

  const handleToggleStatus = async (id: string, currentStatus: boolean) => {
    await update(id, { isActive: !currentStatus });
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('Apakah Anda yakin ingin menghapus outlet ini?')) {
      await remove(id);
    }
  };

  const injectChannelsFromTemplate = async (bizId: string, outletId: string) => {
    const templates = (channelTemplates ?? []).filter(Boolean);
    if (templates.length === 0) return;

    await Promise.all(
      templates.map((tpl, idx) => {
        const channelId = `CHN-${outletId}-${tpl.id ?? idx}-${Date.now()}`;
        return createChannel({
          id: channelId,
          businessId: bizId,
          outletId,
          name: tpl.name,
          type: tpl.type,
          fee: tpl.fee,
          isActive: tpl.isActive,
          color: tpl.color,
          isLocked: tpl.isLocked,
          isComingSoon: tpl.isComingSoon,
        } as any);
      })
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();

    const bizId = activeBusiness?.id;
    if (!bizId) {
      alert('Business belum dipilih.');
      return;
    }

    const availableBrands = scopedBrands;
    const availableCompanies = scopedCompanies;

    if (availableBrands.length === 0) {
      alert('Harap buat Brand terlebih dahulu sebelum membuat Outlet.');
      return;
    }

    if (availableCompanies.length === 0) {
      alert('Harap buat Company terlebih dahulu sebelum membuat Outlet.');
      return;
    }

    const defaultBrand = availableBrands[0];
    const defaultCompany = availableCompanies[0];

    // ✅ Create outlet with client id so we can inject channels reliably
    const outletId = `OUT-${Date.now()}`;

    await create({
      id: outletId,
      businessId: bizId,
      brandId: defaultBrand.id,
      // ✅ FIX: only companyId (no "companId")
      companyId: defaultCompany.id,

      name: formData.name,
      address: formData.address,
      phone: formData.phone,
      isActive: true,
      code: `CBG-${Date.now()}`,

      // keep optional fields safe for mock/partial backends
      zipCode: '',
      timezone: 'WIB',
      latitude: null,
      longitude: null,
      region: '',
      provinceId: '',
      provinceName: '',
      cityId: '',
      cityName: '',
      districtId: '',
      districtName: '',
      villageId: '',
      villageName: '',
      schedule: [],
    } as any);

    // ✅ Auto inject channels based on channels_template
    try {
      await injectChannelsFromTemplate(bizId, outletId);
    } catch (err) {
      console.error('[outlets] failed to auto inject channels', err);
    }

    setIsModalOpen(false);
    setFormData({ name: '', address: '', phone: '' });
  };

  return (
    <div className="space-y-6">
      <FeatureDevelopmentModal isOpen={isDevModalOpen} onClose={() => setIsDevModalOpen(false)} />

      <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Manajemen Outlet</h2>
          <p className="text-gray-500">
            Kelola daftar cabang untuk <strong>{activeBusiness?.name}</strong>.
          </p>
        </div>
        <Button onClick={() => setIsModalOpen(true)}>+ Tambah Outlet</Button>
      </div>

      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row gap-3 relative z-10">
        <div className="relative flex-1">
          <input
            type="text"
            className="block w-full px-3 py-2.5 border border-gray-300 rounded-lg"
            placeholder="Cari nama outlet, brand, company, alamat, atau Outlet ID..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        <div className="bg-white border border-gray-300 rounded-lg p-1 flex shrink-0">
          <button
            onClick={() => setViewMode('card')}
            className={`p-1.5 rounded transition-colors ${
              viewMode === 'card' ? 'bg-indigo-50 text-indigo-600' : 'text-gray-400 hover:text-gray-600'
            }`}
          >
            Card
          </button>
          <button
            onClick={() => setViewMode('table')}
            className={`p-1.5 rounded transition-colors ${
              viewMode === 'table' ? 'bg-indigo-50 text-indigo-600' : 'text-gray-400 hover:text-gray-600'
            }`}
          >
            Table
          </button>
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="p-8 text-center text-gray-500">Memuat data...</div>
      ) : filteredOutlets.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 bg-white rounded-xl border border-gray-200 border-dashed">
          <p className="text-gray-500 font-medium">Outlet tidak ditemukan.</p>
        </div>
      ) : viewMode === 'card' ? (
        // === CARD VIEW ===
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredOutlets.map((outlet) => {
            const brand = getBrand(outlet.brandId);
            const company = outlet.companyId ? getCompany(outlet.companyId) : undefined;

            return (
              <div
                key={outlet.id}
                className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden flex flex-col hover:border-indigo-300 transition-colors"
              >
                <div className="p-6 flex-1">
                  <div className="flex justify-between items-start mb-4">
                    <div className="h-12 w-12 bg-gray-100 rounded-lg flex items-center justify-center overflow-hidden border border-gray-200">
                      {brand?.logo ? (
                        <img src={brand.logo} alt={brand.name} className="w-full h-full object-cover" />
                      ) : (
                        <span className="text-xs font-bold text-gray-400">{brand?.code}</span>
                      )}
                    </div>

                    <button
                      onClick={() => handleToggleStatus(outlet.id, outlet.isActive)}
                      className={`px-2.5 py-0.5 rounded-full text-xs font-bold uppercase transition-colors ${
                        outlet.isActive ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'
                      }`}
                    >
                      {outlet.isActive ? 'Aktif' : 'Non-Aktif'}
                    </button>
                  </div>

                  <h3 className="text-lg font-bold text-gray-900 mb-1">{outlet.name}</h3>

                  {/* ✅ Outlet ID + ✅ NEW: Copy button */}
                  <div className="mb-2">
                    <span className="text-[11px] text-gray-500">Outlet ID</span>
                    <div className="mt-0.5 inline-flex items-center gap-1.5">
                      <div className="text-xs font-mono text-gray-700 bg-gray-100 inline-flex px-2 py-0.5 rounded">
                        {outlet.id}
                      </div>
                      <button
                        type="button"
                        onClick={() => copyOutletId(outlet.id)}
                        title="Copy Outlet ID"
                        className={`text-[11px] px-2 py-0.5 rounded border transition-colors ${
                          copiedOutletId === outlet.id
                            ? 'bg-green-50 border-green-200 text-green-700'
                            : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
                        }`}
                      >
                        {copiedOutletId === outlet.id ? 'Copied' : 'Copy'}
                      </button>
                    </div>
                  </div>

                  <div className="text-xs font-medium text-indigo-600 mb-1">{brand?.name}</div>
                  {company?.name ? <div className="text-xs text-gray-500 mb-2">{company.name}</div> : null}
                  <p className="text-sm text-gray-500 mb-4">{outlet.address}</p>
                </div>

                <div className="border-t border-gray-100 p-4 bg-gray-50 flex justify-end gap-3">
                  <button
                    onClick={() => navigate(`/app/outlets/${outlet.id}`)}
                    className="text-gray-400 hover:text-green-600 transition-colors"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => handleDelete(outlet.id)}
                    className="text-gray-400 hover:text-red-600 transition-colors"
                  >
                    Hapus
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        // === TABLE VIEW ===
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Nama Outlet</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Outlet ID</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Brand</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Company</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Alamat</th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase">Status</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Aksi</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredOutlets.map((outlet) => {
                  const brand = getBrand(outlet.brandId);
                  const company = outlet.companyId ? getCompany(outlet.companyId) : undefined;

                  return (
                    <tr key={outlet.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-bold text-gray-900">{outlet.name}</div>
                        <div className="text-xs text-gray-500 font-mono">{outlet.code}</div>
                      </td>

                      {/* ✅ Outlet ID + ✅ NEW: Copy button */}
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <span className="text-xs font-mono text-gray-700 bg-gray-100 px-2 py-1 rounded">
                            {outlet.id}
                          </span>
                          <button
                            type="button"
                            onClick={() => copyOutletId(outlet.id)}
                            title="Copy Outlet ID"
                            className={`text-[11px] px-2 py-1 rounded border transition-colors ${
                              copiedOutletId === outlet.id
                                ? 'bg-green-50 border-green-200 text-green-700'
                                : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
                            }`}
                          >
                            {copiedOutletId === outlet.id ? 'Copied' : 'Copy'}
                          </button>
                        </div>
                      </td>

                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="text-sm font-medium text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded">
                          {brand?.name}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {company?.name ? (
                          <span className="text-sm font-medium text-gray-700 bg-gray-100 px-2 py-0.5 rounded">
                            {company.name}
                          </span>
                        ) : (
                          <span className="text-sm text-gray-400">—</span>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <p className="text-sm text-gray-500 max-w-xs truncate">{outlet.address}</p>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-center">
                        <button
                          onClick={() => handleToggleStatus(outlet.id, outlet.isActive)}
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium cursor-pointer ${
                            outlet.isActive ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                          }`}
                        >
                          {outlet.isActive ? 'Aktif' : 'Non-Aktif'}
                        </button>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <button
                          onClick={() => navigate(`/app/outlets/${outlet.id}`)}
                          className="text-indigo-600 hover:text-indigo-900 mr-3"
                        >
                          Edit
                        </button>
                        <button onClick={() => handleDelete(outlet.id)} className="text-red-600 hover:text-red-900">
                          Hapus
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="p-6 border-b border-gray-100">
              <h3 className="text-lg font-bold text-gray-900">Tambah Outlet Baru</h3>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nama Outlet</label>
                <input
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Alamat</label>
                <textarea
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Telepon</label>
                <input
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                />
              </div>

              <div className="flex justify-end gap-3 mt-6">
                <Button variant="secondary" type="button" onClick={() => setIsModalOpen(false)}>
                  Batal
                </Button>
                <Button type="submit">Simpan</Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
