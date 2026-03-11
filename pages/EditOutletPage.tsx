import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button } from '../components/Button';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import type { Outlet, Company, Brand } from '../types';

// NOTE: keep your existing import paths exactly as you had them
import { MapPickerModal } from '../src/components/MapPickerModal';
import { MapPreview } from '../src/components/MapPreview';
import { RegionSelection, RegionPickerID } from '@/src/components/RegionPickerID';

const DAYS = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];

const TIMEZONES = [
  { value: 'WIB', label: 'Waktu Indonesia Bagian Barat (WIB)' },
  { value: 'WITA', label: 'Waktu Indonesia Bagian Tengah (WITA)' },
  { value: 'WIT', label: 'Waktu Indonesia Bagian Timur (WIT)' }
];

type ShiftItem = {
  day: string;
  isOpen: boolean;
  is24Hours: boolean;
  openTime: string;
  closeTime: string;
};

const makeDefaultSchedule = (): ShiftItem[] =>
  DAYS.map((day) => ({
    day,
    isOpen: true,
    is24Hours: false,
    openTime: '09:00',
    closeTime: '21:00'
  }));

const toTimeHHMM = (v: any, fallback: string) => {
  const s = String(v ?? '').trim();
  if (!s) return fallback;
  const m = s.match(/^(\d{1,2}):(\d{2})/);
  if (!m) return fallback;
  const hh = Math.max(0, Math.min(23, parseInt(m[1], 10)));
  const mm = Math.max(0, Math.min(59, parseInt(m[2], 10)));
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
};

const normalizeSchedule = (raw: any): ShiftItem[] => {
  const base = makeDefaultSchedule();

  // ✅ READ compat: we can still LOAD from older props, but we will NOT SAVE them.
  const arr: any[] = Array.isArray(raw)
    ? raw
    : Array.isArray(raw?.schedule)
      ? raw.schedule
      : Array.isArray(raw?.shifts)
        ? raw.shifts
        : Array.isArray(raw?.shift)
          ? raw.shift
          : Array.isArray(raw?.operatingHours)
            ? raw.operatingHours
            : [];

  if (!arr.length) return base;

  const byDay = new Map<string, any>();
  for (const it of arr) {
    const d = String(it?.day ?? it?.hari ?? '').trim();
    if (!d) continue;
    byDay.set(d.toLowerCase(), it);
  }

  return base.map((b) => {
    const it = byDay.get(b.day.toLowerCase());
    if (!it) return b;

    const isOpen =
      typeof it?.isOpen === 'boolean'
        ? it.isOpen
        : typeof it?.open === 'boolean'
          ? it.open
          : typeof it?.is_open === 'boolean'
            ? it.is_open
            : b.isOpen;

    const is24Hours =
      typeof it?.is24Hours === 'boolean'
        ? it.is24Hours
        : typeof it?.is24 === 'boolean'
          ? it.is24
          : typeof it?.is_24_hours === 'boolean'
            ? it.is_24_hours
            : b.is24Hours;

    const openTime = toTimeHHMM(it?.openTime ?? it?.open_time ?? it?.jamBuka ?? it?.jam_buka, b.openTime);
    const closeTime = toTimeHHMM(it?.closeTime ?? it?.close_time ?? it?.jamTutup ?? it?.jam_tutup, b.closeTime);

    return {
      day: b.day,
      isOpen: !!isOpen,
      is24Hours: !!is24Hours,
      openTime,
      closeTime
    };
  });
};

const scheduleForSave = (schedule: ShiftItem[]) => {
  const base = makeDefaultSchedule();

  const byDay = new Map<string, ShiftItem>();
  for (const it of schedule || []) {
    const d = String(it?.day ?? '').trim();
    if (!d) continue;
    byDay.set(d.toLowerCase(), {
      day: d,
      isOpen: !!it.isOpen,
      is24Hours: !!it.is24Hours,
      openTime: toTimeHHMM(it.openTime, '09:00'),
      closeTime: toTimeHHMM(it.closeTime, '21:00')
    });
  }

  return base.map((b) => {
    const it = byDay.get(b.day.toLowerCase());
    if (!it) return b;
    if (!it.isOpen) {
      return { ...it, is24Hours: false, openTime: it.openTime || '09:00', closeTime: it.closeTime || '21:00' };
    }
    if (it.is24Hours) {
      return { ...it, openTime: '00:00', closeTime: '23:59' };
    }
    return it;
  });
};

