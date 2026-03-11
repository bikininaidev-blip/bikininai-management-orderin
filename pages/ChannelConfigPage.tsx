import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button } from '../components/Button';
import { useResource } from '../hooks/useResource';
import { Outlet, Channel } from '../types';

const Toggle = ({
  label,
  description,
  checked,
  onChange
}: {
  label?: string;
  description?: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) => (
  <div className={`flex items-center justify-between ${label ? 'py-4 border-b border-gray-100 last:border-0' : ''}`}>
    {(label || description) && (
      <div className="flex-1 pr-4">
        {label && <label className="text-sm font-medium text-gray-900 block">{label}</label>}
        {description && <p className="text-xs text-gray-500 mt-1">{description}</p>}
      </div>
    )}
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
  </div>
);

const Switch = ({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) => (
  <button
    type="button"
    onClick={(e) => {
      e.stopPropagation();
      onChange(!checked);
    }}
    className={`${
      checked ? 'bg-green-500' : 'bg-gray-200'
    } relative inline-flex h-5 w-9 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none`}
  >
    <span
      className={`${
        checked ? 'translate-x-4' : 'translate-x-0'
      } pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out`}
    />
  </button>
);

const LoginInstructionsModal = ({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-fade-in">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden flex flex-col">
        <div className="flex justify-between items-center p-6 border-b border-gray-100 bg-gray-50">
          <h3 className="text-lg font-bold text-gray-900">Cara Login Kasir</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="p-6 bg-indigo-600 text-white">
          <div className="space-y-4">
            <div className="flex gap-3">
              <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center font-bold shrink-0">1</div>
              <div>
                <p className="font-bold text-sm">Kode Cabang</p>
                <p className="text-xs text-indigo-100 mt-1">Masukkan kode unik cabang yang tertera di daftar outlet.</p>
              </div>
            </div>

            <div className="flex gap-3">
              <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center font-bold shrink-0">2</div>
              <div>
                <p className="font-bold text-sm">ID Staff</p>
                <p className="text-xs text-indigo-100 mt-1">Gunakan ID Staff (Contoh: EMP-001) yang terdaftar.</p>
              </div>
            </div>

            <div className="flex gap-3">
              <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center font-bold shrink-0">3</div>
              <div>
                <p className="font-bold text-sm">PIN Akses</p>
                <p className="text-xs text-indigo-100 mt-1">Masukkan 6 digit PIN rahasia Staff.</p>
              </div>
            </div>
          </div>

          <div className="mt-6 pt-6 border-t border-white/20 text-center">
            <p className="text-xs text-indigo-200">Download Aplikasi Kasir</p>
            <div className="flex justify-center gap-2 mt-2">
              <div className="h-8 w-24 bg-black/40 rounded cursor-pointer flex items-center justify-center text-[10px] font-bold border border-white/20">
                App Store
              </div>
              <div className="h-8 w-24 bg-black/40 rounded cursor-pointer flex items-center justify-center text-[10px] font-bold border border-white/20">
                Play Store
              </div>
            </div>
          </div>
        </div>

        <div className="p-4 bg-gray-50 flex justify-end">
          <Button onClick={onClose} variant="secondary">
            Tutup
          </Button>
        </div>
      </div>
    </div>
  );
};

const DeactivateOutletModal = ({
  isOpen,
  onClose,
  onConfirm,
  outletName
}: {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  outletName: string;
}) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-fade-in">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-sm overflow-hidden p-6">
        <div className="flex flex-col items-center text-center">
          <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mb-4">
            <svg className="w-6 h-6 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
              />
            </svg>
          </div>
          <h3 className="text-lg font-bold text-gray-900 mb-2">Non-aktifkan Channel?</h3>
          <p className="text-sm text-gray-600 mb-6">
            Anda akan menonaktifkan akses channel untuk outlet <strong>{outletName}</strong>. Layanan tidak akan tersedia
            di outlet ini.
          </p>
          <div className="flex gap-3 w-full">
            <Button variant="secondary" onClick={onClose} className="flex-1">
              Batal
            </Button>
            <Button onClick={onConfirm} className="flex-1 bg-red-600 hover:bg-red-700 text-white border-transparent">
              Non-aktifkan
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

const isPOSLike = (c?: Pick<Channel, 'name'> | null) => {
  const n = (c?.name ?? '').toLowerCase();
  return n.includes('kasir') || n.includes('(pos)') || n === 'pos' || n.includes('pos');
};

const isQRTableLike = (c?: Pick<Channel, 'name'> | null) => {
  const n = (c?.name ?? '').toLowerCase();
  return n.includes('qr table') || (n.includes('qr') && n.includes('table'));
};

export const ChannelConfigPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const { data: outlets, loading: outletsLoading } = useResource<Outlet>('outlets');

  const {
    data: channels,
    loading: channelsLoading,
    update: updateChannel,
    create: createChannel
  } = useResource<Channel>('channels');

  const selectedChannel = useMemo(() => {
    if (!id) return undefined;
    return channels.find((c) => c.id === id);
  }, [channels, id]);

  const channelName = selectedChannel?.name ?? 'Channel';

  const [config, setConfig] = useState({
    isActive: true,
    autoAccept: false,
    printReceipt: true,
    requirePin: false,
    allowSplitBill: true,
    surcharge: 0,
    customColor: '#4F46E5'
  });

  const [isSaving, setIsSaving] = useState(false);

  const [showLoginInstructions, setShowLoginInstructions] = useState(false);

  const [pendingDeactivation, setPendingDeactivation] = useState<{ id: string; name: string } | null>(null);

  const [outletSearch, setOutletSearch] = useState('');

  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // per-outlet channel status (derived from channels)
  const outletChannelMap = useMemo(() => {
    const map: Record<string, Channel | undefined> = {};
    if (!selectedChannel) return map;

    channels.forEach((c) => {
      if (!c.outletId || c.outletId === 'GLOBAL') return;

      const sameIdentity =
        c.name === selectedChannel.name &&
        c.type === selectedChannel.type &&
        (c.fee ?? 0) === (selectedChannel.fee ?? 0);

      if (!sameIdentity) return;

      map[c.outletId] = c;
    });

    return map;
  }, [channels, selectedChannel?.id]);

  const getOutletEnabled = (outletId: string) => {
    const existing = outletChannelMap[outletId];
    if (!existing) return false;
    return !!existing.isActive;
  };

  const ensureChannelForOutletOn = async (outletId: string) => {
    if (!selectedChannel) return;

    const existing = outletChannelMap[outletId];
    if (existing) {
      if (!existing.isActive) await updateChannel(existing.id, { isActive: true } as any);
      return;
    }

    // create a new instance for this outlet, using selectedChannel as template
    await createChannel({
      id: `CHN-${outletId}-${Date.now()}`,
      businessId: (selectedChannel as any).businessId,
      outletId,
      name: selectedChannel.name,
      type: selectedChannel.type,
      fee: selectedChannel.fee,
      isActive: true,
      color: selectedChannel.color,
      isLocked: selectedChannel.isLocked,
      isComingSoon: selectedChannel.isComingSoon
    } as any);
  };

  const setChannelForOutletOff = async (outletId: string) => {
    const existing = outletChannelMap[outletId];
    if (!existing) return;
    await updateChannel(existing.id, { isActive: false } as any);
  };

  const handleSave = () => {
    setIsSaving(true);
    setTimeout(() => {
      setIsSaving(false);
      navigate('/app/channels');
    }, 800);
  };

  const handleToggleAttempt = async (outletId: string, currentStatus: boolean, outletNameForModal: string) => {
    if (!selectedChannel) return;

    // locked channels cannot be disabled
    if (selectedChannel.isLocked && currentStatus) return;

    if (currentStatus) {
      setPendingDeactivation({ id: outletId, name: outletNameForModal });
    } else {
      await ensureChannelForOutletOn(outletId);
    }
  };

  const confirmDeactivation = async () => {
    if (!pendingDeactivation) return;
    await setChannelForOutletOff(pendingDeactivation.id);
    setPendingDeactivation(null);
  };

  const filteredOutlets = useMemo(() => {
    const list = outlets || [];
    const q = outletSearch.toLowerCase();
    return list.filter((o: any) => {
      const name = (o.name || '').toLowerCase();
      const code = (o.code || '').toLowerCase();
      const address = (o.address || '').toLowerCase();
      return name.includes(q) || code.includes(q) || address.includes(q);
    });
  }, [outlets, outletSearch]);

  useEffect(() => {
    setCurrentPage(1);
  }, [outletSearch]);

  const totalPages = Math.ceil(filteredOutlets.length / itemsPerPage);
  const paginatedOutlets = filteredOutlets.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  const CommonWrappers = () => (
    <>
      <DeactivateOutletModal
        isOpen={!!pendingDeactivation}
        onClose={() => setPendingDeactivation(null)}
        onConfirm={confirmDeactivation}
        outletName={pendingDeactivation?.name || ''}
      />
    </>
  );

  if (!id) {
    return (
      <div className="p-6">
        <div className="p-4 rounded-lg border border-gray-200 bg-white text-sm text-gray-700">Channel tidak valid.</div>
      </div>
    );
  }

  if (channelsLoading && !selectedChannel) {
    return <div className="p-8 text-center text-gray-500">Memuat channel...</div>;
  }

  if (!channelsLoading && !selectedChannel) {
    return (
      <div className="p-6">
        <div className="p-4 rounded-lg border border-red-200 bg-red-50 text-sm text-red-700">
          Channel tidak ditemukan.
        </div>
        <div className="mt-4">
          <Button variant="secondary" onClick={() => navigate('/app/channels')}>
            Kembali
          </Button>
        </div>
      </div>
    );
  }

  const isPOS = isPOSLike(selectedChannel);
  const isQR = isQRTableLike(selectedChannel);

  // POS CONFIG
  if (isPOS) {
    return (
      <div className="space-y-6 pb-20">
        <CommonWrappers />
        <LoginInstructionsModal isOpen={showLoginInstructions} onClose={() => setShowLoginInstructions(false)} />

        <header className="flex flex-col md:flex-row md:justify-between md:items-center gap-4">
          <div className="flex items-center gap-4">
            <button
              onClick={() => navigate('/app/channels')}
              className="p-2 hover:bg-gray-100 rounded-full transition-colors text-gray-500"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
            </button>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Konfigurasi POS</h1>
              <p className="text-sm text-gray-500">Kelola akses login dan metode penjualan kasir.</p>
            </div>
          </div>
          <div className="flex gap-2">
            <Button onClick={() => setShowLoginInstructions(true)} variant="secondary" className="flex items-center gap-2">
              <svg className="w-5 h-5 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
              Cara Login
            </Button>
            <Button onClick={handleSave} disabled={isSaving}>
              {isSaving ? 'Menyimpan...' : 'Simpan Perubahan'}
            </Button>
          </div>
        </header>

        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-gray-100 bg-white flex justify-between items-center">
            <h3 className="font-bold text-gray-900">Akses Outlet</h3>
            <div className="relative w-64">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <svg className="h-4 w-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </div>
              <input
                type="text"
                value={outletSearch}
                onChange={(e) => setOutletSearch(e.target.value)}
                placeholder="Cari cabang..."
                className="w-full pl-9 pr-3 py-1.5 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500 text-xs bg-gray-50 focus:bg-white transition-colors"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Outlet</th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Status POS</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Aksi</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {outletsLoading && (
                  <tr>
                    <td colSpan={3} className="px-6 py-6 text-center text-sm text-gray-500">
                      Memuat outlet...
                    </td>
                  </tr>
                )}

                {!outletsLoading && paginatedOutlets.length === 0 && (
                  <tr>
                    <td colSpan={3} className="px-6 py-6 text-center text-sm text-gray-500">
                      Outlet tidak ditemukan.
                    </td>
                  </tr>
                )}

                {!outletsLoading &&
                  paginatedOutlets.map((outlet) => {
                    const isActive = getOutletEnabled(outlet.id);
                    const isLockedDisable = !!selectedChannel?.isLocked;

                    return (
                      <tr key={outlet.id} className="hover:bg-gray-50 transition-colors">
                        <td className="px-6 py-4">
                          <div className={`text-sm font-bold ${isActive ? 'text-gray-900' : 'text-gray-400'}`}>{outlet.name}</div>
                          <div className="flex items-center gap-2 mt-1">
                            <span
                              className={`font-mono text-xs font-bold px-1.5 py-0.5 rounded border ${
                                isActive ? 'text-indigo-700 bg-indigo-50 border-indigo-200' : 'text-gray-500 bg-gray-100 border-gray-200'
                              }`}
                            >
                              {(outlet as any).code || '-'}
                            </span>
                            <span className="text-xs text-gray-400 truncate max-w-[200px]">{(outlet as any).address}</span>
                          </div>
                        </td>

                        <td className="px-6 py-4 whitespace-nowrap text-center">
                          <div className="flex flex-col items-center gap-1">
                            <Switch
                              checked={isActive}
                              onChange={() => {
                                if (isLockedDisable && isActive) return;
                                handleToggleAttempt(outlet.id, isActive, outlet.name);
                              }}
                            />
                            <span className={`text-[10px] font-medium uppercase ${isActive ? 'text-green-600' : 'text-gray-400'}`}>
                              {isActive ? 'Aktif' : 'Non-Aktif'}
                            </span>
                            {isLockedDisable ? (
                              <span className="text-[10px] text-gray-400">Default</span>
                            ) : null}
                          </div>
                        </td>

                        <td className="px-6 py-4 whitespace-nowrap text-right">
                          <div className={`flex items-center justify-end gap-2 ${!isActive ? 'opacity-50' : ''}`}>
                            <Button
                              variant="secondary"
                              className="text-xs py-1.5 px-3 border-indigo-200 text-indigo-700 hover:bg-indigo-50"
                              onClick={() => navigate(`/app/channels/${id}/outlet/${outlet.id}/pos-config`)}
                              disabled={!isActive}
                            >
                              Atur Order & Biaya
                            </Button>
                            <Button
                              variant="secondary"
                              className="text-xs py-1.5 px-3 border-gray-200 text-gray-700 hover:bg-gray-50"
                              onClick={() => navigate(`/app/channels/${id}/outlet/${outlet.id}`)}
                              disabled={!isActive}
                            >
                              Staff
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>

          {filteredOutlets.length > 0 && (
            <div className="px-6 py-4 border-t border-gray-200 flex items-center justify-between bg-gray-50">
              <span className="text-xs text-gray-500">
                Menampilkan {paginatedOutlets.length > 0 ? (currentPage - 1) * itemsPerPage + 1 : 0} -{' '}
                {Math.min(currentPage * itemsPerPage, filteredOutlets.length)} dari {filteredOutlets.length} outlet
              </span>
              <div className="flex gap-2">
                <Button
                  variant="secondary"
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className="!px-3 !py-1.5 text-xs"
                >
                  Previous
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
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
  }

  // QR TABLE CONFIG
  if (isQR) {
    return (
      <div className="space-y-6">
        <CommonWrappers />

        <header className="flex flex-col md:flex-row md:justify-between md:items-center gap-4">
          <div className="flex items-center gap-4">
            <button
              onClick={() => navigate('/app/channels')}
              className="p-2 hover:bg-gray-100 rounded-full transition-colors text-gray-500"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
            </button>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Konfigurasi QR Table</h1>
              <p className="text-sm text-gray-500">Kelola pengaturan pemesanan via QR dan konfigurasi meja.</p>
            </div>
          </div>
        </header>

        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-gray-100 bg-gray-50 flex justify-between items-center">
            <h3 className="text-sm font-bold text-gray-700 uppercase tracking-wider">Daftar Outlet</h3>
            <div className="relative max-w-xs">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <svg className="h-4 w-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </div>
              <input
                type="text"
                value={outletSearch}
                onChange={(e) => setOutletSearch(e.target.value)}
                placeholder="Cari outlet..."
                className="w-full pl-9 pr-3 py-1.5 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500 text-xs"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Outlet</th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Status QR</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Aksi</th>
                </tr>
              </thead>

              <tbody className="bg-white divide-y divide-gray-200">
                {outletsLoading && (
                  <tr>
                    <td colSpan={3} className="px-6 py-6 text-center text-sm text-gray-500">
                      Memuat outlet...
                    </td>
                  </tr>
                )}

                {!outletsLoading && paginatedOutlets.length === 0 && (
                  <tr>
                    <td colSpan={3} className="px-6 py-6 text-center text-sm text-gray-500">
                      Outlet tidak ditemukan.
                    </td>
                  </tr>
                )}

                {!outletsLoading &&
                  paginatedOutlets.map((outlet) => {
                    const isActive = getOutletEnabled(outlet.id);
                    return (
                      <tr key={outlet.id} className="hover:bg-gray-50 transition-colors">
                        <td className="px-6 py-4">
                          <div className={`text-sm font-bold ${isActive ? 'text-gray-900' : 'text-gray-400'}`}>{outlet.name}</div>
                          <div className="text-xs text-gray-500">{(outlet as any).address}</div>
                        </td>

                        <td className="px-6 py-4 whitespace-nowrap text-center">
                          <div className="flex flex-col items-center gap-1">
                            <Switch checked={isActive} onChange={() => handleToggleAttempt(outlet.id, isActive, outlet.name)} />
                            <span className={`text-[10px] font-medium uppercase ${isActive ? 'text-green-600' : 'text-gray-400'}`}>
                              {isActive ? 'Aktif' : 'Non-Aktif'}
                            </span>
                          </div>
                        </td>

                        <td className="px-6 py-4 whitespace-nowrap text-right">
                          <Button
                            variant="secondary"
                            className="text-xs py-1.5 px-3 border-indigo-200 text-indigo-700 hover:bg-indigo-50"
                            onClick={() => navigate(`/app/channels/${id}/outlet/${outlet.id}/qr-config`)}
                            disabled={!isActive}
                          >
                            <svg className="w-4 h-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                              />
                            </svg>
                            Konfigurasi
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>

          {filteredOutlets.length > 0 && (
            <div className="px-6 py-4 border-t border-gray-200 flex items-center justify-between bg-gray-50">
              <span className="text-xs text-gray-500">
                Menampilkan {paginatedOutlets.length > 0 ? (currentPage - 1) * itemsPerPage + 1 : 0} -{' '}
                {Math.min(currentPage * itemsPerPage, filteredOutlets.length)} dari {filteredOutlets.length} outlet
              </span>
              <div className="flex gap-2">
                <Button
                  variant="secondary"
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className="!px-3 !py-1.5 text-xs"
                >
                  Previous
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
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
  }

  // OTHER CHANNELS (standard)
  return (
    <div className="max-w-3xl mx-auto pb-20">
      <header className="mb-6 flex items-center gap-4">
        <button onClick={() => navigate('/app/channels')} className="p-2 hover:bg-gray-100 rounded-full transition-colors text-gray-500">
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
          </svg>
        </button>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Konfigurasi {channelName}</h1>
          <p className="text-sm text-gray-500">Atur perilaku dan kebijakan khusus untuk channel ini.</p>
        </div>
      </header>

      <div className="space-y-6">
        <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
          <h3 className="text-lg font-bold text-gray-900 mb-4 border-b border-gray-100 pb-2">Pengaturan Umum</h3>

          <div className="space-y-2">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Markup Harga / Surcharge (%)</label>
              <div className="relative max-w-xs">
                <input
                  type="number"
                  min="0"
                  value={config.surcharge}
                  onChange={(e) => setConfig({ ...config, surcharge: Number(e.target.value) })}
                  className="block w-full pl-3 pr-8 py-2 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                />
                <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                  <span className="text-gray-500 text-sm">%</span>
                </div>
              </div>
              <p className="text-xs text-gray-500 mt-1">Tambahan harga otomatis untuk semua menu di channel ini.</p>
            </div>

            <Toggle
              label="Aktifkan Channel"
              description="Jika nonaktif, channel tidak akan tersedia untuk transaksi."
              checked={config.isActive}
              onChange={(v) => setConfig((p) => ({ ...p, isActive: v }))}
            />
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
          <h3 className="text-lg font-bold text-gray-900 mb-2 border-b border-gray-100 pb-2">Pengaturan {channelName}</h3>
          <div className="py-4 text-gray-500 text-sm italic">Tidak ada pengaturan khusus tersedia untuk saat ini.</div>
        </div>

        <div className="flex justify-end gap-3">
          <Button variant="secondary" onClick={() => navigate('/app/channels')}>
            Batal
          </Button>
          <Button onClick={handleSave} disabled={isSaving}>
            {isSaving ? 'Menyimpan...' : 'Simpan Konfigurasi'}
          </Button>
        </div>

        <div className="text-xs text-gray-400">
          <div>Channel ID: {selectedChannel?.id}</div>
          <div>Type: {selectedChannel?.type}</div>
          <div>Fee: {selectedChannel?.fee}%</div>
          <div>Coming Soon: {selectedChannel?.isComingSoon ? 'Yes' : 'No'}</div>
        </div>
      </div>
    </div>
  );
};
