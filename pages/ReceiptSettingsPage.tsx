// src/pages/ReceiptSettingPage-1.tsx
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Button } from '../components/Button';
import { useAuth } from '../context/AuthContext';
import { useResource } from '../hooks/useResource';
import type { Brand, Outlet, ReceiptConfig, POSConfig, OptionGroup } from '../types';

const ITEMS_PER_PAGE = 10;

type WifiSetting = { ssid: string; pass: string };

type PreviewOrderItem = {
  name: string;
  price: number;
  qty: number;
  modifiers: { name: string; price: number; qty?: number }[];
};

const DEFAULT_CONFIG: ReceiptConfig = {
  id: '',
  businessId: '',
  showLogo: true,
  showOutletName: true,
  showAddress: true,
  headerText: 'Selamat Datang di Orderin!',
  showTransactionNo: true,
  showDate: true,
  showCashier: true,
  showTable: true,
  showOrderType: true,
  showCustomerName: true,
  showModifiers: true,
  showTaxSummary: true,
  showRounding: true,
  footerText: 'Terima kasih atas kunjungan Anda.\nSilakan datang kembali!',
  showSocialMedia: true,
  showWifi: true,
  printerWidth: '80mm'
};

// ---------- Small UI Helpers ----------
const cls = (...xs: Array<string | false | undefined | null>) => xs.filter(Boolean).join(' ');

type DropdownOption = { value: string; label: string };

