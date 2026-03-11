// src/pages/ChannelListPage.tsx
import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/Button';
import { Channel } from '../types';
import { useAuth } from '../context/AuthContext';
import { useResource } from '../hooks/useResource';

const CHANNEL_PRIORITY = ['Kasir (POS)', 'POS', 'Cashier'];

const sortChannels = <T extends { name: string; isComingSoon?: boolean }>(items: T[]) => {
  return [...items].sort((a, b) => {
    if (!!a.isComingSoon !== !!b.isComingSoon) return a.isComingSoon ? 1 : -1;

    const aIsPOS = CHANNEL_PRIORITY.some((k) => (a.name ?? '').toLowerCase().includes(k.toLowerCase()));
    const bIsPOS = CHANNEL_PRIORITY.some((k) => (b.name ?? '').toLowerCase().includes(k.toLowerCase()));
    if (aIsPOS !== bIsPOS) return aIsPOS ? -1 : 1;

    return (a.name ?? '').localeCompare(b.name ?? '');
  });
};

type ChannelGroup = {
  key: string;
  name: string;
  type?: string;
  fee?: number;
  color?: string;
  isComingSoon?: boolean;

  isLockedAny: boolean;
  isActiveAll: boolean;
  isActiveAny: boolean;

  outletCount: number;

  sampleId: string; // used for navigation + delete (best-effort)
  items: Channel[];
};

const normalizeGroupKey = (c: Partial<Channel>) => {
  const name = (c.name ?? '').trim().toLowerCase();
  const type = (c as any).type ?? '';
  const fee = (c as any).fee ?? '';
  // group by name (and keep type/fee so "GoFood Online 20%" != "GoFood Offline 0%")
  return `${name}||${type}||${fee}`;
};

