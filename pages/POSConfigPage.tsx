import React, { useEffect, useMemo, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Button } from '../components/Button';
import { useResource } from '../hooks/useResource';
import type { Outlet, POSConfig, POSOrderType, POSOrderTypeFees, POSCustomFee } from '../types';

// --- Fallback (only used when config not found yet) ---
const DEFAULT_ORDER_TYPES: POSOrderType[] = [
  {
    id: 'ot1',
    name: 'Dine In',
    fees: {
      service: { enabled: true, value: 5 },
      tax: { enabled: true, value: 10 },
      custom: []
    }
  },
  {
    id: 'ot2',
    name: 'Takeaway',
    fees: {
      service: { enabled: false, value: 0 },
      tax: { enabled: true, value: 10 },
      custom: [{ id: 'cf1', name: 'Packaging Fee', value: 2000, type: 'fixed' }]
    }
  },
  {
    id: 'ot3',
    name: 'Dine In (VIP)',
    fees: {
      service: { enabled: true, value: 10 },
      tax: { enabled: true, value: 10 },
      custom: [{ id: 'cf2', name: 'VIP Room Charge', value: 50000, type: 'fixed' }]
    }
  }
];

// --- Modal ---
const OrderTypeModal = ({
  isOpen,
  onClose,
  initialData,
  onSave
}: {
  isOpen: boolean;
  onClose: () => void;
  initialData?: POSOrderType;
  onSave: (data: POSOrderType) => void;
}) => {
  const [name, setName] = useState('');
  const [fees, setFees] = useState<POSOrderTypeFees>({
    service: { enabled: true, value: 5 },
    tax: { enabled: true, value: 10 },
    custom: []
  });

  useEffect(() => {
    if (!isOpen) return;

    if (initialData) {
      setName(initialData.name);
      setFees(JSON.parse(JSON.stringify(initialData.fees)));
      return;
    }

    setName('');
    setFees({
      service: { enabled: true, value: 5 },
      tax: { enabled: true, value: 10 },
      custom: []
    });
  }, [isOpen, initialData]);

  if (!isOpen) return null;

  const addCustomFee = () => {
    setFees((prev) => ({
      ...prev,
      custom: [...prev.custom, { id: `cf-${Date.now()}`, name: '', value: 0, type: 'fixed' }]
    }));
  };

  const updateCustomFee = (id: string, field: keyof POSCustomFee, value: any) => {
    setFees((prev) => ({
      ...prev,
      custom: prev.custom.map((cf) => (cf.id === id ? { ...cf, [field]: value } : cf))
    }));
  };

  const removeCustomFee = (id: string) => {
    setFees((prev) => ({ ...prev, custom: prev.custom.filter((cf) => cf.id !== id) }));
  };

  const handleSubmit = () => {
    if (!name.trim()) return alert('Nama metode harus diisi');

    onSave({
      id: initialData?.id || `ot-${Date.now()}`,
      name: name.trim(),
      fees
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-fade-in">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh]">
        <div className="flex justify-between items-center p-4 border-b border-gray-100 bg-gray-50">
          <h3 className="font-bold text-gray-900">{initialData ? 'Edit Metode' : 'Tambah Metode Penjualan'}</h3>
          <button onClick={onClose}>
            <svg className="w-5 h-5 text-gray-400" viewBox="0 0 24 24" fill="none" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="p-6 space-y-6 overflow-y-auto">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Nama Metode</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Dine In, Takeaway, GrabFood Integration"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500"
            />
          </div>

          <div className="border-t border-gray-100 pt-4">
            <h4 className="text-sm font-bold text-gray-900 mb-3">Konfigurasi Pajak & Biaya</h4>

            {/* Service Charge */}
            <div className="bg-blue-50/50 p-4 rounded-xl border border-blue-100 mb-3">
              <div className="flex items-center justify-between mb-2">
                <label className="flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    className="rounded text-indigo-600 focus:ring-indigo-500 h-4 w-4"
                    checked={fees.service.enabled}
                    onChange={(e) => setFees({ ...fees, service: { ...fees.service, enabled: e.target.checked } })}
                  />
                  <span className="ml-2 text-sm font-bold text-gray-900">Service Fee (Layanan)</span>
                </label>
              </div>
              <div className="pl-6">
                <div className="relative max-w-[120px]">
                  <input
                    type="number"
                    min="0"
                    disabled={!fees.service.enabled}
                    value={fees.service.value}
                    onChange={(e) =>
                      setFees({ ...fees, service: { ...fees.service, value: Number(e.target.value) } })
                    }
                    className="w-full pl-3 pr-8 py-2 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500 text-right disabled:bg-gray-100 disabled:text-gray-400"
                  />
                  <span className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-500 text-sm font-bold">
                    %
                  </span>
                </div>
              </div>
            </div>

            {/* Tax */}
            <div className="bg-orange-50/50 p-4 rounded-xl border border-orange-100 mb-3">
              <div className="flex items-center justify-between mb-2">
                <label className="flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    className="rounded text-indigo-600 focus:ring-indigo-500 h-4 w-4"
                    checked={fees.tax.enabled}
                    onChange={(e) => setFees({ ...fees, tax: { ...fees.tax, enabled: e.target.checked } })}
                  />
                  <span className="ml-2 text-sm font-bold text-gray-900">Pajak (Tax / PB1)</span>
                </label>
              </div>
              <div className="pl-6">
                <div className="relative max-w-[120px]">
                  <input
                    type="number"
                    min="0"
                    disabled={!fees.tax.enabled}
                    value={fees.tax.value}
                    onChange={(e) => setFees({ ...fees, tax: { ...fees.tax, value: Number(e.target.value) } })}
                    className="w-full pl-3 pr-8 py-2 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500 text-right disabled:bg-gray-100 disabled:text-gray-400"
                  />
                  <span className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-500 text-sm font-bold">
                    %
                  </span>
                </div>
              </div>
            </div>

            {/* Custom Fees */}
            <div>
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm font-medium text-gray-700">Biaya Tambahan Lain</span>
                <button onClick={addCustomFee} type="button" className="text-xs text-indigo-600 font-medium hover:underline">
                  + Tambah
                </button>
              </div>

              {fees.custom.length === 0 ? (
                <p className="text-xs text-gray-400 italic mb-2">Tidak ada biaya tambahan.</p>
              ) : (
                <div className="space-y-2">
                  {fees.custom.map((fee) => (
                    <div key={fee.id} className="flex gap-2">
                      <input
                        placeholder="Nama Biaya"
                        value={fee.name}
                        onChange={(e) => updateCustomFee(fee.id, 'name', e.target.value)}
                        className="flex-1 px-2 py-1 border rounded text-sm"
                      />
                      <select
                        value={fee.type}
                        onChange={(e) => updateCustomFee(fee.id, 'type', e.target.value)}
                        className="w-20 px-1 py-1 border rounded text-sm bg-white"
                      >
                        <option value="percent">%</option>
                        <option value="fixed">Rp</option>
                      </select>
                      <input
                        type="number"
                        value={fee.value}
                        onChange={(e) => updateCustomFee(fee.id, 'value', Number(e.target.value))}
                        className="w-24 px-2 py-1 border rounded text-sm text-right"
                      />
                      <button onClick={() => removeCustomFee(fee.id)} className="text-red-500 hover:text-red-700">
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="p-4 border-t border-gray-100 flex justify-end gap-2 bg-gray-50">
          <Button variant="secondary" onClick={onClose}>
            Batal
          </Button>
          <Button onClick={handleSubmit}>Simpan</Button>
        </div>
      </div>
    </div>
  );
};

export const POSConfigPage = () => {
  const { channelId, outletId } = useParams();
  const navigate = useNavigate();

  // outlets (already centralized)
  const { data: outlets, loading: outletsLoading, error: outletsError } = useResource<Outlet>('outlets');

  const outlet = useMemo(() => outlets.find((o) => o.id === outletId), [outlets, outletId]);

  // ✅ NEW: centralized POS config per (businessId, outletId, channelId)
  const {
    data: posConfigs,
    loading: configLoading,
    error: configError,
    create: createConfig,
    update: updateConfig
  } = useResource<POSConfig>(
    'posConfigs',
    { outletId, channelId },
    { autoFetch: true, businessScoped: true }
  );

  const currentConfig = useMemo(() => posConfigs?.[0], [posConfigs]);

  const [orderTypes, setOrderTypes] = useState<POSOrderType[]>(DEFAULT_ORDER_TYPES);
  const [orderTypeModal, setOrderTypeModal] = useState<{ isOpen: boolean; initialData?: POSOrderType }>({ isOpen: false });
  const [isSaving, setIsSaving] = useState(false);

  // sync state from db config
  useEffect(() => {
    if (!configLoading) {
      if (currentConfig?.orderTypes?.length) setOrderTypes(currentConfig.orderTypes);
      else setOrderTypes(DEFAULT_ORDER_TYPES);
    }
  }, [configLoading, currentConfig?.id]);

  if (outletsLoading) return <div className="p-4 text-sm text-gray-500">Memuat outlet...</div>;
  if (outletsError) return <div className="p-4 text-sm text-red-600">{outletsError}</div>;
  if (!outlet) return <div className="p-4 text-sm text-gray-500">Outlet not found</div>;

  if (configLoading) return <div className="p-4 text-sm text-gray-500">Memuat konfigurasi POS...</div>;
  if (configError) return <div className="p-4 text-sm text-red-600">{configError}</div>;

  const handleSaveOrderType = (data: POSOrderType) => {
    setOrderTypes((prev) => {
      const exists = prev.find((ot) => ot.id === data.id);
      if (exists) return prev.map((ot) => (ot.id === data.id ? data : ot));
      return [...prev, data];
    });
  };

  const handleDeleteOrderType = (id: string) => {
    if (confirm('Hapus metode penjualan ini?')) {
      setOrderTypes((prev) => prev.filter((ot) => ot.id !== id));
    }
  };

  const handleSave = async () => {
    if (!channelId || !outletId) return;

    setIsSaving(true);
    try {
      const payload: Partial<POSConfig> = {
        outletId,
        channelId,
        orderTypes
      };

      if (currentConfig?.id) {
        await updateConfig(currentConfig.id, payload as any);
      } else {
        await createConfig(payload as any);
      }

      navigate(`/app/channels/${channelId}`);
    } catch (e: any) {
      alert(e?.message || 'Gagal menyimpan konfigurasi');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <OrderTypeModal
        isOpen={orderTypeModal.isOpen}
        onClose={() => setOrderTypeModal({ isOpen: false })}
        initialData={orderTypeModal.initialData}
        onSave={handleSaveOrderType}
      />

      <header className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate(`/app/channels/${channelId}`)}
            className="p-2 hover:bg-gray-100 rounded-full transition-colors text-gray-500"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
          </button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Konfigurasi Tipe Pesanan & Biaya</h1>
            <p className="text-sm text-gray-500">
              {outlet.name} • {outlet.address}
            </p>
          </div>
        </div>
        <Button onClick={handleSave} disabled={isSaving}>
          {isSaving ? 'Menyimpan...' : 'Simpan Perubahan'}
        </Button>
      </header>

      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-gray-100 flex justify-between items-center bg-gray-50">
          <div>
            <h3 className="font-bold text-gray-900">Tipe Pesanan & Biaya (Order Types)</h3>
            <p className="text-xs text-gray-500">
              Atur metode penjualan (Dine-in/Takeaway) dan biaya layanan/pajak yang berbeda untuk setiap metode.
            </p>
          </div>
          <Button onClick={() => setOrderTypeModal({ isOpen: true })} className="text-xs py-1.5 px-3">
            + Tambah Metode
          </Button>
        </div>

        <div className="p-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {orderTypes.map((ot) => {
            const feeSummary: string[] = [];
            if (ot.fees.service.enabled) feeSummary.push(`Svc ${ot.fees.service.value}%`);
            if (ot.fees.tax.enabled) feeSummary.push(`Tax ${ot.fees.tax.value}%`);
            const customCount = ot.fees.custom.length;
            if (customCount > 0) feeSummary.push(`+${customCount} Fee Lain`);

            return (
              <div
                key={ot.id}
                className="border border-gray-200 rounded-lg p-3 hover:border-indigo-300 transition-colors bg-white shadow-sm flex flex-col justify-between"
              >
                <div>
                  <div className="flex justify-between items-start mb-2">
                    <h4 className="font-bold text-gray-900">{ot.name}</h4>
                    <button
                      onClick={() => setOrderTypeModal({ isOpen: true, initialData: ot })}
                      className="text-gray-400 hover:text-indigo-600"
                    >
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"
                        />
                      </svg>
                    </button>
                  </div>
                  <div className="text-xs text-gray-600 bg-gray-50 p-2 rounded">
                    {feeSummary.length > 0 ? feeSummary.join(' • ') : 'Tidak ada biaya tambahan'}
                  </div>
                </div>
                <div className="mt-3 pt-3 border-t border-gray-100 flex justify-end">
                  <button
                    onClick={() => handleDeleteOrderType(ot.id)}TableLayoutPage
                    className="text-xs text-red-500 hover:text-red-700 font-medium"
                  >
                    Hapus
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