const Dropdown = ({
  label,
  value,
  onChange,
  options,
  disabled,
  placeholder
}: {
  label?: string;
  value: string;
  onChange: (v: string) => void;
  options: DropdownOption[];
  disabled?: boolean;
  placeholder?: string;
}) => {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);

  const currentLabel = useMemo(() => {
    const found = options.find((o) => o.value === value);
    if (found) return found.label;
    return value || placeholder || 'Pilih...';
  }, [options, value, placeholder]);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (!rootRef.current) return;
      if (!rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  useEffect(() => {
    if (disabled) setOpen(false);
  }, [disabled]);

  return (
    <div ref={rootRef} className="relative">
      {label ? <label className="block text-xs font-bold text-gray-500 uppercase mb-1">{label}</label> : null}

      <button
        type="button"
        onClick={() => !disabled && setOpen((v) => !v)}
        disabled={disabled}
        className={cls(
          'w-full text-left text-sm border rounded-lg p-2 transition flex items-center justify-between gap-2',
          disabled ? 'bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed' : 'bg-gray-50 hover:bg-white border-gray-300'
        )}
      >
        <span className="truncate">{currentLabel}</span>
        <svg className={cls('w-4 h-4 flex-shrink-0 transition', open && 'rotate-180')} viewBox="0 0 20 20" fill="currentColor">
          <path
            fillRule="evenodd"
            d="M5.23 7.21a.75.75 0 011.06.02L10 10.94l3.71-3.71a.75.75 0 111.06 1.06l-4.24 4.24a.75.75 0 01-1.06 0L5.21 8.29a.75.75 0 01.02-1.08z"
            clipRule="evenodd"
          />
        </svg>
      </button>

      {open && !disabled ? (
        <div className="absolute z-[200] mt-1 w-full rounded-lg border border-gray-200 bg-white shadow-lg overflow-hidden">
          <div className="max-h-60 overflow-y-auto">
            {options.length === 0 ? (
              <div className="px-3 py-2 text-sm text-gray-500">Tidak ada pilihan.</div>
            ) : (
              options.map((opt) => {
                const active = opt.value === value;
                return (
                  <button
                    type="button"
                    key={opt.value}
                    onClick={() => {
                      onChange(opt.value);
                      setOpen(false);
                    }}
                    className={cls(
                      'w-full text-left px-3 py-2 text-sm hover:bg-gray-50 flex items-center justify-between',
                      active && 'bg-indigo-50'
                    )}
                  >
                    <span className={cls('truncate', active && 'font-semibold text-indigo-700')}>{opt.label}</span>
                    {active ? (
                      <svg className="w-4 h-4 text-indigo-600" viewBox="0 0 20 20" fill="currentColor">
                        <path
                          fillRule="evenodd"
                          d="M16.704 5.29a1 1 0 010 1.415l-7.1 7.1a1 1 0 01-1.414 0l-3.3-3.3a1 1 0 011.414-1.414l2.593 2.593 6.393-6.393a1 1 0 011.414 0z"
                          clipRule="evenodd"
                        />
                      </svg>
                    ) : null}
                  </button>
                );
              })
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
};

// ---------- Modals ----------
const BrandListModal = ({
  isOpen,
  onClose,
  brands,
  onUpdate
}: {
  isOpen: boolean;
  onClose: () => void;
  brands: Brand[];
  onUpdate: (id: string, field: keyof Brand, value: string) => void;
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    if (isOpen) {
      setSearchQuery('');
      setCurrentPage(1);
    }
  }, [isOpen]);

  const filteredBrands = useMemo(() => {
    return brands.filter((b) => (b.name || '').toLowerCase().includes(searchQuery.toLowerCase()));
  }, [brands, searchQuery]);

  const totalPages = Math.ceil(filteredBrands.length / ITEMS_PER_PAGE) || 1;
  const paginatedBrands = filteredBrands.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-fade-in">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-4xl overflow-hidden flex flex-col max-h-[80vh]">
        <div className="flex justify-between items-center p-4 border-b border-gray-100 bg-gray-50">
          <div>
            <h3 className="font-bold text-gray-900">Kelola Social Media Brand</h3>
            <p className="text-xs text-gray-500">Isi akun sosial media untuk setiap brand.</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="p-4 border-b border-gray-100 bg-white">
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <svg className="h-4 w-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Cari nama brand..."
              className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm bg-gray-50 focus:bg-white transition-colors"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-0">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50 sticky top-0 z-10">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-1/4">Brand</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-1/4">Instagram</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-1/4">TikTok</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-1/4">Website</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {paginatedBrands.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-6 py-8 text-center text-sm text-gray-500">
                    Brand tidak ditemukan.
                  </td>
                </tr>
              ) : (
                paginatedBrands.map((brand) => (
                  <tr key={brand.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-gray-900">{brand.name}</td>
                    <td className="px-6 py-2">
                      <div className="flex items-center border border-gray-300 rounded-md bg-white focus-within:ring-1 focus-within:ring-indigo-500 overflow-hidden">
                        <div className="bg-gray-50 px-2 py-1.5 border-r border-gray-300 text-xs text-gray-500">@</div>
                        <input
                          type="text"
                          value={(brand as any).instagram || ''}
                          onChange={(e) => onUpdate(brand.id, 'instagram' as any, e.target.value)}
                          className="w-full px-2 py-1.5 text-sm focus:outline-none"
                          placeholder="username"
                        />
                      </div>
                    </td>
                    <td className="px-6 py-2">
                      <div className="flex items-center border border-gray-300 rounded-md bg-white focus-within:ring-1 focus-within:ring-indigo-500 overflow-hidden">
                        <div className="bg-gray-50 px-2 py-1.5 border-r border-gray-300 text-xs text-gray-500">@</div>
                        <input
                          type="text"
                          value={(brand as any).tiktok || ''}
                          onChange={(e) => onUpdate(brand.id, 'tiktok' as any, e.target.value)}
                          className="w-full px-2 py-1.5 text-sm focus:outline-none"
                          placeholder="username"
                        />
                      </div>
                    </td>
                    <td className="px-6 py-2">
                      <input
                        type="text"
                        value={(brand as any).website || ''}
                        onChange={(e) => onUpdate(brand.id, 'website' as any, e.target.value)}
                        className="w-full px-3 py-1.5 border border-gray-300 rounded-md text-sm focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500"
                        placeholder="www.example.com"
                      />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="p-4 border-t border-gray-100 bg-gray-50 flex justify-between items-center">
          <span className="text-xs text-gray-500">
            Total {filteredBrands.length} Brand • Halaman {currentPage} dari {totalPages}
          </span>
          <div className="flex gap-2">
            <Button
              variant="secondary"
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="px-3 py-1 text-xs"
            >
              Previous
            </Button>
            <Button
              variant="secondary"
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage >= totalPages}
              className="px-3 py-1 text-xs"
            >
              Next
            </Button>
            <Button onClick={onClose} className="ml-2 px-4 py-1 text-xs">
              Selesai
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

const WifiListModal = ({
  isOpen,
  onClose,
  outlets,
  onUpdate
}: {
  isOpen: boolean;
  onClose: () => void;
  outlets: Outlet[];
  onUpdate: (outletId: string, field: keyof WifiSetting, value: string) => void;
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    if (isOpen) {
      setSearchQuery('');
      setCurrentPage(1);
    }
  }, [isOpen]);

  const filteredOutlets = useMemo(() => {
    return outlets.filter((o) => {
      const addr = ((o as any).address || '').toLowerCase();
      return (o.name || '').toLowerCase().includes(searchQuery.toLowerCase()) || addr.includes(searchQuery.toLowerCase());
    });
  }, [outlets, searchQuery]);

  const totalPages = Math.ceil(filteredOutlets.length / ITEMS_PER_PAGE) || 1;
  const paginatedOutlets = filteredOutlets.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-fade-in">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-4xl overflow-hidden flex flex-col max-h-[80vh]">
        <div className="flex justify-between items-center p-4 border-b border-gray-100 bg-gray-50">
          <div>
            <h3 className="font-bold text-gray-900">Kelola Wifi Outlet</h3>
            <p className="text-xs text-gray-500">Atur SSID dan Password Wifi untuk setiap outlet.</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="p-4 border-b border-gray-100 bg-white">
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <svg className="h-4 w-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Cari nama outlet atau alamat..."
              className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm bg-gray-50 focus:bg-white transition-colors"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-0">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50 sticky top-0 z-10">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-1/3">Outlet</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-1/3">Wifi SSID</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-1/3">Wifi Password</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {paginatedOutlets.length === 0 ? (
                <tr>
                  <td colSpan={3} className="px-6 py-8 text-center text-sm text-gray-500">
                    Outlet tidak ditemukan.
                  </td>
                </tr>
              ) : (
                paginatedOutlets.map((outlet) => {
                  const ssid = ((outlet as any).wifiSsid as string) || '';
                  const pass = ((outlet as any).wifiPass as string) || '';
                  return (
                    <tr key={outlet.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-bold text-gray-900">{outlet.name}</div>
                        <div className="text-xs text-gray-500 truncate max-w-xs">{(outlet as any).address}</div>
                      </td>
                      <td className="px-6 py-2">
                        <input
                          type="text"
                          value={ssid}
                          onChange={(e) => onUpdate(outlet.id, 'ssid', e.target.value)}
                          className="w-full px-3 py-1.5 border border-gray-300 rounded-md text-sm focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500"
                          placeholder="Nama Wifi"
                        />
                      </td>
                      <td className="px-6 py-2">
                        <input
                          type="text"
                          value={pass}
                          onChange={(e) => onUpdate(outlet.id, 'pass', e.target.value)}
                          className="w-full px-3 py-1.5 border border-gray-300 rounded-md text-sm focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500"
                          placeholder="Password"
                        />
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="p-4 border-t border-gray-100 bg-gray-50 flex justify-between items-center">
          <span className="text-xs text-gray-500">
            Total {filteredOutlets.length} Outlet • Halaman {currentPage} dari {totalPages}
          </span>
          <div className="flex gap-2">
            <Button
              variant="secondary"
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="px-3 py-1 text-xs"
            >
              Previous
            </Button>
            <Button
              variant="secondary"
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage >= totalPages}
              className="px-3 py-1 text-xs"
            >
              Next
            </Button>
            <Button onClick={onClose} className="ml-2 px-4 py-1 text-xs">
              Selesai
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

// ---------- Page ----------
export const ReceiptSettingsPage = () => {
  const { activeBusiness } = useAuth();

  const { data: configs, create: createConfig, update: updateConfig } = useResource<ReceiptConfig>('receiptSettings');
  const { data: brands, update: updateBrand } = useResource<Brand>('brands');
  const { data: outlets, update: updateOutlet } = useResource<Outlet>('outlets');

  // preview data sources (no mocks)
  const { data: posConfigs } = useResource<POSConfig>('posConfigs');
  const { data: products } = useResource<any>('products');
  const { data: optionGroups } = useResource<OptionGroup>('optionGroups');

  const businessId = activeBusiness?.id || '';

  const businessBrands = useMemo(() => brands.filter((b) => (b.businessId || '') === businessId), [brands, businessId]);
  const businessOutlets = useMemo(() => outlets.filter((o) => (o.businessId || '') === businessId), [outlets, businessId]);
  const businessPosConfigs = useMemo(() => posConfigs.filter((c) => (c.businessId || '') === businessId), [posConfigs, businessId]);
  const businessProducts = useMemo(() => products.filter((p: any) => (p.businessId || '') === businessId), [products, businessId]);
  const businessOptionGroups = useMemo(() => optionGroups.filter((g) => (g.businessId || '') === businessId), [optionGroups, businessId]);

  // config state
  const [config, setConfig] = useState<ReceiptConfig>({ ...DEFAULT_CONFIG });

  useEffect(() => {
    const cfg = configs.find((c) => (c.businessId || '') === businessId);
    if (cfg) setConfig({ ...DEFAULT_CONFIG, ...cfg });
    else setConfig({ ...DEFAULT_CONFIG, id: '', businessId });
  }, [configs, businessId]);

  // modal state
  const [isSocialModalOpen, setIsSocialModalOpen] = useState(false);
  const [isWifiModalOpen, setIsWifiModalOpen] = useState(false);

  // preview context
  const [selectedOutletId, setSelectedOutletId] = useState('');
  const [selectedOrderType, setSelectedOrderType] = useState('Dine In');

  useEffect(() => {
    if (!selectedOutletId && businessOutlets.length > 0) setSelectedOutletId(businessOutlets[0].id);
    if (businessOutlets.length === 0) setSelectedOutletId('');
  }, [businessOutlets, selectedOutletId]);

  const selectedOutlet = useMemo(() => {
    if (!selectedOutletId) return undefined;
    return businessOutlets.find((o) => o.id === selectedOutletId);
  }, [businessOutlets, selectedOutletId]);

  const currentBrand = useMemo(() => {
    if (!(selectedOutlet as any)?.brandId) return undefined;
    return businessBrands.find((b) => b.id === (selectedOutlet as any).brandId);
  }, [businessBrands, selectedOutlet]);

  const outletPosConfig = useMemo(() => {
    if (!selectedOutletId) return undefined;
    return businessPosConfigs.find((c) => (c as any).outletId === selectedOutletId);
  }, [businessPosConfigs, selectedOutletId]);

  const availableOrderTypes = useMemo(() => {
    const ots = (outletPosConfig as any)?.orderTypes || [];
    return ots.map((o: any) => o.name).filter(Boolean);
  }, [outletPosConfig]);

  useEffect(() => {
    if (availableOrderTypes.length > 0) {
      if (!availableOrderTypes.includes(selectedOrderType)) setSelectedOrderType(availableOrderTypes[0]);
    } else {
      if (selectedOrderType !== 'Dine In') setSelectedOrderType('Dine In');
    }
  }, [availableOrderTypes, selectedOrderType]);

  const currentFees = useMemo(() => {
    const ot = (outletPosConfig as any)?.orderTypes?.find((o: any) => o.name === selectedOrderType);
    const fees = ot?.fees;
    return (
      fees || {
        service: { enabled: false, value: 0 },
        tax: { enabled: true, value: 10 },
        custom: []
      }
    );
  }, [outletPosConfig, selectedOrderType]);

  const previewItems: PreviewOrderItem[] = useMemo(() => {
    if (businessProducts.length === 0) return [];

    return businessProducts.slice(0, 3).map((p: any, idx: number) => {
      const basePrice = typeof p.price === 'number' ? p.price : Number(p.price || 0);
      const qty = idx === 0 ? 1 : idx === 1 ? 2 : 3;

      const mods: PreviewOrderItem['modifiers'] = [];
      if (config.showModifiers && businessOptionGroups.length > 0) {
        const g = businessOptionGroups[0] as any;
        const opts = (g.options || []).slice(0, 2);
        opts.forEach((opt: any, oIdx: number) => {
          mods.push({
            name: opt.name,
            price: typeof opt.price === 'number' ? opt.price : Number(opt.price || 0),
            qty: oIdx === 1 ? 2 : 1
          });
        });
      }

      return {
        name: p.name || 'Menu Item',
        price: basePrice,
        qty,
        modifiers: mods
      };
    });
  }, [businessProducts, businessOptionGroups, config.showModifiers]);

  const menuNotReady = businessProducts.length === 0;
  const outletNotReady = businessOutlets.length === 0;
  const brandNotReady = businessBrands.length === 0;

  const calculation = useMemo(() => {
    if (menuNotReady) {
      return {
        subtotal: 0,
        service: { pct: 0, amount: 0 },
        tax: { pct: 0, amount: 0 },
        custom: [] as Array<{ name: string; amount: number }>,
        rounding: 0,
        total: 0,
        cash: 0,
        change: 0
      };
    }

    let subtotal = 0;

    previewItems.forEach((item) => {
      let itemTotal = item.price;
      if (config.showModifiers && item.modifiers?.length) {
        item.modifiers.forEach((m) => (itemTotal += (m.price || 0) * (m.qty || 1)));
      }
      subtotal += itemTotal * item.qty;
    });

    const servicePct = currentFees?.service?.enabled ? currentFees.service.value : 0;
    const taxPct = currentFees?.tax?.enabled ? currentFees.tax.value : 0;

    const serviceAmt = (servicePct / 100) * subtotal;
    const taxAmt = (taxPct / 100) * (subtotal + serviceAmt);

    let customFeesTotal = 0;
    const custom = (currentFees?.custom || []).map((fee: any) => {
      const amount = fee.type === 'percent' ? (Number(fee.value || 0) / 100) * subtotal : Number(fee.value || 0);
      customFeesTotal += amount;
      return { name: fee.name || 'Custom Fee', amount };
    });

    let total = subtotal + serviceAmt + taxAmt + customFeesTotal;

    let rounding = 0;
    if (config.showRounding) {
      const rawTotal = total;
      total = Math.ceil(total / 100) * 100;
      rounding = total - rawTotal;
    }

    const cash = Math.ceil(total / 50000) * 50000;
    const change = cash - total;

    return {
      subtotal,
      service: { pct: servicePct, amount: serviceAmt },
      tax: { pct: taxPct, amount: taxAmt },
      custom,
      rounding,
      total,
      cash,
      change
    };
  }, [menuNotReady, previewItems, config.showModifiers, config.showRounding, currentFees, config.showTaxSummary]);

  // handlers
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setConfig((prev) => ({ ...prev, [name]: value } as ReceiptConfig));
  };

  const handleToggle = (name: keyof ReceiptConfig) => {
    setConfig((prev) => ({ ...prev, [name]: !(prev as any)[name] } as ReceiptConfig));
  };

  const handleSave = async () => {
    if (!activeBusiness) return;

    const payload: ReceiptConfig = {
      ...config,
      businessId: activeBusiness.id
    };

    if (payload.id) {
      await updateConfig(payload.id, payload);
    } else {
      const { id, ...rest } = payload as any;
      await createConfig(rest);
    }

    alert('Pengaturan Disimpan!');
  };

  const handleBrandUpdate = async (id: string, field: keyof Brand, value: string) => {
    await updateBrand(id, { [field]: value } as Partial<Brand>);
  };

  const handleWifiUpdate = async (outletId: string, field: keyof WifiSetting, value: string) => {
    if (field === 'ssid') await updateOutlet(outletId, { wifiSsid: value } as any);
    if (field === 'pass') await updateOutlet(outletId, { wifiPass: value } as any);
  };

  const ConfigToggle = ({ label, name, subLabel }: { label: string; name: keyof ReceiptConfig; subLabel?: string }) => (
    <div className="flex items-center justify-between py-2.5 border-b border-gray-50 last:border-0">
      <div className="pr-4">
        <span className="text-sm font-medium text-gray-700 block">{label}</span>
        {subLabel && <span className="text-xs text-gray-400 block mt-0.5">{subLabel}</span>}
      </div>
      <button
        type="button"
        onClick={() => handleToggle(name)}
        className={cls(
          'relative inline-flex h-5 w-9 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none',
          (config as any)[name] ? 'bg-indigo-600' : 'bg-gray-200'
        )}
      >
        <span
          className={cls(
            'pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out',
            (config as any)[name] ? 'translate-x-4' : 'translate-x-0'
          )}
        />
      </button>
    </div>
  );

  const ctxMessage = useMemo(() => {
    if (outletNotReady) return '[Harap atur outlet terlebih dahulu]';
    if (brandNotReady) return '[Harap atur brand terlebih dahulu]';
    return '';
  }, [outletNotReady, brandNotReady]);

  // ---- Dropdown options (Preview Context) ----
  const outletOptions: DropdownOption[] = useMemo(() => {
    if (outletNotReady) return [{ value: '', label: '[Harap atur outlet terlebih dahulu]' }];
    return businessOutlets.map((o) => ({ value: o.id, label: o.name }));
  }, [outletNotReady, businessOutlets]);

  const orderTypeOptions: DropdownOption[] = useMemo(() => {
    if (outletNotReady) return [{ value: 'Dine In', label: '[Harap atur outlet terlebih dahulu]' }];
    if (!outletPosConfig || ((outletPosConfig as any)?.orderTypes?.length || 0) === 0) {
      return [{ value: 'Dine In', label: '[Harap atur POS Config terlebih dahulu]' }];
    }
    if (availableOrderTypes.length === 0) return [{ value: 'Dine In', label: 'Dine In' }];
    return availableOrderTypes.map((n) => ({ value: n, label: n }));
  }, [outletNotReady, outletPosConfig, availableOrderTypes]);

  const orderTypeDisabled =
    outletNotReady || !outletPosConfig || (((outletPosConfig as any)?.orderTypes?.length || 0) === 0) || availableOrderTypes.length === 0;

  return (
    <div className="space-y-6 pb-20">
      <BrandListModal
        isOpen={isSocialModalOpen}
        onClose={() => setIsSocialModalOpen(false)}
        brands={businessBrands}
        onUpdate={handleBrandUpdate}
      />

      <WifiListModal
        isOpen={isWifiModalOpen}
        onClose={() => setIsWifiModalOpen(false)}
        outlets={businessOutlets}
        onUpdate={handleWifiUpdate}
      />

      <header className="flex flex-col md:flex-row md:justify-between md:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Pengaturan Struk</h2>
          <p className="text-gray-500">Kustomisasi tampilan struk untuk pelanggan.</p>
        </div>
        <Button onClick={handleSave} className="px-6">
          Simpan Pengaturan
        </Button>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* LEFT */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm">
            <h3 className="text-sm font-bold text-gray-900 mb-4 uppercase tracking-wider text-indigo-600">Header & Info Toko</h3>
            <div className="space-y-1">
              <ConfigToggle label="Tampilkan Logo Brand" name="showLogo" />
              <ConfigToggle label="Nama Outlet" name="showOutletName" />
              <ConfigToggle label="Alamat Outlet" name="showAddress" />
              <div className="pt-3 mt-2 border-t border-gray-100">
                <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Teks Sambutan (Header)</label>
                <input
                  name="headerText"
                  value={config.headerText}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500 text-sm"
                  placeholder="Contoh: Selamat Datang"
                />
              </div>
            </div>
          </div>

          <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm">
            <h3 className="text-sm font-bold text-gray-900 mb-4 uppercase tracking-wider text-indigo-600">Detail Transaksi</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-1">
              <ConfigToggle label="No. Transaksi" name="showTransactionNo" />
              <ConfigToggle label="Tanggal & Waktu" name="showDate" />
              <ConfigToggle label="Nama Kasir" name="showCashier" />
              <ConfigToggle label="Nomor Meja" name="showTable" />
              <ConfigToggle label="Tipe Pesanan" name="showOrderType" subLabel="Dine In / Takeaway / Delivery" />
              <ConfigToggle label="Nama Pelanggan" name="showCustomerName" />
            </div>
          </div>

          <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm">
            <h3 className="text-sm font-bold text-gray-900 mb-4 uppercase tracking-wider text-indigo-600">Produk & Biaya</h3>
            <div className="space-y-1">
              <ConfigToggle label="Tampilkan Grup Opsi" name="showModifiers" subLabel="Contoh: Level Pedas, Extra Topping" />
              <ConfigToggle label="Rincian Pajak & Service" name="showTaxSummary" />
              <ConfigToggle label="Pembulatan Harga (Rounding)" name="showRounding" />
              {menuNotReady ? <div className="mt-3 text-sm text-gray-500 italic">[Harap atur menu terlebih dahulu]</div> : null}
            </div>
          </div>

          <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm">
            <h3 className="text-sm font-bold text-gray-900 mb-4 uppercase tracking-wider text-indigo-600">Footer & Social Media</h3>

            <div className="space-y-4">
              <div className="p-4 bg-gray-50 rounded-lg border border-gray-100">
                <ConfigToggle label="Tampilkan Social Media" name="showSocialMedia" />
                {config.showSocialMedia && (
                  <div className="mt-3 pl-2 animate-fade-in">
                    {brandNotReady ? (
                      <p className="text-xs text-gray-500 mb-2 italic">[Harap atur brand terlebih dahulu]</p>
                    ) : (
                      <p className="text-xs text-gray-500 mb-2">Akun sosial media diambil dari data Brand masing-masing outlet.</p>
                    )}
                    <Button
                      variant="secondary"
                      className="w-full text-xs"
                      onClick={() => setIsSocialModalOpen(true)}
                      disabled={brandNotReady}
                    >
                      Kelola Social Media Brand
                    </Button>
                  </div>
                )}
              </div>

              <div className="p-4 bg-gray-50 rounded-lg border border-gray-100">
                <ConfigToggle label="Tampilkan Info Wifi" name="showWifi" />
                {config.showWifi && (
                  <div className="mt-3 pl-2 animate-fade-in">
                    {outletNotReady ? (
                      <p className="text-xs text-gray-500 mb-2 italic">[Harap atur outlet terlebih dahulu]</p>
                    ) : (
                      <p className="text-xs text-gray-500 mb-2">SSID & Password diatur spesifik per Outlet.</p>
                    )}
                    <Button
                      variant="secondary"
                      className="w-full text-xs"
                      onClick={() => setIsWifiModalOpen(true)}
                      disabled={outletNotReady}
                    >
                      Kelola Wifi Outlet
                    </Button>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Teks Penutup (Footer)</label>
                <textarea
                  name="footerText"
                  rows={3}
                  value={config.footerText}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500 text-sm"
                  placeholder="Pesan terima kasih..."
                />
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT */}
        <div className="lg:col-span-5 sticky top-6">
          {/* IMPORTANT: give this card high z-index so dropdown clicks are never blocked */}
          <div className="relative z-[150] bg-white p-4 rounded-xl border border-gray-200 shadow-sm mb-6">
            <div className="flex items-center gap-2 mb-3 pb-3 border-b border-gray-100">
              <svg className="w-5 h-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                />
              </svg>
              <h4 className="text-sm font-bold text-gray-700">Preview Context</h4>
            </div>

            <div className="space-y-3">
              <Dropdown
                label="Outlet (Cek Wifi & Brand)"
                value={selectedOutletId}
                onChange={(v) => setSelectedOutletId(v)}
                options={outletOptions}
                disabled={outletNotReady}
                placeholder="[Pilih outlet]"
              />

              <div className="grid grid-cols-2 gap-3">
                <Dropdown
                  label="Tipe Pesanan"
                  value={selectedOrderType}
                  onChange={(v) => setSelectedOrderType(v)}
                  options={orderTypeOptions}
                  disabled={orderTypeDisabled}
                  placeholder="[Pilih tipe]"
                />

                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Kertas</label>
                  <select
                    name="printerWidth"
                    value={config.printerWidth}
                    onChange={handleChange}
                    className="w-full text-sm border-gray-300 rounded-lg p-2 bg-gray-50"
                  >
                    <option value="80mm">80mm</option>
                    <option value="58mm">58mm</option>
                  </select>
                </div>
              </div>
            </div>
          </div>

          {/* Receipt preview (keep lower z-index so it never blocks dropdown menu) */}
          <div className="relative z-[10] flex justify-center bg-gray-100 p-6 rounded-xl border border-gray-200 inner-shadow-sm min-h-[600px]">
            <div
              className={cls(
                'bg-white shadow-xl p-5 text-gray-800 leading-tight relative transition-all duration-300 font-mono text-xs h-fit',
                config.printerWidth === '58mm' ? 'w-[260px]' : 'w-[340px]'
              )}
            >
              <div
                className="absolute -top-1.5 left-0 w-full h-3 bg-white"
                style={{
                  clipPath:
                    'polygon(0% 100%, 5% 0%, 10% 100%, 15% 0%, 20% 100%, 25% 0%, 30% 100%, 35% 0%, 40% 100%, 45% 0%, 50% 100%, 55% 0%, 60% 100%, 65% 0%, 70% 100%, 75% 0%, 80% 100%, 85% 0%, 90% 100%, 95% 0%, 100% 100%)'
                }}
              />

              {/* HEADER */}
              <div className="text-center space-y-1 mb-4 mt-2">
                {config.showLogo && (
                  <div className="w-12 h-12 bg-gray-900 rounded-full mx-auto flex items-center justify-center text-white font-bold text-xl mb-3 overflow-hidden">
                    {(currentBrand as any)?.logo ? (
                      <img src={(currentBrand as any).logo} className="w-full h-full object-cover rounded-full" />
                    ) : (
                      (currentBrand as any)?.code || 'O'
                    )}
                  </div>
                )}

                <h3 className="font-bold text-base uppercase tracking-wide">
                  {brandNotReady ? '[Harap atur brand terlebih dahulu]' : (currentBrand as any)?.name || 'Brand Name'}
                </h3>

                {config.showOutletName && (
                  <p className="font-bold">{outletNotReady ? '[Harap atur outlet terlebih dahulu]' : (selectedOutlet as any)?.name || 'Outlet Name'}</p>
                )}

                {config.showAddress && (
                  <p className="text-[10px] text-gray-600 px-4">{outletNotReady ? '' : (selectedOutlet as any)?.address || 'Alamat outlet belum diisi'}</p>
                )}

                {config.headerText && <p className="pt-2 italic text-[10px] text-gray-500">"{config.headerText}"</p>}
              </div>

              <div className="border-b border-dashed border-gray-300 my-3"></div>

              {/* TRANSACTION INFO */}
              <div className="space-y-1.5 text-[10px] text-gray-600">
                {(outletNotReady || brandNotReady) && ctxMessage ? <div className="text-center text-gray-400 italic py-2">{ctxMessage}</div> : null}

                {config.showTransactionNo && (
                  <div className="flex justify-between">
                    <span>No. Transaksi</span>
                    <span>#TRX-99881</span>
                  </div>
                )}
                {config.showDate && (
                  <div className="flex justify-between">
                    <span>Waktu</span>
                    <span>{new Date().toLocaleString('id-ID', { dateStyle: 'short', timeStyle: 'short' })}</span>
                  </div>
                )}
                {config.showCashier && (
                  <div className="flex justify-between">
                    <span>Kasir</span>
                    <span>Budi Santoso</span>
                  </div>
                )}
                {config.showCustomerName && (
                  <div className="flex justify-between">
                    <span>Pelanggan</span>
                    <span>Pak Andi</span>
                  </div>
                )}

                <div className="flex justify-between mt-1 items-center">
                  {config.showTable ? (
                    <span>
                      Meja: <strong>5</strong>
                    </span>
                  ) : (
                    <span></span>
                  )}
                  {config.showOrderType && <span className="font-bold uppercase bg-gray-100 px-1.5 py-0.5 rounded text-[9px]">{selectedOrderType}</span>}
                </div>
              </div>

              <div className="border-b border-dashed border-gray-300 my-3"></div>

              {/* ITEMS */}
              <div className="space-y-2 mb-3">
                {menuNotReady ? (
                  <div className="text-center text-gray-400 py-4 italic">[Harap atur menu terlebih dahulu]</div>
                ) : (
                  previewItems.map((item, idx) => (
                    <div key={idx}>
                      <div className="flex justify-between font-medium text-gray-900">
                        <span>
                          {item.qty}x {item.name}
                        </span>
                        <span>{(item.price * item.qty).toLocaleString('id-ID')}</span>
                      </div>

                      {config.showModifiers && item.modifiers.length > 0 && (
                        <div className="pl-4 text-[10px] text-gray-500 mt-0.5">
                          {item.modifiers.map((mod, mIdx) => (
                            <div key={mIdx} className="flex justify-between">
                              <span>
                                + {(mod.qty || 1) > 1 ? `${mod.qty}x ` : ''}
                                {mod.name}
                              </span>
                              {mod.price > 0 ? <span>{(mod.price * (mod.qty || 1)).toLocaleString('id-ID')}</span> : <span></span>}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>

              <div className="border-b border-dashed border-gray-300 my-3"></div>

              {/* TOTALS */}
              <div className="space-y-1.5 text-[11px]">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span>{calculation.subtotal.toLocaleString('id-ID')}</span>
                </div>

                {config.showTaxSummary && !menuNotReady && (
                  <>
                    {calculation.service.amount > 0 && (
                      <div className="flex justify-between text-gray-600">
                        <span>Service ({calculation.service.pct}%)</span>
                        <span>{calculation.service.amount.toLocaleString('id-ID')}</span>
                      </div>
                    )}
                    {calculation.tax.amount > 0 && (
                      <div className="flex justify-between text-gray-600">
                        <span>Tax ({calculation.tax.pct}%)</span>
                        <span>{calculation.tax.amount.toLocaleString('id-ID')}</span>
                      </div>
                    )}
                  </>
                )}

                {!menuNotReady &&
                  calculation.custom.map((fee, idx) => (
                    <div key={idx} className="flex justify-between text-gray-600">
                      <span>{fee.name}</span>
                      <span>{fee.amount.toLocaleString('id-ID')}</span>
                    </div>
                  ))}

                {config.showRounding && !menuNotReady && calculation.rounding !== 0 && (
                  <div className="flex justify-between text-gray-600 italic">
                    <span>Rounding</span>
                    <span>{calculation.rounding.toLocaleString('id-ID')}</span>
                  </div>
                )}

                <div className="border-b border-dashed border-gray-300 my-2"></div>

                <div className="flex justify-between text-sm font-bold pt-1">
                  <span>TOTAL</span>
                  <span>Rp {calculation.total.toLocaleString('id-ID')}</span>
                </div>

                {!menuNotReady && (
                  <>
                    <div className="flex justify-between text-gray-600 mt-2">
                      <span>Tunai</span>
                      <span>{calculation.cash.toLocaleString('id-ID')}</span>
                    </div>
                    <div className="flex justify-between text-gray-600">
                      <span>Kembali</span>
                      <span>{calculation.change.toLocaleString('id-ID')}</span>
                    </div>
                  </>
                )}
              </div>

              <div className="border-b border-dashed border-gray-300 my-4"></div>

              {/* FOOTER */}
              <div className="text-center space-y-3">
                {config.showSocialMedia ? (
                  brandNotReady ? (
                    <div className="text-[9px] text-gray-400 italic">[Harap atur brand terlebih dahulu]</div>
                  ) : currentBrand ? (
                    <div className="text-[9px] text-gray-500 space-y-0.5">
                      {(currentBrand as any).instagram ? <p>IG: {(currentBrand as any).instagram}</p> : null}
                      {(currentBrand as any).tiktok ? <p>TikTok: {(currentBrand as any).tiktok}</p> : null}
                      {(currentBrand as any).website ? <p>{(currentBrand as any).website}</p> : null}
                      {!(currentBrand as any).instagram && !(currentBrand as any).tiktok && !(currentBrand as any).website ? (
                        <p className="italic text-gray-400">[Social media belum diisi]</p>
                      ) : null}
                    </div>
                  ) : null
                ) : null}

                {config.showWifi ? (
                  outletNotReady ? (
                    <div className="text-[9px] text-gray-400 italic">[Harap atur outlet terlebih dahulu]</div>
                  ) : (
                    (() => {
                      const ssid = ((selectedOutlet as any)?.wifiSsid as string) || '';
                      const pass = ((selectedOutlet as any)?.wifiPass as string) || '';
                      if (!ssid && !pass) return <div className="text-[9px] text-gray-400 italic">[Wifi belum diatur untuk outlet ini]</div>;
                      return (
                        <div className="text-[10px] border border-gray-300 rounded p-1 inline-block px-3">
                          <p className="font-bold text-gray-700">WIFI FREE</p>
                          <p>SSID: {ssid || '-'}</p>
                          <p>Pass: {pass || '-'}</p>
                        </div>
                      );
                    })()
                  )
                ) : null}

                <p className="whitespace-pre-wrap">{config.footerText}</p>
                <p className="text-[9px] text-gray-300 mt-2">Powered by Orderin</p>
              </div>

              <div
                className="absolute -bottom-1.5 left-0 w-full h-3 bg-white"
                style={{
                  clipPath:
                    'polygon(0% 0%, 5% 100%, 10% 0%, 15% 100%, 20% 0%, 25% 100%, 30% 0%, 35% 100%, 40% 0%, 45% 100%, 50% 0%, 55% 100%, 60% 0%, 65% 100%, 70% 0%, 75% 100%, 80% 0%, 85% 100%, 90% 0%, 95% 100%, 100% 0%)'
                }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
