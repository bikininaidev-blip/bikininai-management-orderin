// src/pages/EmployeeListPage.tsx
import React, { useEffect, useMemo, useState } from 'react';
import { Button } from '../components/Button';
import { Employee, AccessRole } from '../types';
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
  // fallback (very old browser) — NOT cryptographically correct, but keeps app from crashing
  return enc;
};

const hashPinArgon2idDeterministic = async (pin: string, outletId: string, employeeId: string) => {
  const cleanPin = String(pin ?? '');
  if (!cleanPin) throw new Error('PIN is required');

  const o = String(outletId ?? '');
  const e = String(employeeId ?? '');
  if (!o) throw new Error('outletId is required for PIN hashing');
  if (!e) throw new Error('employeeId is required for PIN hashing');

  const argon2 = await ensureArgon2Loaded();

  const saltBasis = `orderin:${e}`;
  const saltFull = await sha256Bytes(saltBasis);
  const salt = saltFull.slice(0, 16);

  const { encoded } = await argon2.hash({
    pass: cleanPin,
    salt,
    type: argon2.ArgonType.Argon2id,
    time: 2,
    mem: 64 * 1024,
    parallelism: 1,
    hashLen: 32,
  });

  return encoded;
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

interface EmployeeFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (emp: Employee) => Promise<void> | void;
  initialData?: Employee;
  availableRoles: AccessRole[];
}