export const ChannelListPage = () => {
  const navigate = useNavigate();
  const { activeBusiness } = useAuth();

  const {
    data: channels,
    loading,
    error,
    update: updateChannel,
    create: createChannel,
    remove: removeChannel
  } = useResource<Channel>('channels');

  const { data: channelTemplates, loading: tplLoading } = useResource<any>(
    'channels_template',
    {},
    { autoFetch: true, businessScoped: false }
  );

  const [search, setSearch] = useState('');
  const [showTemplates, setShowTemplates] = useState(false);

  const filteredChannelsGrouped = useMemo(() => {
    const q = search.trim().toLowerCase();

    const base = !q
      ? channels
      : channels.filter((c) => `${c.name} ${(c as any).type} ${(c as any).fee}`.toLowerCase().includes(q));

    const map = new Map<string, ChannelGroup>();

    for (const c of base) {
      const key = normalizeGroupKey(c);
      const existing = map.get(key);

      const outletId = (c as any).outletId;
      const isLocked = !!(c as any).isLocked;
      const isComingSoon = !!(c as any).isComingSoon;
      const isActive = !!(c as any).isActive;

      if (!existing) {
        map.set(key, {
          key,
          name: c.name,
          type: (c as any).type,
          fee: (c as any).fee,
          color: (c as any).color,
          isComingSoon,
          isLockedAny: isLocked,
          isActiveAll: isActive,
          isActiveAny: isActive,
          outletCount: outletId ? 1 : 0,
          sampleId: c.id,
          items: [c]
        });
      } else {
        existing.items.push(c);
        existing.isLockedAny = existing.isLockedAny || isLocked;
        existing.isActiveAll = existing.isActiveAll && isActive;
        existing.isActiveAny = existing.isActiveAny || isActive;
        existing.isComingSoon = existing.isComingSoon || isComingSoon;
        if (outletId) existing.outletCount += 1;
      }
    }

    const groups = Array.from(map.values()).map((g) => ({
      ...g,
      // keep display fields stable (prefer non-empty from first item)
      name: g.name ?? g.items[0]?.name ?? '',
      type: g.type ?? (g.items[0] as any)?.type,
      fee: g.fee ?? (g.items[0] as any)?.fee,
      color: g.color ?? (g.items[0] as any)?.color,
      isComingSoon: g.isComingSoon ?? !!(g.items[0] as any)?.isComingSoon
    }));

    return sortChannels(groups as any);
  }, [channels, search]);

  const filteredTemplates = useMemo(() => {
    const base = (channelTemplates ?? []).filter(Boolean);
    const q = search.trim().toLowerCase();

    const filtered = !q
      ? base
      : base.filter((t: any) => `${t.name} ${t.type} ${t.fee}`.toLowerCase().includes(q));

    return sortChannels(filtered);
  }, [channelTemplates, search]);

  const canToggleGroup = (g: ChannelGroup) => !g.isLockedAny && !g.isComingSoon;

  const handleToggleGroup = async (g: ChannelGroup) => {
    if (!canToggleGroup(g)) return;

    const target = !g.isActiveAll; // if any off -> turn all ON, else turn all OFF
    const updates = g.items
      .filter((c) => {
        const locked = !!(c as any).isLocked;
        const comingSoon = !!(c as any).isComingSoon;
        return !locked && !comingSoon;
      })
      .map((c) => updateChannel(c.id, { isActive: target } as any));

    await Promise.all(updates);
  };

  const handleConfigClick = (g: ChannelGroup) => {
    if (g.isComingSoon) return;
    navigate(`/app/channels/${g.sampleId}`);
  };

  const handleCreateFromTemplate = async (tpl: any) => {
    const bizId = activeBusiness?.id;
    if (!bizId) {
      alert('Business belum dipilih.');
      return;
    }

    const id = `CHN-${Date.now()}`;
    await createChannel({
      id,
      businessId: bizId,
      outletId: 'GLOBAL',
      name: tpl.name,
      type: tpl.type,
      fee: tpl.fee,
      isActive: !!tpl.isActive,
      color: tpl.color,
      isLocked: !!tpl.isLocked,
      isComingSoon: !!tpl.isComingSoon
    } as any);
  };

  const handleDeleteGroup = async (g: ChannelGroup) => {
    if (g.isLockedAny) return;

    const deletable = g.items.filter((c) => !((c as any).isLocked) && !((c as any).isComingSoon));
    if (deletable.length === 0) return;

    const label =
      deletable.length === g.items.length
        ? `Hapus channel "${g.name}" dari semua outlet?`
        : `Hapus ${deletable.length} channel "${g.name}" yang tidak terkunci?`;

    if (!window.confirm(label)) return;

    await Promise.all(deletable.map((c) => removeChannel(c.id)));
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-col md:flex-row md:justify-between md:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Channel Penjualan</h2>
          <p className="text-gray-500 text-base">Kelola metode pemesanan (POS, QR, Kiosk) dan integrasi online.</p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            onClick={() => setShowTemplates((v) => !v)}
            title="Tampilkan template untuk membuat channel baru"
          >
            {showTemplates ? 'Tutup Template' : 'Buat dari Template'}
          </Button>
        </div>
      </header>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari channel..."
            className="block w-full px-3 py-2.5 border border-gray-300 rounded-lg"
          />
        </div>
        <button
          onClick={() => navigate('/app/channels/new')}
          className="px-4 py-2.5 rounded-lg border border-gray-300 bg-white text-gray-700 hover:bg-gray-50"
        >
          + Channel Baru
        </button>
      </div>

      {error ? (
        <div className="p-4 rounded-lg border border-red-200 bg-red-50 text-red-700 text-sm">{error}</div>
      ) : null}

      {showTemplates ? (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
            <div>
              <div className="text-sm font-semibold text-gray-900">Channel Templates</div>
              <div className="text-xs text-gray-500">Klik “Tambah” untuk membuat channel baru dari template.</div>
            </div>
            {tplLoading ? <div className="text-xs text-gray-500">Memuat template...</div> : null}
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Nama</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Tipe</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Fee (%)</th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase">Status</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Aksi</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredTemplates.map((tpl: any) => (
                  <tr
                    key={tpl.id}
                    className={`hover:bg-gray-50 transition-colors ${tpl.isComingSoon ? 'bg-gray-50/50' : ''}`}
                  >
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div
                          className={`h-8 w-8 rounded-lg flex items-center justify-center text-white font-bold text-xs mr-3 ${
                            tpl.isComingSoon ? 'bg-gray-400 grayscale' : tpl.color
                          }`}
                        >
                          {(tpl.name ?? '').substring(0, 2).toUpperCase()}
                        </div>
                        <div className="flex items-center gap-2">
                          <span className={`text-sm font-medium ${tpl.isComingSoon ? 'text-gray-500' : 'text-gray-900'}`}>
                            {tpl.name}
                          </span>
                          {tpl.isLocked ? (
                            <span className="px-2 py-0.5 bg-gray-100 text-gray-500 text-[10px] uppercase font-bold rounded border border-gray-200">
                              Default
                            </span>
                          ) : null}
                          {tpl.isComingSoon ? (
                            <span className="px-2 py-0.5 bg-yellow-100 text-yellow-800 text-[10px] uppercase font-bold rounded border border-yellow-200">
                              Coming Soon
                            </span>
                          ) : null}
                        </div>
                      </div>
                    </td>

                    <td className="px-6 py-4 whitespace-nowrap">
                      <span
                        className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${
                          tpl.type === 'Online'
                            ? 'bg-blue-100 text-blue-800'
                            : tpl.type === 'Offline'
                              ? 'bg-gray-100 text-gray-800'
                              : 'bg-purple-100 text-purple-800'
                        }`}
                      >
                        {tpl.type}
                      </span>
                    </td>

                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{tpl.fee}%</td>

                    <td className="px-6 py-4 whitespace-nowrap text-center">
                      {tpl.isComingSoon ? <span className="text-gray-400">-</span> : tpl.isActive ? 'Aktif' : 'Nonaktif'}
                    </td>

                    <td className="px-6 py-4 whitespace-nowrap text-right">
                      <button
                        onClick={() => handleCreateFromTemplate(tpl)}
                        disabled={!!tpl.isComingSoon}
                        className={`px-3 py-1.5 rounded-lg text-sm font-medium border transition-colors ${
                          tpl.isComingSoon
                            ? 'border-gray-200 text-gray-300 cursor-not-allowed'
                            : 'border-indigo-200 text-indigo-700 hover:bg-indigo-50'
                        }`}
                      >
                        Tambah
                      </button>
                    </td>
                  </tr>
                ))}

                {filteredTemplates.length === 0 ? (
                  <tr>
                    <td className="px-6 py-10 text-center text-sm text-gray-500" colSpan={5}>
                      Template tidak ditemukan.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Channel Name
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Tipe</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Komisi Platform (%)
                </th>
                <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Aksi</th>
              </tr>
            </thead>

            <tbody className="bg-white divide-y divide-gray-200">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-6 py-10 text-center text-sm text-gray-500">
                    Memuat data...
                  </td>
                </tr>
              ) : filteredChannelsGrouped.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-10 text-center text-sm text-gray-500">
                    Channel tidak ditemukan.
                  </td>
                </tr>
              ) : (
                filteredChannelsGrouped.map((g) => (
                  <tr key={g.key} className={`hover:bg-gray-50 transition-colors ${g.isComingSoon ? 'bg-gray-50/50' : ''}`}>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div
                          className={`h-8 w-8 rounded-lg flex items-center justify-center text-white font-bold text-xs mr-3 ${
                            g.isComingSoon ? 'bg-gray-400 grayscale' : g.color
                          }`}
                        >
                          {(g.name ?? '').substring(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className={`text-sm font-medium ${g.isComingSoon ? 'text-gray-500' : 'text-gray-900'}`}>
                              {g.name}
                            </span>

                            {g.isLockedAny ? (
                              <span className="px-2 py-0.5 bg-gray-100 text-gray-500 text-[10px] uppercase font-bold rounded border border-gray-200">
                                Default
                              </span>
                            ) : null}

                            {g.isComingSoon ? (
                              <span className="px-2 py-0.5 bg-yellow-100 text-yellow-800 text-[10px] uppercase font-bold rounded border border-yellow-200">
                                Coming Soon
                              </span>
                            ) : null}
                          </div>

                          <div className="text-[11px] text-gray-400">
                            Berlaku untuk {g.outletCount || g.items.length} outlet
                            {g.isActiveAll ? ' · Semua aktif' : g.isActiveAny ? ' · Sebagian aktif' : ' · Semua nonaktif'}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="px-6 py-4 whitespace-nowrap">
                      <span
                        className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${
                          g.type === 'Online'
                            ? 'bg-blue-100 text-blue-800'
                            : g.type === 'Offline'
                              ? 'bg-gray-100 text-gray-800'
                              : 'bg-purple-100 text-purple-800'
                        }`}
                      >
                        {g.type}
                      </span>
                    </td>

                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{g.fee}%</td>

                    <td className="px-6 py-4 whitespace-nowrap text-center">
                      {g.isComingSoon ? (
                        <span className="text-gray-400">-</span>
                      ) : (
                        <button
                          onClick={() => handleToggleGroup(g)}
                          disabled={g.isLockedAny}
                          className={`relative inline-flex h-6 w-11 flex-shrink-0 rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                            g.isActiveAll ? 'bg-indigo-600' : 'bg-gray-200'
                          } ${g.isLockedAny ? 'cursor-not-allowed opacity-100' : 'cursor-pointer'}`}
                          title={g.isLockedAny ? 'Ada outlet yang mengunci channel ini' : 'Toggle untuk semua outlet'}
                        >
                          <span
                            className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                              g.isActiveAll ? 'translate-x-5' : 'translate-x-0'
                            }`}
                          />
                        </button>
                      )}
                    </td>

                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <button
                        onClick={() => handleConfigClick(g)}
                        disabled={g.isComingSoon}
                        className={`p-2 rounded-lg transition-colors ${
                          g.isComingSoon ? 'text-gray-300 cursor-not-allowed' : 'text-gray-400 hover:text-indigo-600 hover:bg-indigo-50'
                        }`}
                        title="Konfigurasi"
                      >
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                          />
                        </svg>
                      </button>

                      <button
                        onClick={() => handleDeleteGroup(g)}
                        disabled={g.isLockedAny || g.isComingSoon}
                        className={`ml-2 p-2 rounded-lg transition-colors ${
                          g.isLockedAny || g.isComingSoon
                            ? 'text-gray-300 cursor-not-allowed'
                            : 'text-gray-400 hover:text-red-600 hover:bg-red-50'
                        }`}
                        title={g.isLockedAny ? 'Ada outlet yang mengunci channel ini' : 'Hapus semua outlet'}
                      >
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6M9 7h6m-7 0h8m-9 0l1-2h6l1 2"
                          />
                        </svg>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
