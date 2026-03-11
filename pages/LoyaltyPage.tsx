import React, { useEffect, useMemo, useState } from 'react';
import { Button } from '../components/Button';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import type {
  LoyaltyCampaign,
  LoyaltyCampaignType,
  LoyaltyReward,
  LoyaltyRewardType,
  LoyaltySettings,
  LoyaltyTier
} from '../types';

const DAYS_SHORT = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];

const Toggle = ({
  label,
  description,
  checked,
  onChange,
  disabled
}: {
  label?: string;
  description?: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
}) => (
  <div className="flex items-center justify-between py-2">
    {(label || description) && (
      <div className="mr-4">
        {label && (
          <span className={`text-sm font-medium block ${disabled ? 'text-gray-400' : 'text-gray-700'}`}>
            {label}
          </span>
        )}
        {description && <span className="text-xs text-gray-500 block">{description}</span>}
      </div>
    )}
    <button
      type="button"
      onClick={() => !disabled && onChange(!checked)}
      className={`${
        checked ? 'bg-indigo-600' : 'bg-gray-200'
      } relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
        disabled ? 'opacity-50 cursor-not-allowed' : ''
      }`}
    >
      <span
        className={`${
          checked ? 'translate-x-5' : 'translate-x-0'
        } pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out`}
      />
    </button>
  </div>
);