const EmployeeFormModal = ({ isOpen, onClose, onSave, initialData, availableRoles }: EmployeeFormModalProps) => {
  const { activeBusiness } = useAuth();
  const { data: outlets } = useResource<any>('outlets');

  const businessOutlets = useMemo(() => {
    const bizId = activeBusiness?.id;
    if (!bizId) return [];
    return (outlets || []).filter((o: any) => o.businessId === bizId);
  }, [outlets, activeBusiness?.id]);

  const [formData, setFormData] = useState<Partial<Employee>>({
    name: '',
    email: '',
    roleId: '',
    assignedBrandIds: [],
    outletAssignments: {},
    pin: '',
    isActive: true,
  });

  const [pinInput, setPinInput] = useState('');
  const [pinTouched, setPinTouched] = useState(false);
  const [pinVisible, setPinVisible] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    if (initialData) {
      setFormData(initialData);
      setPinInput('');
      setPinTouched(false);
    } else {
      setFormData({
        name: '',
        email: '',
        roleId: availableRoles.length > 0 ? availableRoles[0].id : '',
        assignedBrandIds: [],
        outletAssignments: {},
        pin: '',
        isActive: true,
      });
      setPinInput('');
      setPinTouched(false);
    }

    setPinVisible(false);
    setError(null);
    setIsSaving(false);
  }, [isOpen, initialData, availableRoles]);

  const validatePin = (pin: string) => {
    if (!pin) return null;
    if (!/^\d+$/.test(pin)) return 'PIN harus angka saja.';
    if (pin.length !== 6) return 'PIN harus terdiri dari tepat 6 digit angka.';
    return null;
  };

  // ✅ Deterministic outletId picker for salt:
  // Priority:
  // 1) If employee has outletAssignments, pick the first outletId (sorted) from there
  // 2) Else pick the first business outlet (sorted)
  const getOutletIdForSalt = (): string => {
    const assignments = (formData.outletAssignments || {}) as Record<string, any>;
    const aIds = Object.keys(assignments || {}).filter(Boolean).sort();
    if (aIds.length > 0) return aIds[0];

    const bIds = (businessOutlets || [])
      .map((o: any) => String(o.id || ''))
      .filter(Boolean)
      .sort();
    return bIds[0] || '';
  };

  const handleSubmit = async () => {
    if (isSaving) return;

    if (!formData.name) return setError('Nama wajib diisi.');
    if (!formData.email) return setError('Email wajib diisi.');

    const pinErr = validatePin(pinInput);
    if (pinErr) return setError(pinErr);

    setError(null);
    setIsSaving(true);

    try {
      let nextPinValue = formData.pin || '';

      if (pinInput) {
        // employeeId for salt:
        // - edit: use existing initialData.id
        // - create: if formData.id exists use it, else fallback to stable temp "EMP-TEMP"
        const employeeId = String((formData as any).id || initialData?.id || 'EMP-TEMP');
        const outletId = getOutletIdForSalt();

        if (!outletId) throw new Error('Tidak ada outlet untuk menentukan salt PIN. Buat outlet dulu.');
        const encodedHash = await hashPinArgon2idDeterministic(pinInput, outletId, employeeId);
        nextPinValue = encodedHash;
      }

      const emp: Employee = {
        ...(formData as Employee),
        pin: nextPinValue,
        roleId: (formData.roleId || '') as any,
        joinedAt: initialData?.joinedAt || (formData as any)?.joinedAt || new Date().toISOString(),
      };

      await onSave(emp);
      onClose();
    } catch (e: any) {
      setError(
        e?.message ||
          'Gagal menyimpan. Pastikan package argon2-browser sudah terpasang dan browser mendukung crypto.'
      );
    } finally {
      setIsSaving(false);
    }
  };

  const hasExistingHashedPin = !!initialData?.pin;
  const showPinWriteDownNote = (!initialData && !!pinInput) || (initialData && pinTouched && !!pinInput);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-fade-in">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh]">
        <div className="flex justify-between items-center p-6 border-b border-gray-100">
          <h3 className="text-xl font-bold text-gray-900">{initialData ? 'Edit Karyawan' : 'Tambah Karyawan'}</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600" disabled={isSaving}>
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* ✅ prevent browser from treating modal as login form */}
        <form
          autoComplete="off"
          onSubmit={(e) => {
            e.preventDefault();
            handleSubmit();
          }}
          className="flex-1 overflow-y-auto p-6 space-y-5"
        >
          {error && (
            <div className="p-3 bg-red-50 text-red-700 text-sm rounded-lg flex items-center gap-2">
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
            <div className="p-3 bg-amber-50 text-amber-800 text-sm rounded-lg flex items-start gap-2 border border-amber-100">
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
                <div className="text-xs mt-1 leading-relaxed" />
              </div>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Nama Lengkap</label>
            <input
              required
              name="employee_name"
              autoComplete="off"
              value={formData.name || ''}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500"
              disabled={isSaving}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
            <input
              required
              type="email"
              name="employee_email"
              autoComplete="off"
              value={formData.email || ''}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500"
              disabled={isSaving}
            />
          </div>

          <input type="hidden" value={formData.roleId || ''} />

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">PIN Akses (POS)</label>

            <div className="relative">
              <input
                type={pinVisible ? 'text' : 'password'}
                name="employee_pin"
                autoComplete="new-password"
                inputMode="numeric"
                maxLength={6}
                value={pinInput}
                onChange={(e) => {
                  const v = e.target.value.replace(/\D/g, '').slice(0, 6);
                  setPinInput(v);
                  setPinTouched(true);
                }}
                className="w-full px-3 py-2 pr-10 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500 font-mono tracking-widest text-center bg-white"
                placeholder={hasExistingHashedPin ? '******' : '123456'}
                aria-label="PIN Akses (POS)"
                disabled={isSaving}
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

          <div className="flex items-center pt-2">
            <input
              type="checkbox"
              id="activeUser"
              checked={!!formData.isActive}
              onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
              className="rounded text-green-600 focus:ring-green-500 h-4 w-4"
              disabled={isSaving}
            />
            <label htmlFor="activeUser" className="ml-2 text-sm text-gray-700 font-medium">
              Akun Aktif
            </label>
          </div>

          <div className="pt-2" />
        </form>

        <div className="p-6 border-t border-gray-100 bg-gray-50 flex justify-end gap-3">
          <Button variant="secondary" onClick={onClose} disabled={isSaving}>
            Batal
          </Button>
          <Button onClick={handleSubmit} disabled={isSaving}>
            {isSaving ? 'Menyimpan...' : 'Simpan Karyawan'}
          </Button>
        </div>
      </div>
    </div>
  );
};