const CodeChangeWarningModal = ({
  isOpen,
  onClose,
  onConfirm,
  oldCode,
  newCode
}: {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  oldCode: string;
  newCode: string;
}) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-fade-in">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden p-6">
        <div className="flex items-center gap-4 mb-4">
          <div className="w-12 h-12 bg-yellow-100 rounded-full flex items-center justify-center shrink-0">
            <svg className="w-6 h-6 text-yellow-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
              />
            </svg>
          </div>
          <div>
            <h3 className="text-lg font-bold text-gray-900">Perubahan Kode Outlet</h3>
            <p className="text-sm text-gray-500">Konfirmasi perubahan data sensitif.</p>
          </div>
        </div>

        <div className="bg-yellow-50 border border-yellow-100 rounded-lg p-4 mb-6">
          <p className="text-sm text-yellow-800 mb-2">
            Anda mengubah kode dari <strong>{oldCode}</strong> menjadi <strong>{newCode}</strong>.
          </p>
          <ul className="list-disc pl-5 text-xs text-yellow-700 space-y-1">
            <li>Transaksi dan laporan yang menggunakan kode lama mungkin tidak lagi terhubung secara langsung.</li>
            <li>Pastikan kode baru ini unik.</li>
          </ul>
        </div>

        <div className="flex gap-3 justify-end">
          <Button variant="secondary" onClick={onClose} type="button">
            Batal
          </Button>
          <Button onClick={onConfirm} className="bg-yellow-600 hover:bg-yellow-700 text-white border-transparent" type="button">
            Ya, Simpan Perubahan
          </Button>
        </div>
      </div>
    </div>
  );
};

const pickRegionParts = (sel: RegionSelection) => {
  const s: any = sel || {};
  const provinceId = s.provinceId ?? s.provinsiId ?? s.province?.id ?? s.provinsi?.id ?? '';
  const provinceName = s.provinceName ?? s.provinsiName ?? s.province?.name ?? s.provinsi?.name ?? '';
  const cityId = s.cityId ?? s.kabkotaId ?? s.city?.id ?? s.kabkota?.id ?? s.regencyId ?? '';
  const cityName = s.cityName ?? s.kabkotaName ?? s.city?.name ?? s.kabkota?.name ?? s.regencyName ?? '';
  const districtId = s.districtId ?? s.kecamatanId ?? s.district?.id ?? s.kecamatan?.id ?? '';
  const districtName = s.districtName ?? s.kecamatanName ?? s.district?.name ?? s.kecamatan?.name ?? '';
  const villageId = s.villageId ?? s.kelurahanId ?? s.village?.id ?? s.kelurahan?.id ?? '';
  const villageName = s.villageName ?? s.kelurahanName ?? s.village?.name ?? s.kelurahan?.name ?? '';
  const label = s.label ?? [provinceName, cityName, districtName, villageName].filter(Boolean).join(' / ');
  return {
    label: String(label || ''),
    provinceId: String(provinceId || ''),
    provinceName: String(provinceName || ''),
    cityId: String(cityId || ''),
    cityName: String(cityName || ''),
    districtId: String(districtId || ''),
    districtName: String(districtName || ''),
    villageId: String(villageId || ''),
    villageName: String(villageName || '')
  };
};