const CampaignModal = ({
  isOpen,
  onClose,
  onSave,
  initialData,
  businessId
}: {
  isOpen: boolean;
  onClose: () => void;
  onSave: (c: LoyaltyCampaign) => void;
  initialData?: LoyaltyCampaign;
  businessId: string;
}) => {
  const [formData, setFormData] = useState<Partial<LoyaltyCampaign>>({
    name: '',
    type: 'weekly',
    multiplier: 1.5,
    days: [],
    startTime: '',
    endTime: '',
    startDate: '',
    endDate: '',
    isActive: true
  });

  useEffect(() => {
    if (!isOpen) return;
    if (initialData) {
      setFormData(initialData);
      return;
    }
    const today = new Date().toISOString().split('T')[0];
    setFormData({
      name: '',
      type: 'weekly',
      multiplier: 1.5,
      days: [],
      startTime: '12:00',
      endTime: '14:00',
      startDate: today,
      endDate: today,
      isActive: true
    });
  }, [isOpen, initialData]);

  const toggleDay = (day: string) => {
    const cur = formData.days || [];
    setFormData({ ...formData, days: cur.includes(day) ? cur.filter((d) => d !== day) : [...cur, day] });
  };

  const handleSubmit = () => {
    if (!formData.name) return alert('Nama kampanye wajib diisi');

    const finalData: LoyaltyCampaign = {
      id: initialData?.id || `camp-${Date.now()}`,
      name: formData.name || 'Campaign',
      type: (formData.type || 'weekly') as LoyaltyCampaignType,
      multiplier: Number(formData.multiplier || 1),
      isActive: formData.isActive ?? true,
      days: formData.days,
      startTime: formData.startTime,
      endTime: formData.endTime,
      startDate: formData.startDate,
      endDate: formData.endDate,
      businessId: initialData?.businessId || businessId
    };

    onSave(finalData);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-fade-in">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh]">
        <div className="p-4 border-b border-gray-100 flex justify-between items-center">
          <h3 className="font-bold text-gray-900">{initialData ? 'Edit Kampanye' : 'Buat Kampanye Baru'}</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="p-6 space-y-5 overflow-y-auto">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Nama Kampanye</label>
            <input
              type="text"
              value={formData.name || ''}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="Contoh: Happy Hour Jumat"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500 text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Tipe Trigger</label>
              <select
                value={formData.type || 'weekly'}
                onChange={(e) => setFormData({ ...formData, type: e.target.value as LoyaltyCampaignType })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500 text-sm bg-white"
              >
                <option value="weekly">Mingguan (Hari)</option>
                <option value="happy_hour">Happy Hour (Jam)</option>
                <option value="seasonal">Seasonal (Tanggal)</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Multiplier Poin</label>
              <div className="relative">
                <input
                  type="number"
                  step="0.1"
                  min="1"
                  value={Number(formData.multiplier ?? 1)}
                  onChange={(e) => setFormData({ ...formData, multiplier: Number(e.target.value) })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500 text-sm pr-8"
                />
                <span className="absolute right-3 top-2 text-gray-500 text-xs font-bold">x</span>
              </div>
            </div>
          </div>

          {(formData.type === 'weekly' || formData.type === 'happy_hour') && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Pilih Hari Aktif</label>
              <div className="flex gap-2 flex-wrap">
                {DAYS_SHORT.map((day) => {
                  const selected = !!formData.days?.includes(day);
                  return (
                    <button
                      key={day}
                      type="button"
                      onClick={() => toggleDay(day)}
                      className={`w-9 h-9 rounded-full text-xs font-bold transition-colors ${
                        selected ? 'bg-indigo-600 text-white' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                      }`}
                    >
                      {day}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {formData.type === 'happy_hour' && (
            <div className="grid grid-cols-2 gap-4 p-4 bg-yellow-50 rounded-lg border border-yellow-100">
              <div>
                <label className="block text-xs font-bold text-yellow-800 uppercase mb-1">Jam Mulai</label>
                <input
                  type="time"
                  value={formData.startTime || ''}
                  onChange={(e) => setFormData({ ...formData, startTime: e.target.value })}
                  className="w-full px-2 py-1.5 border border-yellow-200 rounded text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-yellow-800 uppercase mb-1">Jam Selesai</label>
                <input
                  type="time"
                  value={formData.endTime || ''}
                  onChange={(e) => setFormData({ ...formData, endTime: e.target.value })}
                  className="w-full px-2 py-1.5 border border-yellow-200 rounded text-sm"
                />
              </div>
            </div>
          )}

          {formData.type === 'seasonal' && (
            <div className="grid grid-cols-2 gap-4 p-4 bg-green-50 rounded-lg border border-green-100">
              <div>
                <label className="block text-xs font-bold text-green-800 uppercase mb-1">Tanggal Mulai</label>
                <input
                  type="date"
                  value={formData.startDate || ''}
                  onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                  className="w-full px-2 py-1.5 border border-green-200 rounded text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-green-800 uppercase mb-1">Tanggal Selesai</label>
                <input
                  type="date"
                  value={formData.endDate || ''}
                  onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                  className="w-full px-2 py-1.5 border border-green-200 rounded text-sm"
                />
              </div>
            </div>
          )}

          <div className="flex gap-3 bg-blue-50 p-3 rounded-lg border border-blue-100 text-xs text-blue-700 items-start">
            <svg className="w-4 h-4 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
            <p>
              <strong>Aturan Irisan (Overlap):</strong> Jika ada lebih dari satu kampanye aktif pada waktu yang sama,
              sistem memilih kampanye dengan <strong>Multiplier Tertinggi</strong>.
            </p>
          </div>
        </div>

        <div className="p-4 border-t border-gray-100 flex justify-end gap-2 bg-gray-50">
          <Button variant="secondary" onClick={onClose}>
            Batal
          </Button>
          <Button onClick={handleSubmit}>Simpan Kampanye</Button>
        </div>
      </div>
    </div>
  );
};

const TierModal = ({
  isOpen,
  onClose,
  onSave,
  initialData,
  businessId
}: {
  isOpen: boolean;
  onClose: () => void;
  onSave: (t: LoyaltyTier) => void;
  initialData?: LoyaltyTier;
  businessId: string;
}) => {
  const [data, setData] = useState<Partial<LoyaltyTier>>({
    name: '',
    minSpend: 0,
    pointMultiplier: 1,
    color: 'bg-gray-500',
    description: ''
  });

  useEffect(() => {
    if (!isOpen) return;
    setData(initialData || { name: '', minSpend: 0, pointMultiplier: 1, color: 'bg-gray-500', description: '' });
  }, [isOpen, initialData]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-fade-in">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden">
        <div className="p-4 border-b border-gray-100 flex justify-between items-center">
          <h3 className="font-bold text-gray-900">{initialData ? 'Edit Level' : 'Tambah Level'}</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <div className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Nama Level</label>
            <input
              required
              type="text"
              className="w-full px-3 py-2 border rounded-lg"
              value={data.name || ''}
              onChange={(e) => setData({ ...data, name: e.target.value })}
              placeholder="Contoh: Platinum"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Min. Belanja</label>
              <div className="relative">
                <span className="absolute left-3 top-2 text-xs text-gray-500">Rp</span>
                <input
                  type="number"
                  className="w-full pl-8 pr-3 py-2 border rounded-lg"
                  value={Number(data.minSpend ?? 0)}
                  onChange={(e) => setData({ ...data, minSpend: Number(e.target.value) })}
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Multiplier Poin</label>
              <div className="relative">
                <input
                  type="number"
                  step="0.1"
                  className="w-full pl-3 pr-8 py-2 border rounded-lg"
                  value={Number(data.pointMultiplier ?? 1)}
                  onChange={(e) => setData({ ...data, pointMultiplier: Number(e.target.value) })}
                />
                <span className="absolute right-3 top-2 text-xs text-gray-500">x</span>
              </div>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Deskripsi</label>
            <textarea
              className="w-full px-3 py-2 border rounded-lg"
              rows={2}
              value={data.description || ''}
              onChange={(e) => setData({ ...data, description: e.target.value })}
              placeholder="Keuntungan level ini..."
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Warna Badge</label>
            <div className="flex gap-2 flex-wrap">
              {['bg-orange-700', 'bg-gray-400', 'bg-yellow-500', 'bg-slate-800', 'bg-indigo-600', 'bg-red-600'].map(
                (c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setData({ ...data, color: c })}
                    className={`w-8 h-8 rounded-full ${c} ${data.color === c ? 'ring-2 ring-offset-2 ring-indigo-500' : ''}`}
                  />
                )
              )}
            </div>
          </div>
        </div>
        <div className="p-4 border-t border-gray-100 flex justify-end gap-2 bg-gray-50">
          <Button variant="secondary" onClick={onClose}>
            Batal
          </Button>
          <Button
            onClick={() => {
              const payload: LoyaltyTier = {
                id: initialData?.id || `tier-${Date.now()}`,
                businessId: initialData?.businessId || businessId,
                name: data.name || 'Tier',
                minSpend: Number(data.minSpend || 0),
                pointMultiplier: Number(data.pointMultiplier || 1),
                color: data.color || 'bg-gray-500',
                description: data.description
              };
              onSave(payload);
              onClose();
            }}
          >
            Simpan
          </Button>
        </div>
      </div>
    </div>
  );
};

const RewardFormModal = ({
  isOpen,
  onClose,
  onSave,
  businessId
}: {
  isOpen: boolean;
  onClose: () => void;
  onSave: (r: LoyaltyReward) => void;
  businessId: string;
}) => {
  const [type, setType] = useState<LoyaltyRewardType>('flat_discount');
  const [name, setName] = useState('');
  const [points, setPoints] = useState(100);
  const [value, setValue] = useState(0);
  const [productName, setProductName] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setType('flat_discount');
    setName('');
    setPoints(100);
    setValue(10000);
    setProductName('');
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = () => {
    const displayName =
      name ||
      (type === 'free_product'
        ? `Free ${productName || 'Produk'}`
        : type === 'flat_discount'
          ? `Voucher Rp ${Number(value || 0).toLocaleString()}`
          : `Diskon ${Number(value || 0)}%`);

    onSave({
      id: `rew-${Date.now()}`,
      businessId,
      name: displayName,
      type,
      pointsCost: Number(points || 0),
      value: type !== 'free_product' ? Number(value || 0) : undefined,
      productName: type === 'free_product' ? productName : undefined,
      description: 'Reward baru ditambahkan',
      isActive: true
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-fade-in">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden">
        <div className="p-4 border-b border-gray-100">
          <h3 className="font-bold text-gray-900">Tambah Reward Baru</h3>
        </div>
        <div className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Tipe Reward</label>
            <select className="w-full px-3 py-2 border rounded-lg bg-white" value={type} onChange={(e) => setType(e.target.value as LoyaltyRewardType)}>
              <option value="flat_discount">Potongan Nominal (Rp)</option>
              <option value="percent_discount">Potongan Persen (%)</option>
              <option value="free_product">Gratis Produk</option>
            </select>
          </div>

          {type === 'flat_discount' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Nilai Potongan (Rp)</label>
              <input type="number" className="w-full px-3 py-2 border rounded-lg" value={value} onChange={(e) => setValue(Number(e.target.value))} placeholder="10000" />
            </div>
          )}

          {type === 'percent_discount' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Persentase Diskon (%)</label>
              <input type="number" className="w-full px-3 py-2 border rounded-lg" value={value} onChange={(e) => setValue(Number(e.target.value))} placeholder="10" />
            </div>
          )}

          {type === 'free_product' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Nama Produk</label>
              <input type="text" className="w-full px-3 py-2 border rounded-lg" value={productName} onChange={(e) => setProductName(e.target.value)} placeholder="Contoh: Kopi Susu" />
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Poin Dibutuhkan</label>
            <input type="number" className="w-full px-3 py-2 border rounded-lg" value={points} onChange={(e) => setPoints(Number(e.target.value))} />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Nama Tampilan (Opsional)</label>
            <input type="text" className="w-full px-3 py-2 border rounded-lg" value={name} onChange={(e) => setName(e.target.value)} placeholder="Auto-generated jika kosong" />
          </div>
        </div>
        <div className="p-4 bg-gray-50 text-right flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>
            Batal
          </Button>
          <Button onClick={handleSubmit}>Simpan</Button>
        </div>
      </div>
    </div>
  );
};

const defaultSettingsForBusiness = (businessId: string): LoyaltySettings => ({
  id: `LOYSET-${businessId}`,
  businessId,
  isEnabled: true,
  earningRate: 10000,
  calcBasis: 'subtotal',
  excludeTaxService: true,
  excludePromos: false,
  expiryMonths: 12,
  minRedemptionPoints: 10
});

export const LoyaltyPage = () => {
  const { activeBusiness } = useAuth();
  const businessId = activeBusiness?.id || '';

  const [activeTab, setActiveTab] = useState<'config' | 'tiers' | 'rewards' | 'campaigns'>('config');

  const [loading, setLoading] = useState(true);
  const [savingConfig, setSavingConfig] = useState(false);

  const [settings, setSettings] = useState<LoyaltySettings | null>(null);
  const [tiers, setTiers] = useState<LoyaltyTier[]>([]);
  const [rewards, setRewards] = useState<LoyaltyReward[]>([]);
  const [campaigns, setCampaigns] = useState<LoyaltyCampaign[]>([]);

  const [rewardModalOpen, setRewardModalOpen] = useState(false);
  const [campaignModal, setCampaignModal] = useState<{ isOpen: boolean; initialData?: LoyaltyCampaign }>({ isOpen: false });
  const [tierModal, setTierModal] = useState<{ isOpen: boolean; initialData?: LoyaltyTier }>({ isOpen: false });

  const loadAll = async () => {
    if (!businessId) {
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const [tiersRes, rewardsRes, campsRes, settingsRes] = await Promise.all([
        api.loyaltyTiers.list({ businessId }),
        api.loyaltyRewards.list({ businessId }),
        api.loyaltyCampaigns.list({ businessId }),
        api.loyaltySettings.list({ businessId })
      ]);

      setTiers((tiersRes.data || []) as LoyaltyTier[]);
      setRewards((rewardsRes.data || []) as LoyaltyReward[]);
      setCampaigns((campsRes.data || []) as LoyaltyCampaign[]);

      const existing = (settingsRes.data || [])[0] as LoyaltySettings | undefined;
      if (existing) {
        setSettings(existing);
      } else {
        const created = await
          api.loyaltySettings.create(defaultSettingsForBusiness(businessId));
        setSettings(created.data as LoyaltySettings);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [businessId]);

  const saveSettings = async () => {
    if (!settings) return;
    setSavingConfig(true);
    try {
      await api.loyaltySettings.update(settings.id, settings);
      await loadAll();
      alert('Konfigurasi berhasil disimpan!');
    } finally {
      setSavingConfig(false);
    }
  };

  const resetSettings = async () => {
    if (!businessId) return;
    const def = defaultSettingsForBusiness(businessId);
    setSettings(def);
    try {
      const existing = settings?.id;
      if (existing) await api.loyaltySettings.update(existing, def);
      else await api.loyaltySettings.create(def);
      await loadAll();
    } catch {
      // ignore
    }
  };

  const toggleReward = async (id: string) => {
    const cur = rewards.find((r) => r.id === id);
    if (!cur) return;
    const next = { ...cur, isActive: !cur.isActive };
    setRewards((prev) => prev.map((r) => (r.id === id ? next : r)));
    try {
      await api.loyaltyRewards.update(id, { isActive: next.isActive });
    } catch {
      await loadAll();
    }
  };

  const toggleCampaign = async (id: string) => {
    const cur = campaigns.find((c) => c.id === id);
    if (!cur) return;
    const next = { ...cur, isActive: !cur.isActive };
    setCampaigns((prev) => prev.map((c) => (c.id === id ? next : c)));
    try {
      await api.loyaltyCampaigns.update(id, { isActive: next.isActive });
    } catch {
      await loadAll();
    }
  };

  const upsertTier = async (tier: LoyaltyTier) => {
    const exists = tiers.some((t) => t.id === tier.id);
    setTiers((prev) => (exists ? prev.map((t) => (t.id === tier.id ? tier : t)) : [tier, ...prev]));
    try {
      if (exists) await api.loyaltyTiers.update(tier.id, tier);
      else await api.loyaltyTiers.create(tier);
      await loadAll();
    } catch {
      await loadAll();
    }
  };

  const upsertCampaign = async (camp: LoyaltyCampaign) => {
    const exists = campaigns.some((c) => c.id === camp.id);
    setCampaigns((prev) => (exists ? prev.map((c) => (c.id === camp.id ? camp : c)) : [camp, ...prev]));
    try {
      if (exists) await api.loyaltyCampaigns.update(camp.id, camp);
      else await api.loyaltyCampaigns.create(camp);
      await loadAll();
    } catch {
      await loadAll();
    }
  };

  const addReward = async (reward: LoyaltyReward) => {
    setRewards((prev) => [reward, ...prev]);
    try {
      await api.loyaltyRewards.create(reward);
      await loadAll();
    } catch {
      await loadAll();
    }
  };

  const sortedTiers = useMemo(() => [...tiers].sort((a, b) => a.minSpend - b.minSpend), [tiers]);

  const simCurrentDay = 'Sen';
  const simCurrentTime = '15:00';
  const simulationSpend = 150000;

  const basePoints = useMemo(() => {
    if (!settings) return 0;
    const rate = Number(settings.earningRate || 1);
    return Math.floor(simulationSpend / rate);
  }, [settings]);

  const activeCampaign = useMemo(() => {
    const matching = campaigns.filter((c) => {
      if (!c.isActive) return false;
      if (c.days && c.days.length > 0 && !c.days.includes(simCurrentDay)) return false;
      if (c.startTime && c.endTime) {
        if (simCurrentTime < c.startTime || simCurrentTime > c.endTime) return false;
      }
      return true;
    });
    matching.sort((a, b) => b.multiplier - a.multiplier);
    return matching[0] || null;
  }, [campaigns]);

  const simulationPoints = useMemo(() => {
    if (!activeCampaign) return basePoints;
    return Math.floor(basePoints * activeCampaign.multiplier);
  }, [basePoints, activeCampaign]);

  if (!businessId) {
    return (
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <div className="text-lg font-bold text-gray-900">Program Loyalitas</div>
        <div className="text-sm text-gray-500 mt-1">Pilih business terlebih dahulu.</div>
      </div>
    );
  }

  if (loading || !settings) {
    return (
      <div className="space-y-4">
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="animate-pulse h-5 w-56 bg-gray-200 rounded" />
          <div className="animate-pulse h-4 w-80 bg-gray-100 rounded mt-3" />
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="animate-pulse h-4 w-40 bg-gray-200 rounded" />
          <div className="animate-pulse h-24 w-full bg-gray-100 rounded mt-4" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-20">
      <RewardFormModal isOpen={rewardModalOpen} onClose={() => setRewardModalOpen(false)} onSave={addReward} businessId={businessId} />
      <TierModal isOpen={tierModal.isOpen} onClose={() => setTierModal({ isOpen: false })} initialData={tierModal.initialData} onSave={upsertTier} businessId={businessId} />
      <CampaignModal isOpen={campaignModal.isOpen} onClose={() => setCampaignModal({ isOpen: false })} initialData={campaignModal.initialData} onSave={upsertCampaign} businessId={businessId} />

      <header className="flex flex-col md:flex-row md:justify-between md:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Program Loyalitas</h2>
          <p className="text-gray-500 text-base">Atur poin, level member, dan reward untuk pelanggan setia.</p>
        </div>
        <div className="flex items-center gap-3 bg-white p-2 px-4 rounded-lg border border-gray-200 shadow-sm">
          <span className="text-sm font-medium text-gray-700">Status Program</span>
          <Toggle checked={settings.isEnabled} onChange={(v) => setSettings({ ...settings, isEnabled: v })} />
        </div>
      </header>

      <div className="border-b border-gray-200 overflow-x-auto">
        <nav className="-mb-px flex space-x-8 min-w-max">
          {(['config', 'tiers', 'rewards', 'campaigns'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`whitespace-nowrap pb-4 px-1 border-b-2 font-medium text-sm transition-colors capitalize ${
                activeTab === tab ? 'border-indigo-500 text-indigo-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              {tab === 'config'
                ? 'Konfigurasi Poin'
                : tab === 'tiers'
                  ? 'Level Member'
                  : tab === 'rewards'
                    ? 'Katalog Hadiah'
                    : 'Kampanye & Event'}
            </button>
          ))}
        </nav>
      </div>

      {!settings.isEnabled && (
        <div className="bg-gray-100 border-l-4 border-gray-500 text-gray-700 p-4 rounded shadow-sm" role="alert">
          <p className="font-bold">Program Non-Aktif</p>
          <p className="text-sm">Pelanggan tidak akan mendapatkan poin dari transaksi baru. Anda tetap dapat mengubah konfigurasi.</p>
        </div>
      )}

      {activeTab === 'config' && (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 animate-fade-in">
          <div className="md:col-span-8 space-y-6">
            <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
              <h3 className="text-lg font-bold text-gray-900 mb-4 border-b border-gray-100 pb-2">Aturan Perolehan (Earning)</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Setiap Belanja Senilai</label>
                  <div className="relative">
                    <span className="absolute left-3 top-2.5 text-gray-500 text-sm">Rp</span>
                    <input
                      type="number"
                      value={Number(settings.earningRate || 0)}
                      onChange={(e) => setSettings({ ...settings, earningRate: Number(e.target.value) })}
                      className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500"
                    />
                  </div>
                  <p className="text-xs text-gray-500 mt-1">Mendapatkan 1 Poin.</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Dasar Perhitungan</label>
                  <select
                    value={settings.calcBasis}
                    onChange={(e) => setSettings({ ...settings, calcBasis: e.target.value as any })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500 bg-white"
                  >
                    <option value="subtotal">Subtotal (Sebelum Pajak & Service)</option>
                    <option value="total">Grand Total (Setelah Pajak & Service)</option>
                  </select>
                </div>
              </div>

              <div className="mt-6 border-t border-gray-100 pt-4 space-y-1">
                <Toggle
                  label="Abaikan Pajak & Service"
                  description="Poin hanya dihitung dari harga produk, tidak termasuk tax/service."
                  checked={settings.excludeTaxService}
                  onChange={(v) => setSettings({ ...settings, excludeTaxService: v })}
                  disabled={settings.calcBasis === 'total'}
                />
                <Toggle
                  label="Abaikan Item Promo"
                  description="Produk yang sedang diskon tidak menghasilkan poin."
                  checked={settings.excludePromos}
                  onChange={(v) => setSettings({ ...settings, excludePromos: v })}
                />
              </div>
            </div>

            <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
              <h3 className="text-lg font-bold text-gray-900 mb-4 border-b border-gray-100 pb-2">Masa Berlaku</h3>
              <div className="max-w-xs">
                <label className="block text-sm font-medium text-gray-700 mb-1">Poin Hangus Dalam</label>
                <div className="relative">
                  <input
                    type="number"
                    value={Number(settings.expiryMonths || 0)}
                    onChange={(e) => setSettings({ ...settings, expiryMonths: Number(e.target.value) })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500"
                  />
                  <span className="absolute right-3 top-2.5 text-gray-500 text-sm">Bulan</span>
                </div>
                <p className="text-xs text-gray-500 mt-1">Dihitung sejak poin didapatkan (Rolling Basis).</p>
              </div>

              <div className="mt-6 border-t border-gray-100 pt-4 max-w-xs">
                <label className="block text-sm font-medium text-gray-700 mb-1">Minimal Poin untuk Redeem</label>
                <input
                  type="number"
                  value={Number(settings.minRedemptionPoints || 0)}
                  onChange={(e) => setSettings({ ...settings, minRedemptionPoints: Number(e.target.value) })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500"
                />
              </div>
            </div>
          </div>

          <div className="md:col-span-4">
            <div className="bg-indigo-900 text-white p-6 rounded-xl shadow-lg sticky top-6">
              <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                <svg className="w-5 h-5 text-yellow-400" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M10 2a6 6 0 00-6 6v3.586l-.707.707A1 1 0 004 14h12a1 1 0 00.707-1.707L16 11.586V8a6 6 0 00-6-6zM10 18a3 3 0 01-3-3h6a3 3 0 01-3 3z" />
                </svg>
                Simulator
              </h3>
              <p className="text-indigo-200 text-xs mb-6">Simulasi transaksi hari Senin jam 15:00.</p>

              <div className="space-y-4">
                <div>
                  <label className="text-xs font-bold text-indigo-300 uppercase block mb-1">Jika Pelanggan Belanja</label>
                  <div className="text-2xl font-bold">Rp {simulationSpend.toLocaleString()}</div>
                </div>

                {activeCampaign && (
                  <div className="bg-indigo-800/50 p-2 rounded border border-indigo-700">
                    <div className="text-xs text-indigo-300 flex justify-between">
                      <span>Kampanye Aktif:</span>
                      <span className="text-yellow-400 font-bold">{activeCampaign.multiplier}x</span>
                    </div>
                    <div className="text-sm font-bold">{activeCampaign.name}</div>
                  </div>
                )}

                <div className="border-t border-indigo-700 my-2" />
                <div>
                  <label className="text-xs font-bold text-indigo-300 uppercase block mb-1">Mereka Mendapatkan</label>
                  <div className="flex items-baseline gap-2">
                    <span className="text-4xl font-extrabold text-yellow-400">{simulationPoints}</span>
                    <span className="text-lg">Poin</span>
                  </div>
                  <p className="text-xs text-indigo-300 mt-1">
                    Setara dengan <strong>{((simulationPoints * (10000 / 100)) / simulationSpend * 100).toFixed(1)}%</strong> cashback.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'tiers' && (
        <div className="animate-fade-in space-y-6">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-bold text-gray-900">Tingkatan Member</h3>
            <Button onClick={() => setTierModal({ isOpen: true })}>+ Tambah Level</Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {sortedTiers.map((tier) => (
              <div
                key={tier.id}
                className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden flex flex-col hover:border-indigo-400 transition-colors"
              >
                <div className={`h-2 ${tier.color}`} />
                <div className="p-5 flex-1 flex flex-col">
                  <div className="flex justify-between items-start mb-2">
                    <h3 className="text-lg font-bold text-gray-900">{tier.name}</h3>
                    <span className="bg-gray-100 text-gray-600 text-xs font-bold px-2 py-1 rounded">
                      {tier.pointMultiplier}x Poin
                    </span>
                  </div>
                  <div className="text-sm text-gray-500 mb-4 flex-1">{tier.description}</div>

                  <div className="pt-4 border-t border-gray-100 space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-500">Min. Belanja</span>
                      <span className="font-medium text-gray-900">Rp {tier.minSpend.toLocaleString()}</span>
                    </div>
                  </div>
                </div>
                <div className="p-3 bg-gray-50 text-center border-t border-gray-100">
                  <button className="text-sm font-medium text-indigo-600 hover:text-indigo-800" onClick={() => setTierModal({ isOpen: true, initialData: tier })}>
                    Edit Detail
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'rewards' && (
        <div className="animate-fade-in space-y-6">
          <div className="flex justify-between items-center bg-blue-50 p-4 rounded-xl border border-blue-100">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 rounded-lg text-blue-600">
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 8v13m0-13V6a2 2 0 112 2h-2zm0 0V5.5A2.5 2.5 0 109.5 8H12zm-7 4h14M5 12a2 2 0 110-4h14a2 2 0 110 4M5 12v7a2 2 0 002 2h10a2 2 0 002-2v-7"
                  />
                </svg>
              </div>
              <div>
                <h4 className="font-bold text-blue-900">Katalog Hadiah</h4>
                <p className="text-sm text-blue-700">Pelanggan dapat menukarkan poin mereka secara langsung di aplikasi atau kasir.</p>
              </div>
            </div>
            <Button onClick={() => setRewardModalOpen(true)}>+ Tambah Hadiah</Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {rewards.map((reward) => (
              <div
                key={reward.id}
                className={`bg-white rounded-xl border shadow-sm p-5 flex flex-col transition-all ${
                  !reward.isActive ? 'opacity-75 border-gray-200 bg-gray-50' : 'border-gray-200 hover:border-indigo-300'
                }`}
              >
                <div className="flex justify-between items-start mb-4">
                  <div
                    className={`h-10 w-10 rounded-lg flex items-center justify-center text-xl ${
                      reward.type === 'free_product'
                        ? 'bg-orange-100 text-orange-600'
                        : reward.type === 'percent_discount'
                          ? 'bg-purple-100 text-purple-600'
                          : 'bg-green-100 text-green-600'
                    }`}
                  >
                    {reward.type === 'free_product' ? '☕' : reward.type === 'percent_discount' ? '%' : 'Rp'}
                  </div>
                  <Toggle checked={reward.isActive} onChange={() => toggleReward(reward.id)} />
                </div>
                <h4 className="font-bold text-gray-900 mb-1">{reward.name}</h4>
                <p className="text-xs text-gray-500 mb-4 h-8 line-clamp-2">{reward.description}</p>

                <div className="mt-auto pt-4 border-t border-gray-100 flex justify-between items-center">
                  <div className="text-sm font-bold text-indigo-600 bg-indigo-50 px-2 py-1 rounded">{reward.pointsCost} Poin</div>
                  <span className="text-[10px] uppercase font-bold text-gray-400 tracking-wider">
                    {reward.type === 'free_product' ? 'Produk' : reward.type === 'percent_discount' ? 'Diskon %' : 'Potongan'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'campaigns' && (
        <div className="animate-fade-in space-y-6">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-bold text-gray-900">Event & Bonus Poin</h3>
            <Button variant="secondary" onClick={() => setCampaignModal({ isOpen: true })}>
              + Buat Kampanye
            </Button>
          </div>

          <div className="space-y-4">
            {campaigns.map((camp) => (
              <div
                key={camp.id}
                className="bg-white rounded-xl border border-gray-200 p-6 flex items-center justify-between shadow-sm hover:border-indigo-300 transition-colors group"
              >
                <div className="flex items-center gap-4 flex-1 cursor-pointer" onClick={() => setCampaignModal({ isOpen: true, initialData: camp })}>
                  <div
                    className={`w-12 h-12 rounded-full flex items-center justify-center text-xl shrink-0 ${
                      camp.type === 'seasonal'
                        ? 'bg-pink-100 text-pink-600'
                        : camp.type === 'happy_hour'
                          ? 'bg-yellow-100 text-yellow-600'
                          : 'bg-blue-100 text-blue-600'
                    }`}
                  >
                    {camp.type === 'seasonal' ? '📅' : camp.type === 'happy_hour' ? '⏰' : '🚀'}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="font-bold text-gray-900 group-hover:text-indigo-600 transition-colors">{camp.name}</h4>
                      <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded font-bold">{camp.multiplier}x Poin</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 mt-1 text-sm text-gray-600">
                      {camp.type === 'weekly' && <span>Setiap {camp.days?.join(', ')}</span>}
                      {camp.type === 'happy_hour' && <span>{camp.days?.join(', ')} ({camp.startTime} - {camp.endTime})</span>}
                      {camp.type === 'seasonal' && (
                        <span>
                          {camp.startDate ? new Date(camp.startDate).toLocaleDateString() : '-'} - {camp.endDate ? new Date(camp.endDate).toLocaleDateString() : '-'}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <Toggle checked={camp.isActive} onChange={() => toggleCampaign(camp.id)} />
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'config' && (
        <div className="fixed bottom-0 left-0 right-0 p-4 bg-white border-t border-gray-200 flex justify-end gap-3 lg:pl-72 z-40">
          <Button variant="secondary" onClick={resetSettings} disabled={savingConfig}>
            Reset
          </Button>
          <Button onClick={saveSettings} disabled={savingConfig}>
            {savingConfig ? 'Menyimpan...' : 'Simpan Konfigurasi'}
          </Button>
        </div>
      )}
    </div>
  );
};