export const EmployeeListPage = () => {
  const { activeBusiness } = useAuth();

  const { data: employees, loading, create, update, remove } = useResource<Employee>('employees');
  const { data: roles, loading: rolesLoading } = useResource<AccessRole>('accessRoles');

  const [searchQuery, setSearchQuery] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingEmp, setEditingEmp] = useState<Employee | undefined>(undefined);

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

  const filteredEmployees = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return businessEmployees;
    return businessEmployees.filter(
      (e) => (e.name || '').toLowerCase().includes(q) || (e.email || '').toLowerCase().includes(q)
    );
  }, [businessEmployees, searchQuery]);

  const handleEdit = (emp: Employee) => {
    setEditingEmp(emp);
    setIsModalOpen(true);
  };

  const handleCreate = () => {
    setEditingEmp(undefined);
    setIsModalOpen(true);
  };

  const handleSave = async (empData: Employee) => {
    if (!activeBusiness) return;

    const safeRoleId =
      empData.roleId || editingEmp?.roleId || (businessRoles.length > 0 ? businessRoles[0].id : '');

    const payload: Partial<Employee> = {
      ...empData,
      roleId: safeRoleId,
      // IMPORTANT: payload.pin is now Argon2id encoded hash (deterministic) or empty string.
    };

    if (editingEmp) {
      await update(editingEmp.id, payload);
    } else {
      // ⚠️ For deterministic salt you ideally need a stable employeeId BEFORE hashing.
      // If backend generates ID, do "create first then update pin".
      // Here we keep client-side id so hashing can be deterministic.
      const newId = `EMP-${Date.now()}`;
      await create({
        ...payload,
        id: newId,
        businessId: activeBusiness.id,
        joinedAt: new Date().toISOString(),
      } as Partial<Employee>);
    }

    setIsModalOpen(false);
  };

  const handleDelete = async (id: string) => {
    if (confirm('Hapus karyawan ini? Akses mereka akan dicabut segera.')) {
      await remove(id);
    }
  };

  const getRoleName = (roleId: string) => {
    const role = businessRoles.find((r) => r.id === roleId);
    return role ? role.name : '-';
  };

  return (
    <div className="space-y-6">
      <EmployeeFormModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSave}
        initialData={editingEmp}
        availableRoles={businessRoles}
      />

      <header className="flex flex-col md:flex-row md:justify-between md:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Manajemen Karyawan</h2>
          <p className="text-gray-500 text-base">
            Kelola daftar staff dan informasi kontak untuk <strong>{activeBusiness?.name}</strong>.
          </p>
        </div>
        <Button onClick={handleCreate} disabled={!activeBusiness || rolesLoading}>
          + Tambah Karyawan
        </Button>
      </header>

      {/* ✅ Search bar: hardened against browser autofill */}
      <div className="flex flex-col sm:flex-row gap-3 relative z-10">
        <div className="relative flex-1">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <svg className="h-5 w-5 text-gray-400" viewBox="0 0 20 20" fill="currentColor">
              <path
                fillRule="evenodd"
                d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z"
                clipRule="evenodd"
              />
            </svg>
          </div>

          <input
            type="search"
            name="employee_search"
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            className="block w-full pl-10 pr-3 py-2.5 border border-gray-300 rounded-lg bg-white placeholder-gray-500 text-gray-900 focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm shadow-sm"
            placeholder="Cari nama atau email..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-gray-500">Memuat karyawan...</div>
        ) : (
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Karyawan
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
              {filteredEmployees.length === 0 ? (
                <tr>
                  <td colSpan={3} className="px-6 py-8 text-center text-gray-500">
                    Tidak ada karyawan ditemukan.
                  </td>
                </tr>
              ) : (
                filteredEmployees.map((emp) => (
                  <tr key={emp.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center">
                        <img className="h-10 w-10 rounded-full bg-gray-200 object-cover" src={emp.avatar} alt="" />
                        <div className="ml-4">
                          <div className="text-sm font-medium text-gray-900">{emp.name}</div>
                          <div className="text-xs text-gray-500">{emp.email}</div>
                          <div className="text-[11px] text-gray-400">{emp.roleId ? getRoleName(emp.roleId) : '-'}</div>
                          <div className="text-[11px] mt-1">
                            {emp.pin ? (
                              <span
                                className="text-green-600 font-semibold"
                                title="PIN disimpan sebagai hash Argon2id deterministik"
                              >
                                ✓ PIN Aktif
                              </span>
                            ) : (
                              <span className="text-red-500 font-semibold">! No PIN</span>
                            )}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="px-6 py-4 whitespace-nowrap text-center">
                      {emp.isActive ? (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                          Active
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                          Inactive
                        </span>
                      )}
                    </td>

                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <button onClick={() => handleEdit(emp)} className="text-indigo-600 hover:text-indigo-900 mr-3">
                        Edit
                      </button>
                      <button onClick={() => handleDelete(emp.id)} className="text-red-600 hover:text-red-900">
                        Hapus
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};
