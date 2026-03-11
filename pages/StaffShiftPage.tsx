// src/pages/StaffShiftPage.tsx
import React, { useEffect, useMemo, useState } from 'react';
import { Button } from '../components/Button';
import { Employee, OutletPermission, AccessRole, Outlet } from '../types';
import { useAuth } from '../context/AuthContext';
import { useResource } from '../hooks/useResource';

// ------------------------------------------------------------
// ✅ Deterministic Argon2id hashing (client-side)
// Salt basis: `orderin:${outletId}:${employeeId}`
// Steps:
// 1) SHA-256(salt_basis) -> bytes
// 2) take first 16 bytes as argon2 salt
// 3) argon2id -> store encoded string into employee.pin
// ------------------------------------------------------------
// NOTE: requires: `npm i argon2-browser`
// Uses Vite-stable loader: `argon2-bundled.min.js?url` => inject script => window.argon2

type Argon2Global = {
  hash: (opts: {
    pass: string;
    salt: Uint8Array;
    time?: number;
    mem?: number;
    parallelism?: number;
    hashLen?: number;
    type?: number;
  }) => Promise<{ encoded: string; hashHex?: string }>;
  ArgonType: { Argon2id: number };
};

declare global {
  interface Window {
    argon2?: Argon2Global;
    __argon2_script_loaded__?: boolean;
    __argon2_script_loading_promise__?: Promise<void>;
  }
}

async function ensureArgon2Loaded(): Promise<Argon2Global> {
  if (typeof window === 'undefined') throw new Error('Argon2 hanya bisa dipakai di browser.');
  if (window.argon2) return window.argon2;

  if (!window.__argon2_script_loading_promise__) {
    window.__argon2_script_loading_promise__ = (async () => {
      const urlMod = (await import('argon2-browser/dist/argon2-bundled.min.js?url' as any)) as { default: string };
      const src = urlMod?.default;
      if (!src) throw new Error('Gagal memuat URL argon2-bundled.');

      await new Promise<void>((resolve, reject) => {
        if (window.__argon2_script_loaded__) return resolve();

        const existing = document.querySelector<HTMLScriptElement>('script[data-argon2="bundled"]');
        if (existing) {
          existing.addEventListener('load', () => resolve());
          existing.addEventListener('error', () => reject(new Error('Gagal load script argon2 (existing).')));
          return;
        }

        const s = document.createElement('script');
        s.src = src;
        s.async = true;
        s.defer = true;
        s.setAttribute('data-argon2', 'bundled');
        s.onload = () => {
          window.__argon2_script_loaded__ = true;
          resolve();
        };
        s.onerror = () => reject(new Error('Gagal load script argon2 (network/build).'));
        document.head.appendChild(s);
      });

      if (!window.argon2) throw new Error('argon2 global tidak tersedia setelah script load.');
    })();
  }

  await window.__argon2_script_loading_promise__;
  if (!window.argon2) throw new Error('argon2 global tidak tersedia.');
  return window.argon2;
}

const sha256Bytes = async (input: string): Promise<Uint8Array> => {
  const enc = new TextEncoder().encode(input);
  if (globalThis.crypto?.subtle?.digest) {
    const buf = await globalThis.crypto.subtle.digest('SHA-256', enc);
    return new Uint8Array(buf);
  }
  // very old browser fallback (not recommended)
  return enc;
};

const hashPinArgon2idDeterministic = async (pin: string, outletId: string, employeeId: string) => {
  const cleanPin = String(pin ?? '');
  if (!cleanPin) throw new Error('PIN is required');

  const o = String(outletId ?? '');
  const e = String(employeeId ?? '');
  if (!o) throw new Error('outletId is required for PIN hashing');
  if (!e) throw new Error('employeeId is required for PIN hashing');

  const params = {
    timeCost: 2,
    memoryCost: 64 * 1024, // KiB (64 MiB)
    parallelism: 1,
    hashLen: 32,
  };

  const argon2 = await ensureArgon2Loaded();

  const salt_basis = `orderin:${e}`;
  const saltFull = await sha256Bytes(salt_basis);
  const salt = saltFull.slice(0, 16);

  const { encoded } = await argon2.hash({
    pass: cleanPin,
    salt,
    type: argon2.ArgonType.Argon2id,
    time: params.timeCost,
    mem: params.memoryCost,
    parallelism: params.parallelism,
    hashLen: params.hashLen,
  });

  return encoded; // store encoded argon2 string
};

