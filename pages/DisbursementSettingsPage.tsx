import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useResource } from '../hooks/useResource';
import { Button } from '../components/Button';
import { api } from '../services/api';
import type { Outlet } from '../types';

interface BankChannel {
  channel_code: string;
  channel_name: string;
  channel_type: string;
  country: string;
  is_active: boolean;
}

interface DisbursementSetting {
  id: string;
  business_id: string;
  outlet_id: string;
  channel_code: string;
  account_number: string;
  account_holder_name: string;
  is_active: boolean;
  last_reauthenticated_at?: string | null;
}

const REAUTH_SESSION_KEY = 'orderin.disbursement.reauth_at';
const REAUTH_TTL_MS = 1 * 60 * 1000;

const createUuid = () => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `00000000-0000-4000-8000-${Date.now().toString(16).padStart(12, '0').slice(-12)}`;
};

const readReauthTimestamp = () => {
  const raw = sessionStorage.getItem(REAUTH_SESSION_KEY);
  if (!raw) return 0;
  const n = Number(raw);
  return Number.isFinite(n) ? n : 0;
};

const hasValidReauth = () => {
  const ts = readReauthTimestamp();
  return ts > 0 && Date.now() - ts < REAUTH_TTL_MS;
};

export const DisbursementSettingsPage = () => {
  const { user, activeBusiness, activeOutlet } = useAuth();
  const [selectedOutletId, setSelectedOutletId] = useState<string>('');
  const [isUnlocked, setIsUnlocked] = useState<boolean>(hasValidReauth);
  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [reauthError, setReauthError] = useState<string | null>(null);
  const [reauthEmail, setReauthEmail] = useState(user?.email || '');
  const [reauthPassword, setReauthPassword] = useState('');
  const [passwordInputNonce, setPasswordInputNonce] = useState(() =>
    `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`
  );
  const [isPasswordInputArmed, setIsPasswordInputArmed] = useState(false);

  const [formData, setFormData] = useState({
    channel_code: '',
    account_number: '',
    account_holder_name: '',
  });
  const [channelQuery, setChannelQuery] = useState('');
  const [isChannelEditing, setIsChannelEditing] = useState(false);
  const [isChannelDropdownOpen, setIsChannelDropdownOpen] = useState(false);
  const previousChannelCodeRef = useRef('');
  const channelPickerRef = useRef<HTMLDivElement | null>(null);

  const resetReauthPasswordField = () => {
    // Rotate field identity to reduce browser/password-manager autofill heuristics.
    setPasswordInputNonce(`${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`);
    setIsPasswordInputArmed(false);
    setReauthPassword('');
  };

  const { data: outlets } = useResource<Outlet>('outlets');

  const scopedOutlets = useMemo(
    () => (outlets || []).filter((outlet) => !activeBusiness?.id || outlet.businessId === activeBusiness.id),
    [outlets, activeBusiness?.id]
  );

  const selectedOutlet = useMemo(
    () => scopedOutlets.find((outlet) => outlet.id === selectedOutletId) || null,
    [scopedOutlets, selectedOutletId]
  );

  useEffect(() => {
    if (selectedOutletId) return;

    if (activeOutlet?.id && scopedOutlets.some((outlet) => outlet.id === activeOutlet.id)) {
      setSelectedOutletId(activeOutlet.id);
      return;
    }

    if (scopedOutlets.length > 0) {
      setSelectedOutletId(scopedOutlets[0].id);
    }
  }, [selectedOutletId, activeOutlet?.id, scopedOutlets]);

  const settingsFilters = useMemo(
    () => ({
      business_id: activeBusiness?.id || '__none__',
      outlet_id: selectedOutletId || '__none__',
      is_active: true,
    }),
    [activeBusiness?.id, selectedOutletId]
  );

  const { data: settings, refresh, create, update, loading } = useResource<DisbursementSetting>(
    'disbursementSettings',
    settingsFilters,
    { autoFetch: true, businessScoped: false }
  );

  const { data: channels, loading: channelsLoading } = useResource<BankChannel>(
    'xenditBankChannels',
    { is_active: true, country: 'Indonesia' },
    { autoFetch: true, businessScoped: false }
  );

  const sortedChannels = useMemo(
    () => [...(channels || [])].sort((a, b) => a.channel_name.localeCompare(b.channel_name)),
    [channels]
  );
  const selectedChannel = useMemo(
    () => sortedChannels.find((channel) => channel.channel_code === formData.channel_code) || null,
    [sortedChannels, formData.channel_code]
  );
  const filteredChannels = useMemo(() => {
    const q = channelQuery.trim().toLowerCase();
    if (!q) return [];
    return sortedChannels.filter((channel) => {
      const name = String(channel.channel_name || '').toLowerCase();
      const code = String(channel.channel_code || '').toLowerCase();
      return name.includes(q) || code.includes(q);
    });
  }, [sortedChannels, channelQuery]);

  const currentSetting = settings?.[0] || null;
  const channelInputValue = isChannelEditing ? channelQuery : selectedChannel?.channel_name || '';

  useEffect(() => {
    setReauthEmail(user?.email || '');
  }, [user?.email]);

  useEffect(() => {
    if (currentSetting) {
      setFormData({
        channel_code: currentSetting.channel_code || '',
        account_number: currentSetting.account_number || '',
        account_holder_name: currentSetting.account_holder_name || '',
      });
      setIsChannelEditing(false);
      setChannelQuery('');
      previousChannelCodeRef.current = currentSetting.channel_code || '';
      return;
    }

    setFormData((prev) => ({
      channel_code: prev.channel_code || '',
      account_number: prev.account_number || '',
      account_holder_name: prev.account_holder_name || '',
    }));
    setIsChannelEditing(false);
    setChannelQuery('');
    previousChannelCodeRef.current = '';
  }, [currentSetting?.id]);

  useEffect(() => {
    const onDocumentMouseDown = (event: MouseEvent) => {
      const root = channelPickerRef.current;
      if (!root) return;
      if (root.contains(event.target as Node)) return;
      setIsChannelDropdownOpen(false);
    };
    document.addEventListener('mousedown', onDocumentMouseDown);
    return () => document.removeEventListener('mousedown', onDocumentMouseDown);
  }, []);

  useEffect(() => {
    // Security policy: once user leaves this page, require reauthentication again.
    return () => {
      sessionStorage.removeItem(REAUTH_SESSION_KEY);
    };
  }, []);

  const handleChannelInputClick = () => {
    // Start edit mode from empty so user can retype immediately.
    previousChannelCodeRef.current = formData.channel_code || '';
    setIsChannelEditing(true);
    setChannelQuery('');
    setIsChannelDropdownOpen(false);
    setFormData((prev) => ({ ...prev, channel_code: '' }));
  };

  const handleChannelInputChange = (value: string) => {
    setIsChannelEditing(true);
    setChannelQuery(value);
    setFormData((prev) => ({ ...prev, channel_code: '' }));
    setIsChannelDropdownOpen(value.trim().length > 0);
  };

  const handleChannelInputBlur = () => {
    setIsChannelDropdownOpen(false);
    if (formData.channel_code) {
      setIsChannelEditing(false);
      setChannelQuery('');
      previousChannelCodeRef.current = formData.channel_code;
      return;
    }

    const fallbackCode = previousChannelCodeRef.current || '';
    setFormData((prev) => ({ ...prev, channel_code: fallbackCode }));
    setIsChannelEditing(false);
    setChannelQuery('');
  };

  const handleSelectChannel = (channel: BankChannel) => {
    setFormData((prev) => ({ ...prev, channel_code: channel.channel_code }));
    previousChannelCodeRef.current = channel.channel_code;
    setIsChannelEditing(false);
    setChannelQuery('');
    setIsChannelDropdownOpen(false);
  };

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setReauthError(null);
    setFeedback(null);

    if (!user?.email) {
      setReauthError('User email tidak tersedia.');
      return;
    }

    if (!reauthEmail || !reauthPassword) {
      setReauthError('Email dan password wajib diisi.');
      return;
    }

    if (reauthEmail.trim().toLowerCase() !== user.email.toLowerCase()) {
      setReauthError('Email harus sama dengan akun yang sedang login.');
      return;
    }

    const result = await api.auth.signInWithPassword(reauthEmail.trim().toLowerCase(), reauthPassword);
    if (result.error) {
      setReauthError(result.error.message || 'Reauthentication gagal.');
      return;
    }

    const ts = Date.now();
    sessionStorage.setItem(REAUTH_SESSION_KEY, String(ts));
    setIsUnlocked(true);
    resetReauthPasswordField();
    setFeedback('Reauthentication berhasil. Anda bisa mengubah pengaturan disbursement.');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (!activeBusiness?.id || !selectedOutletId) {
      setFeedback('Pilih business dan outlet terlebih dahulu.');
      return;
    }

    if (!isUnlocked || !hasValidReauth()) {
      setIsUnlocked(false);
      resetReauthPasswordField();
      setFeedback('Sesi reauthentication sudah habis. Silakan verifikasi ulang.');
      return;
    }

    if (!formData.channel_code || !formData.account_number || !formData.account_holder_name) {
      setFeedback('Semua field wajib diisi.');
      return;
    }

    setIsSaving(true);
    try {
      const payload = {
        business_id: activeBusiness.id,
        outlet_id: selectedOutletId,
        channel_code: formData.channel_code.trim(),
        account_number: formData.account_number.trim(),
        account_holder_name: formData.account_holder_name.trim(),
        is_active: true,
        last_reauthenticated_at: new Date().toISOString(),
      };

      if (currentSetting?.id) {
        await update(currentSetting.id, payload as any);
      } else {
        await create({
          id: createUuid(),
          ...payload,
        } as any);
      }

      await refresh();
      setFeedback('Pengaturan disbursement berhasil disimpan.');
    } catch (err: any) {
      setFeedback(`Gagal menyimpan pengaturan: ${err?.message || 'Unknown error'}`);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <header>
        <h2 className="text-2xl font-bold text-gray-900">Disbursement - Pengaturan</h2>
        <p className="text-gray-500">
          Atur rekening payout Xendit untuk <strong>{activeBusiness?.name || '-'}</strong>
          {selectedOutlet?.name ? (
            <>
              {' '}
              pada outlet <strong>{selectedOutlet.name}</strong>
            </>
          ) : null}
          .
        </p>
      </header>

      {!isUnlocked ? (
        <div className="max-w-xl bg-white rounded-xl border border-gray-200 shadow-sm p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Reauthentication Required</h3>
          <p className="text-sm text-gray-600 mb-4">
            Untuk membuka halaman ini, masukkan ulang email dan password akun aktif.
          </p>
          <form className="space-y-4" onSubmit={handleUnlock} autoComplete="off">
            <input
              type="text"
              name={`hidden_username_${passwordInputNonce}`}
              autoComplete="username"
              tabIndex={-1}
              aria-hidden="true"
              className="hidden"
            />
            <input
              type="password"
              name={`hidden_password_${passwordInputNonce}`}
              autoComplete="current-password"
              tabIndex={-1}
              aria-hidden="true"
              className="hidden"
            />
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
              <input
                type="email"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                value={reauthEmail}
                onChange={(e) => setReauthEmail(e.target.value)}
                autoComplete="off"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
              <input
                key={passwordInputNonce}
                type="password"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                value={reauthPassword}
                name={`disbursement_reauth_password_${passwordInputNonce}`}
                autoComplete="new-password"
                readOnly={!isPasswordInputArmed}
                onFocus={() => setIsPasswordInputArmed(true)}
                onClick={() => setIsPasswordInputArmed(true)}
                onChange={(e) => {
                  if (!isPasswordInputArmed) return;
                  setReauthPassword(e.target.value);
                }}
                required
              />
            </div>
            {reauthError ? <p className="text-sm text-red-600">{reauthError}</p> : null}
            <Button type="submit">Verifikasi</Button>
          </form>
        </div>
      ) : (
        <form onSubmit={handleSave} className="max-w-2xl bg-white rounded-xl border border-gray-200 shadow-sm p-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Business</label>
              <input
                className="w-full px-3 py-2 border border-gray-200 rounded-lg bg-gray-50 text-gray-600"
                value={activeBusiness?.name || '-'}
                disabled
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Outlet</label>
              <select
                className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white text-gray-700"
                value={selectedOutletId}
                onChange={(e) => setSelectedOutletId(e.target.value)}
                required
              >
                {scopedOutlets.length === 0 ? <option value="">Tidak ada outlet</option> : null}
                {scopedOutlets.map((outlet) => (
                  <option key={outlet.id} value={outlet.id}>
                    {outlet.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Bank Channel</label>
            <div className="relative" ref={channelPickerRef}>
              <input
                type="text"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                value={channelInputValue}
                onClick={handleChannelInputClick}
                onChange={(e) => handleChannelInputChange(e.target.value)}
                onBlur={handleChannelInputBlur}
                placeholder="Klik lalu ketik nama bank..."
                disabled={channelsLoading}
                required={!formData.channel_code}
              />
              {isChannelDropdownOpen ? (
                <div className="absolute z-20 mt-1 w-full max-h-64 overflow-auto rounded-lg border border-gray-200 bg-white shadow-lg">
                  {filteredChannels.length === 0 ? (
                    <div className="px-3 py-2 text-sm text-gray-500">Tidak ada channel yang cocok.</div>
                  ) : (
                    filteredChannels.map((channel) => (
                      <button
                        type="button"
                        key={channel.channel_code}
                        className="w-full text-left px-3 py-2 text-sm hover:bg-gray-50"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => handleSelectChannel(channel)}
                      >
                        <div className="font-medium text-gray-800">{channel.channel_name}</div>
                      </button>
                    ))
                  )}
                </div>
              ) : null}
            </div>
            {selectedChannel ? (
              <p className="text-xs text-gray-500 mt-1">
                Terpilih: {selectedChannel.channel_name}
              </p>
            ) : (
              <p className="text-xs text-gray-500 mt-1">Belum ada channel terpilih.</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Nomor Rekening</label>
            <input
              type="text"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg"
              value={formData.account_number}
              onChange={(e) => setFormData((prev) => ({ ...prev, account_number: e.target.value }))}
              placeholder="Contoh: 1234567890"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Nama Pemilik Rekening</label>
            <input
              type="text"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg"
              value={formData.account_holder_name}
              onChange={(e) => setFormData((prev) => ({ ...prev, account_holder_name: e.target.value }))}
              placeholder="Contoh: PT Orderin Nusantara"
              required
            />
          </div>

          <div className="flex items-center gap-3 pt-2">
            <Button type="submit" disabled={isSaving || loading}>
              {isSaving ? 'Menyimpan...' : 'Simpan Pengaturan'}
            </Button>
            <Button type="button" variant="secondary" onClick={refresh} disabled={loading}>
              Refresh
            </Button>
          </div>

          {feedback ? <p className="text-sm text-gray-700">{feedback}</p> : null}
          {currentSetting?.last_reauthenticated_at ? (
            <p className="text-xs text-gray-500">
              Reauth terakhir: {new Date(currentSetting.last_reauthenticated_at).toLocaleString('id-ID')}
            </p>
          ) : null}
        </form>
      )}
    </div>
  );
};
