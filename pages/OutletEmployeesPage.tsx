import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button } from '../components/Button';
import { Outlet, Employee } from '../types';
import { useResource } from '../hooks/useResource';

// --- Reused Components ---

const Toggle = ({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) => (
  <button
    type="button"
    onClick={() => onChange(!checked)}
    className={`${
      checked ? 'bg-orange-500' : 'bg-gray-200'
    } relative inline-flex h-5 w-9 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none`}
  >
    <span
      className={`${
        checked ? 'translate-x-4' : 'translate-x-0'
      } pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out`}
    />
  </button>
);

const PermissionSelector = ({
  perms,
  onChange,
  disabled
}: {
  perms: { cashier: boolean; stock: boolean; void: boolean };
  onChange: (key: 'cashier' | 'stock' | 'void') => void;
  disabled: boolean;
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    if (isOpen) document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  const activeLabels = [];
  if (perms.cashier) activeLabels.push('Kasir');
  if (perms.stock) activeLabels.push('Stock');
  if (perms.void) activeLabels.push('Void');

  const label = activeLabels.length > 0 ? activeLabels.join(', ') : 'Pilih Akses';

  return (
    <div className="relative w-full" ref={wrapperRef}>
      <button
        onClick={() => !disabled && setIsOpen(!isOpen)}
        disabled={disabled}
        className={`flex items-center justify-between w-full px-3 py-2 rounded-lg border text-sm transition-all ${
          isOpen ? 'border-orange-500 ring-1 ring-orange-500 bg-orange-50/50' : 'border-gray-200 bg-white hover:border-gray-300'
        } ${disabled ? 'opacity-50 cursor-not-allowed bg-gray-50' : ''}`}
      >
        <div className="flex items-center gap-2 overflow-hidden flex-1">
          <svg className={`w-4 h-4 shrink-0 ${activeLabels.length > 0 ? 'text-orange-500' : 'text-gray-400'}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z"
            />
          </svg>
          <span className={`truncate text-xs ${activeLabels.length > 0 ? 'text-gray-900 font-medium' : 'text-gray-500'}`}>{label}</span>
        </div>
        <svg className={`w-4 h-4 text-gray-400 transition-transform shrink-0 ml-2 ${isOpen ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {isOpen && (
        <div className="absolute left-0 top-full mt-1 w-full bg-white rounded-xl shadow-xl border border-gray-100 p-2 z-50 animate-fade-in">
          <div className="text-[10px] uppercase font-bold text-gray-400 mb-1 px-1">Atur Kewenangan</div>
          <div className="space-y-1">
            <label className="flex items-center p-2 hover:bg-orange-50 rounded-lg cursor-pointer transition-colors">
              <div className={`w-4 h-4 rounded border flex items-center justify-center transition-colors ${perms.cashier ? 'bg-orange-500 border-orange-500' : 'bg-white border-gray-300'}`}>
                {perms.cashier && (
                  <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                )}
              </div>
              <input type="checkbox" className="hidden" checked={perms.cashier} onChange={() => onChange('cashier')} />
              <div className="ml-2">
                <span className="block text-xs font-medium text-gray-700">Akses Kasir</span>
              </div>
            </label>

            <label className="flex items-center p-2 hover:bg-orange-50 rounded-lg cursor-pointer transition-colors">
              <div className={`w-4 h-4 rounded border flex items-center justify-center transition-colors ${perms.stock ? 'bg-orange-500 border-orange-500' : 'bg-white border-gray-300'}`}>
                {perms.stock && (
                  <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                )}
              </div>
              <input type="checkbox" className="hidden" checked={perms.stock} onChange={() => onChange('stock')} />
              <div className="ml-2">
                <span className="block text-xs font-medium text-gray-700">Kelola Stok</span>
              </div>
            </label>

            <label className="flex items-center p-2 hover:bg-orange-50 rounded-lg cursor-pointer transition-colors">
              <div className={`w-4 h-4 rounded border flex items-center justify-center transition-colors ${perms.void ? 'bg-orange-500 border-orange-500' : 'bg-white border-gray-300'}`}>
                {perms.void && (
                  <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                )}
              </div>
              <input type="checkbox" className="hidden" checked={perms.void} onChange={() => onChange('void')} />
              <div className="ml-2">
                <span className="block text-xs font-medium text-gray-700">Void Transaksi</span>
              </div>
            </label>
          </div>
        </div>
      )}
    </div>
  );
};

export const OutletEmployeesPage = () => {
  const { channelId, outletId } = useParams();
  const navigate = useNavigate();

  const { data: outlets, loading: outletsLoading } = useResource<Outlet>('outlets', {}, { autoFetch: true });
  const { data: employees, loading: employeesLoading } = useResource<Employee>('employees', {}, { autoFetch: true });

  const [outlet, setOutlet] = useState<Outlet | null>(null);

  const [localEmployees, setLocalEmployees] = useState<Employee[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [newPin, setNewPin] = useState('');

  // Search & Pagination State
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 9; // Grid 3x3 ideal

  // Local state for permissions & status
  const [permissions, setPermissions] = useState<Record<string, { cashier: boolean; stock: boolean; void: boolean }>>({});
  const [employeeStatus, setEmployeeStatus] = useState<Record<string, boolean>>({});

  // State for PIN visibility (Set of IDs)
  const [revealedPinIds, setRevealedPinIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    const foundOutlet = outlets.find((o) => o.id === outletId) || null;
    setOutlet(foundOutlet);

    if (foundOutlet) {
      // Filter employees who are either Global roles or assigned to this specific outlet in outletAssignments
      const staff = employees.filter((e: any) => {
        const hasAssignment = e.outletAssignments && e.outletAssignments[foundOutlet.id];
        const isGlobal = e.roleId === 'ROLE-OWNER' || e.roleId === 'ROLE-GM';
        return Boolean(hasAssignment || isGlobal);
      });

      setLocalEmployees(staff);

      // Initialize permissions and status based on data
      const initialPerms: Record<string, { cashier: boolean; stock: boolean; void: boolean }> = {};
      const initialStatus: Record<string, boolean> = {};

      staff.forEach((s: any) => {
        if (s.roleId === 'ROLE-OWNER' || s.roleId === 'ROLE-GM') {
          initialPerms[s.id] = { cashier: true, stock: true, void: true };
        } else {
          const assignedPerms = s.outletAssignments?.[foundOutlet.id];
          initialPerms[s.id] = assignedPerms || { cashier: false, stock: false, void: false };
        }
        initialStatus[s.id] = true;
      });

      setPermissions(initialPerms);
      setEmployeeStatus(initialStatus);
    } else {
      setLocalEmployees([]);
      setPermissions({});
      setEmployeeStatus({});
    }
  }, [outletId, outlets, employees]);

  const handleEditClick = (emp: Employee) => {
    setEditingId(emp.id);
    // @ts-ignore (pin may not exist on Employee type)
    setNewPin((emp as any).pin || '');
  };

  const handleSavePin = (id: string) => {
    if (newPin.length !== 6) return;
    setLocalEmployees((prev) => prev.map((e: any) => (e.id === id ? { ...e, pin: newPin } : e)));
    setEditingId(null);
    setNewPin('');
  };

  const togglePermission = (empId: string, key: 'cashier' | 'stock' | 'void') => {
    setPermissions((prev) => ({
      ...prev,
      [empId]: {
        ...(prev[empId] || { cashier: false, stock: false, void: false }),
        [key]: !prev[empId]?.[key]
      }
    }));
  };

  const toggleEmployeeStatus = (empId: string) => {
    setEmployeeStatus((prev) => ({
      ...prev,
      [empId]: !prev[empId]
    }));
  };

  const togglePinVisibility = (empId: string) => {
    setRevealedPinIds((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(empId)) newSet.delete(empId);
      else newSet.add(empId);
      return newSet;
    });
  };

  // Filter & Pagination Logic
  const filteredEmployees = localEmployees.filter((emp) => {
    const id = (emp.id || '').toLowerCase();
    const name = ((emp as any).name || '').toLowerCase();
    const q = searchQuery.toLowerCase();
    return name.includes(q) || id.includes(q);
  });

  const totalPages = Math.ceil(filteredEmployees.length / itemsPerPage);
  const paginatedEmployees = filteredEmployees.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  if (outletsLoading || employeesLoading) {
    return <div className="p-8 text-center text-gray-500">Memuat...</div>;
  }

  if (!outlet) {
    return <div className="p-8 text-center">Outlet tidak ditemukan.</div>;
  }

  return (
    <div className="max-w-6xl mx-auto p-8 font-inter">
      {/* Header */}
      <header className="flex items-center gap-4 mb-8">
        <button
          onClick={() => navigate(`/app/channels/${channelId}`)}
          className="p-2 -ml-2 hover:bg-gray-100 rounded-full transition-colors text-gray-500"
        >
          <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
          </svg>
        </button>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Akses POS - {(outlet as any).name}</h1>
          <p className="text-sm text-gray-500">Kelola PIN dan hak akses login untuk Staff di outlet ini.</p>
        </div>
      </header>

      <div className="space-y-6">
        {/* Search Bar */}
        <div className="bg-white rounded-xl border border-gray-200 p-1 shadow-sm">
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
              <svg className="h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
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
              placeholder="Cari nama atau ID Staff..."
              className="w-full pl-11 pr-4 py-3 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/20 text-gray-900"
            />
          </div>
        </div>

        {/* Info Alert */}
        <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 flex gap-3 text-sm text-blue-800">
          <svg className="w-5 h-5 shrink-0 text-blue-600 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <p>
            Pastikan Staff menggunakan <strong>ID Staff</strong> dan <strong>PIN</strong> di bawah ini untuk login ke aplikasi POS di tablet/kasir.
          </p>
        </div>

        {/* Employee Cards Grid (Vertical Layout) */}
        {paginatedEmployees.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-xl border border-gray-200 border-dashed">
            <p className="text-gray-500 font-medium">{searchQuery ? 'Staff tidak ditemukan.' : 'Tidak ada Staff yang ditugaskan di outlet ini.'}</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {paginatedEmployees.map((emp: any) => {
              const isEditing = editingId === emp.id;
              const isValidPin = newPin.length === 6;
              const perms = permissions[emp.id] || { cashier: false, stock: false, void: false };
              const isActive = employeeStatus[emp.id] ?? true;
              const isPinRevealed = revealedPinIds.has(emp.id);

              return (
                <div
                  key={emp.id}
                  className={`bg-white rounded-xl border flex flex-col transition-all duration-200 ${
                    isEditing ? 'border-orange-500 ring-1 ring-orange-500 shadow-lg' : 'border-gray-200 shadow-sm hover:border-orange-300'
                  }`}
                >
                  {/* Card Header */}
                  <div className="p-4 border-b border-gray-50 bg-gray-50/50 flex justify-between items-start rounded-t-xl">
                    <div className={`flex items-center gap-3 ${!isActive ? 'opacity-60 grayscale' : ''}`}>
                      <div className="w-10 h-10 rounded-full bg-indigo-600 flex items-center justify-center text-white font-bold shrink-0 shadow-sm">
                        {emp.avatar ? (
                          <img src={emp.avatar} alt="" className="w-full h-full rounded-full object-cover" />
                        ) : (
                          (emp.name || '').substring(0, 2).toUpperCase()
                        )}
                      </div>
                      <div>
                        <div className="font-bold text-gray-900 text-sm">{emp.name}</div>
                        <div className="text-xs font-mono text-gray-500 bg-white border border-gray-200 px-1.5 py-0.5 rounded inline-block mt-0.5 shadow-sm">
                          {emp.id}
                        </div>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <span className={`text-[10px] font-bold uppercase tracking-wider ${isActive ? 'text-orange-600' : 'text-gray-400'}`}>
                        {isActive ? 'Aktif' : 'Off'}
                      </span>
                      <Toggle checked={isActive} onChange={() => toggleEmployeeStatus(emp.id)} />
                    </div>
                  </div>

                  {/* Card Body */}
                  <div className={`p-4 flex-1 flex flex-col gap-4 ${!isActive ? 'opacity-50 pointer-events-none' : ''}`}>
                    {/* Permissions Section */}
                    <div>
                      <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2 block">Hak Akses POS</label>
                      <PermissionSelector perms={perms} onChange={(key) => togglePermission(emp.id, key)} disabled={!isActive} />
                    </div>

                    {/* PIN Section */}
                    <div>
                      <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2 block">PIN Akses</label>

                      {isEditing ? (
                        <div className="flex items-center gap-2 animate-fade-in bg-orange-50 p-2 rounded-lg border border-orange-100">
                          <input
                            type="text"
                            value={newPin}
                            maxLength={6}
                            placeholder="123456"
                            onChange={(e) => setNewPin(e.target.value.replace(/[^0-9]/g, ''))}
                            className="w-full min-w-0 bg-white px-2 py-1.5 text-center font-mono font-bold text-lg border border-orange-300 rounded focus:outline-none focus:ring-1 focus:ring-orange-500"
                            autoFocus
                          />
                          <button
                            onClick={() => handleSavePin(emp.id)}
                            disabled={!isValidPin}
                            className={`p-2 rounded-lg transition-colors shrink-0 ${
                              isValidPin ? 'bg-green-500 text-white hover:bg-green-600 shadow-sm' : 'bg-gray-200 text-gray-400 cursor-not-allowed'
                            }`}
                          >
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                            </svg>
                          </button>
                          <button
                            onClick={() => setEditingId(null)}
                            className="p-2 bg-white text-red-500 border border-gray-200 rounded-lg hover:bg-red-50 hover:border-red-200 shrink-0"
                          >
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center justify-between bg-gray-50 p-2 rounded-lg border border-gray-100 group hover:border-gray-300 transition-colors">
                          <div className="flex items-center gap-2">
                            <div className="font-mono font-bold text-lg text-gray-900 tracking-[0.2em] w-24 text-center">
                              {isPinRevealed ? emp.pin || '------' : '••••••'}
                            </div>
                            <button
                              onClick={() => togglePinVisibility(emp.id)}
                              className="text-gray-400 hover:text-indigo-600 transition-colors p-1"
                              title={isPinRevealed ? 'Sembunyikan' : 'Lihat'}
                            >
                              {isPinRevealed ? (
                                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21"
                                  />
                                </svg>
                              ) : (
                                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                                  />
                                </svg>
                              )}
                            </button>
                          </div>
                          <button
                            onClick={() => handleEditClick(emp)}
                            className="text-xs font-bold text-indigo-600 hover:text-indigo-800 bg-white border border-indigo-100 hover:border-indigo-300 px-3 py-1.5 rounded-md shadow-sm transition-all"
                          >
                            Ubah
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Footer with Pagination */}
        <div className="flex justify-between items-center pt-6 border-t border-gray-200">
          <div className="text-sm text-gray-500">Total {filteredEmployees.length} Staff</div>

          <div className="flex gap-2">
            {totalPages > 1 && (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className="px-3 py-1.5 border rounded-lg text-sm font-medium hover:bg-gray-50 disabled:opacity-50 disabled:bg-gray-50 transition-colors"
                >
                  Previous
                </button>
                <span className="text-sm text-gray-600 px-2 font-medium">
                  Page {currentPage} of {totalPages}
                </span>
                <button
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                  className="px-3 py-1.5 border rounded-lg text-sm font-medium hover:bg-gray-50 disabled:opacity-50 disabled:bg-gray-50 transition-colors"
                >
                  Next
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