// --- Small Icons ---
const EyeIcon = ({ className = 'w-5 h-5' }: { className?: string }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M2.458 12C3.732 7.943 7.523 5 12 5c4.477 0 8.268 2.943 9.542 7-1.274 4.057-5.065 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
    />
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
  </svg>
);

const EyeOffIcon = ({ className = 'w-5 h-5' }: { className?: string }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M13.875 18.825A10.05 10.05 0 0112 19c-4.477 0-8.268-2.943-9.542-7a9.956 9.956 0 012.1-3.592M6.223 6.223A9.956 9.956 0 0112 5c4.477 0 8.268 2.943 9.542 7a9.97 9.97 0 01-4.043 5.257M15 12a3 3 0 00-4.243-2.757M9 12a3 3 0 004.243 2.757"
    />
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3l18 18" />
  </svg>
);

// --- Components ---
const StaffFormModal = ({
  isOpen,
  onClose,
  onSave,
  initialData,
  availableRoles,
  businessOutlets,
}: {
  isOpen: boolean;
  onClose: () => void;
  onSave: (e: Employee) => void;
  initialData?: Employee | null;
  availableRoles: AccessRole[];
  businessOutlets: Outlet[];
}) => {
  const [formData, setFormData] = useState<Partial<Employee>>({
    id: '',
    name: '',
    email: '',
    roleId: '',
    outletAssignments: {},
    pin: '',
  });

  // PIN input is kept separately
  const [pinInput, setPinInput] = useState('');
  const [pinTouched, setPinTouched] = useState(false);
  const [pinVisible, setPinVisible] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [outletSearch, setOutletSearch] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    if (initialData) {
      setFormData(initialData);
      setPinInput('');
      setPinTouched(false);
    } else {
      setFormData({
        id: `EMP-${Math.floor(1000 + Math.random() * 9000)}`,
        name: '',
        email: '',
        roleId: '',
        outletAssignments: {},
        pin: '',
        isActive: true,
      } as any);
      setPinInput('');
      setPinTouched(false);
    }

    setPinVisible(false);
    setError(null);
    setOutletSearch('');
    setIsSaving(false);
  }, [isOpen, initialData]);

  const hasOutlets = (businessOutlets?.length || 0) > 0;

  const filteredOutlets = useMemo(() => {
    if (!hasOutlets) return [];
    const q = outletSearch.trim().toLowerCase();
    if (!q) return businessOutlets;

    return (businessOutlets || []).filter((outlet) => {
      const name = (outlet.name || '').toLowerCase();
      const addr = (outlet.address || '').toLowerCase();
      return name.includes(q) || addr.includes(q);
    });
  }, [businessOutlets, outletSearch, hasOutlets]);

  if (!isOpen) return null;

  const toggleOutlet = (outletId: string) => {
    const assignments = { ...(formData.outletAssignments || {}) } as any;
    if (assignments[outletId]) {
      delete assignments[outletId];
    } else {
      assignments[outletId] = { cashier: true, stock: false, void: false };
    }
    setFormData({ ...formData, outletAssignments: assignments });
  };

  const togglePermission = (outletId: string, perm: keyof OutletPermission) => {
    const assignments = { ...(formData.outletAssignments || {}) } as any;
    if (assignments[outletId]) {
      assignments[outletId] = { ...assignments[outletId], [perm]: !assignments[outletId][perm] };
      setFormData({ ...formData, outletAssignments: assignments });
    }
  };

  const validatePin = (pin: string) => {
    if (!pin) return null;
    if (!/^\d+$/.test(pin)) return 'PIN harus angka saja.';
    if (pin.length !== 6) return 'PIN harus terdiri dari tepat 6 digit angka.';
    return null;
  };

  // ✅ choose deterministic outletId for salt:
  // - use FIRST assigned outlet (sorted) so stable across saves
  // - if user wants PIN but hasn't assigned any outlet yet => block (because outletId is required for deterministic salt)
  const getDeterministicOutletIdForSalt = (): string => {
    const assignments = (formData.outletAssignments || {}) as Record<string, any>;
    const outletIds = Object.keys(assignments || {}).filter(Boolean).sort();
    return outletIds[0] || '';
  };

  const handleSubmit = async () => {
    if (isSaving) return;

    if (!formData.name) {
      setError('Nama wajib diisi.');
      return;
    }

    const pinErr = validatePin(pinInput);
    if (pinErr) {
      setError(pinErr);
      return;
    }

    setError(null);
    setIsSaving(true);

    try {
      let nextPinValue = formData.pin || '';

      if (pinInput) {
        const employeeId = String(formData.id || '');
        const outletIdForSalt = getDeterministicOutletIdForSalt();

        if (!employeeId) throw new Error('Employee ID kosong, tidak bisa hash PIN.');
        if (!outletIdForSalt) {
          throw new Error('Untuk set PIN deterministik, staff harus di-assign minimal 1 outlet terlebih dahulu.');
        }

        const encodedHash = await hashPinArgon2idDeterministic(pinInput, outletIdForSalt, employeeId);
        nextPinValue = encodedHash;
      }

      const emp: Employee = {
        ...(formData as Employee),
        pin: nextPinValue,
        roleId: (formData.roleId || '') as any,
        joinedAt: initialData?.joinedAt || new Date().toISOString(),
      };

      await onSave(emp);
      onClose();
    } catch (e: any) {
      setError(e?.message || 'Gagal menyimpan. Pastikan argon2-browser terpasang dan browser mendukung crypto.');
    } finally {
      setIsSaving(false);
    }
  };

  const hasExistingHashedPin = !!initialData?.pin;

  const showPinWriteDownNote =
    (!initialData && !!pinInput) || (initialData && pinTouched && !!pinInput);

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-fade-in">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-4xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="p-4 border-b border-gray-100 flex justify-between items-center">
          <h3 className="font-bold text-gray-900">{initialData ? 'Edit Data Staff' : 'Tambah Staff Baru'}</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600" disabled={isSaving}>
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="p-6 overflow-y-auto flex-1">
          {error && (
            <div className="p-3 bg-red-50 text-red-700 text-sm rounded-lg flex items-center gap-2 mb-4">
              <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
              {error}
            </div>
          )}

          {showPinWriteDownNote && (
            <div className="p-3 bg-amber-50 text-amber-800 text-sm rounded-lg flex items-start gap-2 mb-4 border border-amber-100">
              <svg className="w-4 h-4 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 9v3m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
              <div>
                <div className="font-semibold">Catatan penting tentang PIN</div>
                <div className="text-xs mt-1 leading-relaxed">
                  {/* PIN akan disimpan dalam bentuk <b>hash Argon2id deterministik</b> (salt: <code>orderin:outletId:employeeId</code>).
                  Setelah disimpan, PIN <b>tidak bisa ditampilkan lagi</b>. Pastikan admin/owner <b>mencatat PIN</b>. */}
                </div>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* LEFT COLUMN */}
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">ID Staff</label>
                <input
                  type="text"
                  className="w-full px-3 py-2 border rounded-lg bg-gray-50 font-mono text-lg font-bold text-gray-800 uppercase tracking-wide"
                  value={formData.id}
                  onChange={(e) => setFormData({ ...formData, id: e.target.value.toUpperCase() })}
                  disabled={isSaving}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nama Lengkap</label>
                <input
                  type="text"
                  className="w-full px-3 py-2 border rounded-lg"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Nama Karyawan"
                  disabled={isSaving}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                  <input
                    type="email"
                    className="w-full px-3 py-2 border rounded-lg"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="email@toko.com"
                    disabled={isSaving}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">PIN Akses</label>
                  <div className="relative">
                    <input
                      type={pinVisible ? 'text' : 'password'}
                      inputMode="numeric"
                      maxLength={6}
                      className="w-full px-3 py-2 pr-10 border rounded-lg font-mono text-center tracking-widest bg-gray-50"
                      placeholder={hasExistingHashedPin ? '******' : '123456'}
                      value={pinInput}
                      onChange={(e) => {
                        const v = e.target.value.replace(/\D/g, '').slice(0, 6);
                        setPinInput(v);
                        setPinTouched(true);
                      }}
                      disabled={isSaving}
                      aria-label="PIN Akses"
                    />

                    <button
                      type="button"
                      className="absolute inset-y-0 right-0 flex items-center pr-3 text-gray-400 hover:text-gray-700"
                      onClick={() => setPinVisible((v) => !v)}
                      disabled={isSaving}
                      aria-label={pinVisible ? 'Sembunyikan PIN' : 'Tampilkan PIN'}
                      title={pinVisible ? 'Sembunyikan PIN' : 'Tampilkan PIN'}
                    >
                      {pinVisible ? <EyeOffIcon /> : <EyeIcon />}
                    </button>
                  </div>

                  {hasExistingHashedPin && !pinInput ? (
                    <p className="text-[10px] text-gray-500 mt-1">
                      PIN sudah tersimpan (tidak bisa ditampilkan). Isi 6 digit untuk <b>mengganti</b> PIN.
                    </p>
                  ) : (
                    <p className="text-[10px] text-gray-500 mt-1">
                      6 digit angka untuk login POS. Disimpan sebagai hash Argon2id deterministik.
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Jabatan / Role (Opsional)</label>
                <select
                  className="w-full px-3 py-2 border rounded-lg bg-white"
                  value={formData.roleId || ''}
                  onChange={(e) => setFormData({ ...formData, roleId: e.target.value })}
                  disabled={isSaving}
                >
                  <option value="">Tanpa Role</option>
                  {availableRoles.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </select>
                <p className="text-[10px] text-gray-500 mt-1">Boleh dikosongkan, nanti bisa diatur kembali.</p>
              </div>
            </div>

            {/* RIGHT COLUMN: OUTLET ASSIGNMENTS */}
            <div className="flex flex-col h-full">
              <label className="block text-sm font-medium text-gray-700 mb-2">Penempatan & Akses Outlet</label>

              {!hasOutlets ? (
                <div className="border border-gray-200 rounded-lg bg-gray-50 p-4 text-sm text-gray-600 flex-1 min-h-[250px] flex items-center justify-center text-center">
                  <div>
                    <div className="font-medium text-gray-800">Silahkan buat outlet terlebih dahulu</div>
                    <div className="text-xs text-gray-500 mt-1">
                      Setelah ada outlet, kamu bisa assign staff ke outlet tertentu.
                    </div>
                  </div>
                </div>
              ) : (
                <>
                  <div className="relative mb-2">
                    <input
                      type="text"
                      className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-indigo-500 focus:border-indigo-500"
                      placeholder="Cari nama outlet..."
                      value={outletSearch}
                      onChange={(e) => setOutletSearch(e.target.value)}
                      disabled={isSaving}
                    />
                  </div>

                  <div className="border border-gray-200 rounded-lg overflow-y-auto flex-1 min-h-[250px] max-h-[350px] bg-gray-50 p-1 space-y-1">
                    {filteredOutlets.length > 0 ? (
                      filteredOutlets.map((outlet) => {
                        const isAssigned = !!(formData.outletAssignments as any)?.[outlet.id];
                        const perms =
                          (formData.outletAssignments as any)?.[outlet.id] || ({
                            cashier: false,
                            stock: false,
                            void: false,
                          } as any);

                        return (
                          <div
                            key={outlet.id}
                            className={`p-3 rounded-lg border transition-all ${
                              isAssigned
                                ? 'bg-white border-indigo-200 shadow-sm'
                                : 'bg-transparent border-transparent hover:bg-gray-100'
                            }`}
                          >
                            <label className="flex items-center gap-3 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={isAssigned}
                                onChange={() => toggleOutlet(outlet.id)}
                                className="rounded text-indigo-600 focus:ring-indigo-500 h-5 w-5 border-gray-300"
                                disabled={isSaving}
                              />
                              <div className="flex-1">
                                <span className={`text-sm font-medium block ${isAssigned ? 'text-indigo-900' : 'text-gray-700'}`}>
                                  {outlet.name}
                                </span>
                                <span className="text-xs text-gray-500">{outlet.address}</span>
                              </div>
                            </label>

                            {isAssigned && (
                              <div className="mt-3 ml-8 grid grid-cols-3 gap-2 pt-2 border-t border-gray-100">
                                <label className="flex items-center gap-2 cursor-pointer">
                                  <input
                                    type="checkbox"
                                    checked={!!perms.cashier}
                                    onChange={() => togglePermission(outlet.id, 'cashier')}
                                    className="rounded text-indigo-600 h-4 w-4"
                                    disabled={isSaving}
                                  />
                                  <span className="text-xs text-gray-700">Akses Kasir</span>
                                </label>
                                <label className="flex items-center gap-2 cursor-pointer">
                                  <input
                                    type="checkbox"
                                    checked={!!perms.stock}
                                    onChange={() => togglePermission(outlet.id, 'stock')}
                                    className="rounded text-indigo-600 h-4 w-4"
                                    disabled={isSaving}
                                  />
                                  <span className="text-xs text-gray-700">Kelola Stok</span>
                                </label>
                                <label className="flex items-center gap-2 cursor-pointer">
                                  <input
                                    type="checkbox"
                                    checked={!!perms.void}
                                    onChange={() => togglePermission(outlet.id, 'void')}
                                    className="rounded text-indigo-600 h-4 w-4"
                                    disabled={isSaving}
                                  />
                                  <span className="text-xs text-gray-700">Void/Refund</span>
                                </label>
                              </div>
                            )}
                          </div>
                        );
                      })
                    ) : (
                      <p className="text-xs text-gray-500 text-center py-4">Outlet tidak ditemukan</p>
                    )}
                  </div>
                  <p className="text-xs text-gray-500 mt-2">
                    Staff hanya bisa login di outlet yang dicentang. PIN deterministik memakai <b>outlet pertama</b> yang di-assign (urut alfabet).
                  </p>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="p-4 border-t border-gray-100 flex justify-end gap-2 bg-gray-50">
          <Button variant="secondary" onClick={onClose} disabled={isSaving}>
            Batal
          </Button>
          <Button onClick={handleSubmit} disabled={isSaving}>
            {isSaving ? 'Menyimpan...' : 'Simpan Data'}
          </Button>
        </div>
      </div>
    </div>
  );
};

export const StaffShiftPage = () => {
  const { activeBusiness } = useAuth();

  const { data: employees, create: createEmployee, update: updateEmployee } = useResource<Employee>('employees');
  const { data: roles } = useResource<AccessRole>('accessRoles');
  const { data: outlets } = useResource<Outlet>('outlets');

  const businessOutlets = useMemo(() => {
    const bizId = activeBusiness?.id;
    if (!bizId) return [];
    return (outlets || []).filter((o) => o.businessId === bizId);
  }, [outlets, activeBusiness?.id]);

  const businessEmployees = useMemo(() => {
    const bizId = activeBusiness?.id;
    if (!bizId) return [];
    return (employees || []).filter((e) => e.businessId === bizId);
  }, [employees, activeBusiness?.id]);

  const businessRoles = useMemo(() => {
    const bizId = activeBusiness?.id;
    if (!bizId) return [];
    return (roles || []).filter((r) => r.businessId === bizId);
  }, [roles, activeBusiness?.id]);

  const [isStaffModalOpen, setIsStaffModalOpen] = useState(false);
  const [selectedStaff, setSelectedStaff] = useState<Employee | null>(null);

  const handleSaveStaff = async (newEmp: Employee) => {
    if (!activeBusiness) return;

    const empData: Employee = {
      ...newEmp,
      businessId: activeBusiness.id,
      roleId: newEmp.roleId || '',
      // IMPORTANT: empData.pin is Argon2 encoded hash (deterministic) or empty string
    };

    if (businessEmployees.find((e) => e.id === empData.id)) {
      await updateEmployee(empData.id, empData);
    } else {
      await createEmployee(empData);
    }
  };

  const handleEditStaff = (emp: Employee) => {
    setSelectedStaff(emp);
    setIsStaffModalOpen(true);
  };

  const handleAddStaff = () => {
    setSelectedStaff(null);
    setIsStaffModalOpen(true);
  };

  const getRoleName = (roleId: string) =>
    businessRoles.find((r) => r.id === roleId)?.name || (roleId ? roleId : 'Tanpa Role');

  const getFirstAssignedOutletName = (assignments?: Record<string, any>) => {
    if (!assignments) return 'Unknown';
    const firstId = Object.keys(assignments).sort()[0];
    return businessOutlets.find((o) => o.id === firstId)?.name || 'Unknown';
  };

  const getAssignedOutletsCount = (assignments?: Record<string, any>) => {
    return assignments ? Object.keys(assignments).length : 0;
  };

  return (
    <div className="space-y-6 pb-20">
      <StaffFormModal
        isOpen={isStaffModalOpen}
        onClose={() => setIsStaffModalOpen(false)}
        onSave={handleSaveStaff}
        initialData={selectedStaff}
        businessOutlets={businessOutlets}
        availableRoles={businessRoles}
      />

      <header className="flex flex-col md:flex-row md:justify-between md:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Daftar Staff</h2>
          <p className="text-gray-500 text-base">
            Kelola daftar karyawan dan akses outlet untuk <strong>{activeBusiness?.name}</strong>.
          </p>
        </div>
        <Button onClick={handleAddStaff}>+ Tambah Staff</Button>
      </header>

      <div className="animate-fade-in space-y-6">
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Info Karyawan
                </th>
                <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                  ID Staff
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Jabatan
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Penempatan
                </th>
                <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Aksi
                </th>
              </tr>
            </thead>

            <tbody className="bg-white divide-y divide-gray-200">
              {businessEmployees.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-gray-500">
                    Belum ada staff terdaftar.
                  </td>
                </tr>
              ) : (
                businessEmployees.map((emp) => {
                  const outletCount = getAssignedOutletsCount(emp.outletAssignments as any);
                  return (
                    <tr key={emp.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4">
                        <div className="flex items-center">
                          <div className="h-10 w-10 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-700 font-bold text-sm mr-3">
                            {emp.name.substring(0, 2).toUpperCase()}
                          </div>
                          <div>
                            <div className="text-sm font-bold text-gray-900">{emp.name}</div>
                            <div className="text-xs text-gray-500">{emp.email}</div>
                          </div>
                        </div>
                      </td>

                      <td className="px-6 py-4 whitespace-nowrap text-center text-sm font-mono font-medium text-gray-600">
                        {emp.id}
                      </td>

                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                          {getRoleName(emp.roleId as any)}
                        </span>
                      </td>

                      <td className="px-6 py-4">
                        <div className="flex flex-wrap gap-1">
                          {outletCount === 0 ? (
                            <span className="text-xs text-red-400 italic">Belum ditempatkan</span>
                          ) : (
                            <>
                              <span className="text-xs bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded border border-indigo-100">
                                {getFirstAssignedOutletName(emp.outletAssignments as any)}
                              </span>
                              {outletCount > 1 && (
                                <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded">
                                  +{outletCount - 1} lainnya
                                </span>
                              )}
                            </>
                          )}
                        </div>
                      </td>

                      <td className="px-6 py-4 whitespace-nowrap text-center">
                        {emp.pin ? (
                          <span className="text-green-600 text-xs font-bold" title="PIN disimpan sebagai hash Argon2id deterministik">
                            ✓ PIN Aktif
                          </span>
                        ) : (
                          <span className="text-red-500 text-xs font-bold">! No PIN</span>
                        )}
                      </td>

                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <button
                          onClick={() => handleEditStaff(emp)}
                          className="text-gray-400 hover:text-indigo-600 flex items-center gap-1 ml-auto"
                        >
                          Edit
                        </button>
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