const buildRegionSelectionFromIds = (x: {
  provinceId?: string;
  provinceName?: string;
  cityId?: string;
  cityName?: string;
  districtId?: string;
  districtName?: string;
  villageId?: string;
  villageName?: string;
}): RegionSelection => {
  const provinceId = x.provinceId || '';
  const regencyId = x.cityId || '';
  const districtId = x.districtId || '';
  const villageId = x.villageId || '';
  const provinceName = x.provinceName || '';
  const regencyName = x.cityName || '';
  const districtName = x.districtName || '';
  const villageName = x.villageName || '';
  return {
    provinceId,
    regencyId,
    districtId,
    villageId,
    provinceName,
    regencyName,
    districtName,
    villageName
  } as any;
};

export const EditOutletPage = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const { activeBusiness } = useAuth();
  const isEditMode = id !== 'new' && id !== undefined;

  const [companies, setCompanies] = useState<Company[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [mapOpen, setMapOpen] = useState(false);

  const [regionSel, setRegionSel] = useState<RegionSelection>({});
  const [regionHint, setRegionHint] = useState<{ province?: string; city?: string; district?: string; village?: string } | null>(null);

  const [formData, setFormData] = useState({
    name: '',
    code: '',
    phone: '',
    address: '',
    region: '',
    zipCode: '',
    timezone: 'WIB',
    brandId: '',
    companyId: '',
    isActive: true,
    latitude: null as number | null,
    longitude: null as number | null,
    provinceId: '',
    provinceName: '',
    cityId: '',
    cityName: '',
    districtId: '',
    districtName: '',
    villageId: '',
    villageName: ''
  });

  const [initialCode, setInitialCode] = useState('');
  const [showCodeWarning, setShowCodeWarning] = useState(false);

  const [schedule, setSchedule] = useState<ShiftItem[]>(makeDefaultSchedule());

  const didInitRegionRef = useRef(false);
  const didInitScheduleRef = useRef(false);

  const handleCompanyChange = (newCompanyId: string) => {
    setFormData((prev) => ({ ...prev, companyId: newCompanyId }));
  };

  const handleBrandChange = (newBrandId: string) => {
    setFormData((prev) => ({ ...prev, brandId: newBrandId }));
  };

  const handleScheduleChange = (index: number, field: keyof ShiftItem, value: any) => {
    setSchedule((prev) => {
      const next = [...prev];
      const curr = next[index] || makeDefaultSchedule()[index];
      const updated: ShiftItem = { ...curr, [field]: value } as any;

      if (field === 'isOpen' && !value) updated.is24Hours = false;
      if (field === 'is24Hours' && value) {
        updated.openTime = '00:00';
        updated.closeTime = '23:59';
      }

      next[index] = updated;
      return next;
    });
  };

  useEffect(() => {
    const loadData = async () => {
      if (!activeBusiness) return;

      const compRes = await api.companies.list({ businessId: activeBusiness.id });
      const compList = (compRes.data || []) as Company[];
      setCompanies(compList);

      const brandRes = await api.brands.list({ businessId: activeBusiness.id });
      const brandList = (brandRes.data || []) as Brand[];
      setBrands(brandList);

      if (isEditMode && id) {
        const outletRes = await api.outlets.get(id);
        const outlet = outletRes.data as Outlet;

        if (!outlet) return;

        const o: any = outlet;
        const fallbackCode = o.code || `CBG-${String(id).toUpperCase()}`;

        const outletCompanyId = String(o.companyId || '');
        const outletLat = o.latitude ?? o.lat ?? null;
        const outletLng = o.longitude ?? o.lng ?? null;

        const provinceId = String(o.provinceId || '');
        const provinceName = String(o.provinceName || '');
        const cityId = String(o.cityId || '');
        const cityName = String(o.cityName || '');
        const districtId = String(o.districtId || '');
        const districtName = String(o.districtName || '');
        const villageId = String(o.villageId || '');
        const villageName = String(o.villageName || '');

        setFormData((prev) => ({
          ...prev,
          name: o.name,
          address: o.address,
          code: fallbackCode,
          phone: o.phone || '0812-3456-7890',
          brandId: o.brandId || '',
          companyId: outletCompanyId,
          region: o.region || '',
          zipCode: o.zipCode || '',
          isActive: !!o.isActive,
          latitude: outletLat,
          longitude: outletLng,
          provinceId,
          provinceName,
          cityId,
          cityName,
          districtId,
          districtName,
          villageId,
          villageName,
          timezone: o.timezone || prev.timezone
        }));

        setInitialCode(fallbackCode);

        didInitRegionRef.current = true;
        setRegionHint(null);
        setRegionSel(
          buildRegionSelectionFromIds({
            provinceId,
            provinceName,
            cityId,
            cityName,
            districtId,
            districtName,
            villageId,
            villageName
          })
        );

        if (!didInitScheduleRef.current) {
          didInitScheduleRef.current = true;
          // ✅ Load from ANY old field, but save to schedule only
          const loadedSchedule = normalizeSchedule(
            o.schedule ?? o.shift ?? o.shifts ?? o.operatingHours ?? o.openHours ?? null
          );
          setSchedule(loadedSchedule);
        }
      } else {
        const autoCode = `CBG-${Math.floor(Math.random() * 1000)}`;
        const defaultCompanyId = compList.length > 0 ? compList[0].id : '';
        const defaultBrandId = brandList.length > 0 ? brandList[0].id : '';

        didInitRegionRef.current = false;
        didInitScheduleRef.current = false;

        setFormData((prev) => ({
          ...prev,
          companyId: defaultCompanyId,
          brandId: defaultBrandId,
          code: autoCode,
          provinceId: '',
          provinceName: '',
          cityId: '',
          cityName: '',
          districtId: '',
          districtName: '',
          villageId: '',
          villageName: '',
          region: ''
        }));

        setInitialCode(autoCode);
        setRegionSel({});
        setRegionHint(null);
        setSchedule(makeDefaultSchedule());
      }
    };

    loadData();
  }, [id, isEditMode, activeBusiness]);

  useEffect(() => {
    if (!isEditMode) return;
    if (didInitRegionRef.current) return;

    const hasIds =
      !!formData.provinceId ||
      !!formData.cityId ||
      !!formData.districtId ||
      !!formData.villageId ||
      !!formData.provinceName ||
      !!formData.cityName ||
      !!formData.districtName ||
      !!formData.villageName;

    const selEmpty = !(
      (regionSel as any)?.provinceId ||
      (regionSel as any)?.regencyId ||
      (regionSel as any)?.districtId ||
      (regionSel as any)?.villageId
    );

    if (hasIds && selEmpty) {
      didInitRegionRef.current = true;
      setRegionSel(
        buildRegionSelectionFromIds({
          provinceId: formData.provinceId,
          provinceName: formData.provinceName,
          cityId: formData.cityId,
          cityName: formData.cityName,
          districtId: formData.districtId,
          districtName: formData.districtName,
          villageId: formData.villageId,
          villageName: formData.villageName
        })
      );
      setRegionHint(null);
    }
  }, [
    isEditMode,
    formData.provinceId,
    formData.provinceName,
    formData.cityId,
    formData.cityName,
    formData.districtId,
    formData.districtName,
    formData.villageId,
    formData.villageName,
    regionSel
  ]);

  const processSave = async () => {
    if (!activeBusiness) return;

    const schedulePayload = scheduleForSave(schedule);

    // ✅ IMPORTANT: ONLY "schedule" (NO "shifts")
    const payload: any = {
      name: formData.name,
      code: formData.code,
      phone: formData.phone,
      address: formData.address,
      zipCode: formData.zipCode,
      timezone: formData.timezone,
      brandId: formData.brandId,
      companyId: formData.companyId,
      isActive: formData.isActive,
      businessId: activeBusiness.id,
      latitude: formData.latitude,
      longitude: formData.longitude,
      region: formData.region,
      provinceId: formData.provinceId,
      provinceName: formData.provinceName,
      cityId: formData.cityId,
      cityName: formData.cityName,
      districtId: formData.districtId,
      districtName: formData.districtName,
      villageId: formData.villageId,
      villageName: formData.villageName,

      schedule: schedulePayload
    };

    if (isEditMode && id) {
      await api.outlets.update(id, payload);
    } else {
      await api.outlets.create(payload);
    }
    navigate('/app/outlets');
  };

  const handleSaveClick = () => {
    if (isEditMode && formData.code !== initialCode) {
      setShowCodeWarning(true);
    } else {
      processSave();
    }
  };

  const hasPickedPoint = typeof formData.latitude === 'number' && typeof formData.longitude === 'number';

  return (
    <div className="max-w-full pb-20">
      <CodeChangeWarningModal
        isOpen={showCodeWarning}
        onClose={() => setShowCodeWarning(false)}
        onConfirm={processSave}
        oldCode={initialCode}
        newCode={formData.code}
      />

      <MapPickerModal
        isOpen={mapOpen}
        onClose={() => setMapOpen(false)}
        initial={hasPickedPoint ? { lat: formData.latitude as number, lng: formData.longitude as number } : null}
        onConfirm={({ lat, lng, formattedAddress, postalCode, regionLabel, province, city, district, village }) => {
          setRegionHint({ province, city, district, village });

          setFormData((prev) => ({
            ...prev,
            latitude: lat,
            longitude: lng,
            address: prev.address || formattedAddress || prev.address,
            zipCode: prev.zipCode || (postalCode ? String(postalCode) : prev.zipCode),
            region: prev.region || regionLabel || prev.region
          }));
          setMapOpen(false);
        }}
      />

      <header className="mb-6 flex items-center gap-4">
        <button
          onClick={() => navigate('/app/outlets')}
          className="p-2 hover:bg-gray-100 rounded-full transition-colors text-gray-500"
          type="button"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
          </svg>
        </button>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{isEditMode ? 'Ubah Outlet' : 'Tambah Outlet'}</h1>
          <p className="text-sm text-gray-500">Perbarui informasi detail outlet, lokasi, dan jam operasional.</p>
        </div>
      </header>

      <form className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
          <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm h-full">
            <h2 className="text-lg font-semibold text-gray-900 border-b border-gray-100 pb-4 mb-4">Informasi Outlet</h2>
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Nama Outlet <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Kode Outlet <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500 bg-white font-mono"
                    value={formData.code}
                    onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase().replace(/\s/g, '') })}
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Nomor HP <span className="text-red-500">*</span>
                </label>
                <div className="flex">
                  <span className="inline-flex items-center px-3 rounded-l-lg border border-r-0 border-gray-300 bg-gray-50 text-gray-500 sm:text-sm">
                    +62
                  </span>
                  <input
                    type="text"
                    className="flex-1 min-w-0 block w-full px-3 py-2 border border-gray-300 rounded-r-lg focus:ring-indigo-500 focus:border-indigo-500"
                    placeholder="812 3456 7890"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm h-full">
            <h2 className="text-lg font-semibold text-gray-900 border-b border-gray-100 pb-4 mb-4">Informasi Usaha</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Status Outlet</label>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setFormData((prev) => ({ ...prev, isActive: !prev.isActive }))}
                    className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                      formData.isActive ? 'bg-green-500' : 'bg-gray-200'
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                        formData.isActive ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                  <span className={`text-sm font-medium ${formData.isActive ? 'text-green-600' : 'text-gray-500'}`}>
                    {formData.isActive ? 'Aktif (Buka)' : 'Non-Aktif (Tutup Sementara)'}
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Perusahaan Induk <span className="text-red-500">*</span>
                </label>
                <select
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white"
                  value={formData.companyId}
                  onChange={(e) => handleCompanyChange(e.target.value)}
                >
                  <option value="" disabled>
                    Pilih Perusahaan...
                  </option>
                  {companies.map((comp) => (
                    <option key={comp.id} value={comp.id}>
                      {comp.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Brand <span className="text-red-500">*</span>
                </label>
                <select
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white"
                  value={formData.brandId}
                  onChange={(e) => handleBrandChange(e.target.value)}
                >
                  <option value="" disabled>
                    Pilih Brand...
                  </option>
                  {brands.map((brand) => (
                    <option key={brand.id} value={brand.id}>
                      {brand.name}
                    </option>
                  ))}
                </select>

                {brands.length === 0 && <p className="text-xs text-red-500 mt-1">Belum ada brand. Silakan buat brand terlebih dahulu.</p>}
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
          <h2 className="text-lg font-semibold text-gray-900 border-b border-gray-100 pb-4 mb-4">Lokasi Outlet</h2>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="h-full min-h-[300px] flex flex-col">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Titik Lokasi <span className="text-gray-400 font-normal cursor-help" title="Lokasi di Peta">(?)</span>
              </label>

              <div className="relative w-full flex-1 bg-gray-50 rounded-lg border border-gray-200 flex flex-col p-4 overflow-hidden min-h-[250px]">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-sm font-semibold text-gray-900">Titik Outlet</div>
                    <div className="text-xs text-gray-500">Klik tombol untuk memilih titik di peta.</div>
                  </div>

                  <button
                    type="button"
                    className="px-4 py-2 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700 shadow-sm transition-colors"
                    onClick={() => setMapOpen(true)}
                  >
                    Atur Titik Peta
                  </button>
                </div>

                <div className="mt-4 flex-1 rounded-lg border border-gray-200 overflow-hidden bg-white">
                  {hasPickedPoint ? (
                    <div className="relative h-full min-h-[220px]">
                      <MapPreview lat={formData.latitude as number} lng={formData.longitude as number} zoom={16} className="absolute inset-0" />

                      <div className="absolute inset-x-0 bottom-0 p-3 bg-white/90 backdrop-blur-sm border-t border-gray-100">
                        <div className="text-xs text-gray-500">Koordinat tersimpan</div>
                        <div className="mt-0.5 text-sm font-mono text-gray-900">
                          {formData.latitude?.toFixed(6)}, {formData.longitude?.toFixed(6)}
                        </div>
                        <div className="mt-2">
                          <Button type="button" variant="secondary" onClick={() => setMapOpen(true)}>
                            Ubah Titik
                          </Button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="h-full min-h-[220px] flex items-center justify-center rounded-lg border border-dashed border-gray-300 bg-gray-50">
                      <div className="text-center px-4">
                        <div className="text-xs text-gray-600">
                          Belum ada titik. Klik <strong>Atur Titik Peta</strong> untuk memilih.
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Alamat Lengkap <span className="text-red-500">*</span>
                </label>
                <textarea
                  rows={4}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  placeholder="Nama Jalan, Gedung, No. Rumah..."
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Wilayah (Provinsi → Kab/Kota → Kecamatan → Kel/Desa) <span className="text-red-500">*</span>
                </label>

                <RegionPickerID
                  value={regionSel}
                  hintNames={regionHint}
                  onChange={(next) => {
                    didInitRegionRef.current = true;
                    setRegionSel(next);
                    const parts = pickRegionParts(next);
                    setFormData((prev) => ({
                      ...prev,
                      region: parts.label || prev.region,
                      provinceId: parts.provinceId,
                      provinceName: parts.provinceName,
                      cityId: parts.cityId,
                      cityName: parts.cityName,
                      districtId: parts.districtId,
                      districtName: parts.districtName,
                      villageId: parts.villageId,
                      villageName: parts.villageName
                    }));
                  }}
                  className="mt-1"
                />

                {(formData.provinceName || formData.cityName || formData.districtName || formData.villageName) && (
                  <div className="mt-2 text-[11px] text-gray-500 space-y-1">
                    <div>
                      Provinsi: <span className="font-medium">{formData.provinceName || '-'}</span>
                    </div>
                    <div>
                      Kab/Kota: <span className="font-medium">{formData.cityName || '-'}</span>
                    </div>
                    <div>
                      Kecamatan: <span className="font-medium">{formData.districtName || '-'}</span>
                    </div>
                    <div>
                      Kelurahan/Desa: <span className="font-medium">{formData.villageName || '-'}</span>
                    </div>
                  </div>
                )}

                {formData.region && (
                  <div className="mt-2 text-[11px] text-gray-500">
                    Tersimpan: <span className="font-medium">{formData.region}</span>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Kode Pos <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500"
                    value={formData.zipCode}
                    onChange={(e) => setFormData({ ...formData, zipCode: e.target.value })}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Zona Waktu <span className="text-red-500">*</span>
                  </label>
                  <select
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500 bg-white"
                    value={formData.timezone}
                    onChange={(e) => setFormData({ ...formData, timezone: e.target.value })}
                  >
                    {TIMEZONES.map((tz) => (
                      <option key={tz.value} value={tz.value}>
                        {tz.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-medium text-gray-500 mb-1">Latitude</label>
                  <input
                    type="text"
                    readOnly
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg bg-gray-50 text-gray-600 font-mono text-xs"
                    value={formData.latitude ?? ''}
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-gray-500 mb-1">Longitude</label>
                  <input
                    type="text"
                    readOnly
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg bg-gray-50 text-gray-600 font-mono text-xs"
                    value={formData.longitude ?? ''}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
          <div className="border-b border-gray-100 pb-4 mb-4">
            <h2 className="text-lg font-semibold text-gray-900">Jam Buka Resto</h2>
            <p className="text-xs text-gray-500 mt-1">Hanya berpengaruh pada jam buku tutup toko di Pesanan Online.</p>
          </div>

          <div className="space-y-4">
            <div className="grid grid-cols-12 gap-2 text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2 px-2">
              <div className="col-span-3">Hari</div>
              <div className="col-span-2">Status</div>
              <div className="col-span-2 text-center">24 Jam</div>
              <div className="col-span-5 text-center">Jam Operasional</div>
            </div>

            {schedule.map((item, idx) => (
              <div
                key={item.day}
                className={`grid grid-cols-12 gap-2 items-center py-2 px-2 rounded-lg transition-colors ${!item.isOpen ? 'bg-gray-50 opacity-75' : 'hover:bg-indigo-50/30'}`}
              >
                <div className="col-span-3 text-sm font-medium text-gray-900">{item.day}</div>

                <div className="col-span-2">
                  <button
                    type="button"
                    onClick={() => handleScheduleChange(idx, 'isOpen', !item.isOpen)}
                    className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${item.isOpen ? 'bg-indigo-600' : 'bg-gray-200'}`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${item.isOpen ? 'translate-x-5' : 'translate-x-0'}`}
                    />
                  </button>
                </div>

                <div className="col-span-2 flex justify-center">
                  <input
                    type="checkbox"
                    disabled={!item.isOpen}
                    checked={item.is24Hours}
                    onChange={(e) => handleScheduleChange(idx, 'is24Hours', e.target.checked)}
                    className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded disabled:opacity-50"
                  />
                </div>

                <div className="col-span-5 flex items-center gap-2">
                  <input
                    type="time"
                    disabled={!item.isOpen || item.is24Hours}
                    value={item.openTime}
                    onChange={(e) => handleScheduleChange(idx, 'openTime', e.target.value)}
                    className="w-full px-1 py-1 text-sm border border-gray-300 rounded focus:ring-indigo-500 focus:border-indigo-500 disabled:bg-gray-100 disabled:text-gray-400"
                  />
                  <span className="text-gray-400 text-xs">-</span>
                  <input
                    type="time"
                    disabled={!item.isOpen || item.is24Hours}
                    value={item.closeTime}
                    onChange={(e) => handleScheduleChange(idx, 'closeTime', e.target.value)}
                    className="w-full px-1 py-1 text-sm border border-gray-300 rounded focus:ring-indigo-500 focus:border-indigo-500 disabled:bg-gray-100 disabled:text-gray-400"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-6 border-t border-gray-200">
          <Button variant="secondary" type="button" onClick={() => navigate('/app/outlets')}>
            Batal
          </Button>
          <Button type="button" onClick={handleSaveClick}>
            Simpan Perubahan
          </Button>
        </div>
      </form>
    </div>
  );
};
