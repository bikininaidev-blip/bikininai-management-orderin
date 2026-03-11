import React, { useState, useMemo } from 'react';
import { Button } from '../components/Button';
import { useAuth } from '../context/AuthContext';
import { useResource } from '../hooks/useResource';
import type { Employee, AccessRole } from '../types';

// Updated Interface with OutletID and Proof Images
interface AttendanceRecord {
  id: string;
  outletId: string; // Link to Outlet
  businessId: string; // Added businessId for centralized filtering
  employeeName: string;
  role: string;
  date: string;
  shiftName: string;
  clockIn: string;
  clockOut: string | null;
  status: 'On Time' | 'Late' | 'Absent';
  duration: string;
  notes?: string;
  proofImageIn?: string; // URL for Clock In Photo
  proofImageOut?: string; // URL for Clock Out Photo
}

// Raw row shape from `attendance_records` table (services/types.ts)
interface AttendanceRecordRow {
  id: string;
  businessId: string | null;
  outletId: string;
  employeeId: string;
  date: string;
  clock_in: string | null;
  clock_out: string | null;
  proof_image_url: string | null;
  shift_name: string | null;
  status: string;
  created_at: string;
  updated_at: string;
}

// Minimal Outlet type used by this page
type Outlet = {
  id: string;
  name: string;
  address: string;
  isActive: boolean;
  code?: string;
  businessId: string;
};

const normalizeStatus = (raw: string | null | undefined): AttendanceRecord['status'] => {
  const s = String(raw || '').trim().toLowerCase();
  if (s === 'late' || s === 'terlambat') return 'Late';
  if (s === 'absent' || s === 'alpha' || s === 'izin' || s === 'sakit') return 'Absent';
  return 'On Time';
};

const formatClockTime = (value?: string | null) => {
  if (!value) return '-';
  const v = String(value);
  // Already looks like HH:mm(:ss)
  if (/^\d{2}:\d{2}/.test(v)) return v.slice(0, 5);

  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return v;

  return d.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
};

const formatDurationFromClocks = (clockIn?: string | null, clockOut?: string | null) => {
  if (!clockIn || !clockOut) return '-';

  const start = new Date(clockIn);
  const end = new Date(clockOut);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return '-';

  const totalMinutes = Math.max(0, Math.floor((end.getTime() - start.getTime()) / 60000));
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours > 0) return `${hours}j ${minutes}m`;
  return `${minutes}m`;
};

const normalizeDateOnly = (value?: string | null) => {
  if (!value) return '';
  const v = String(value);
  return v.includes('T') ? v.split('T')[0] : v;
};

const ProofModal = ({ isOpen, onClose, record }: any) => {
  if (!isOpen || !record) return null;
  return <div />;
};

export const AttendancePage = () => {
  const { activeBusiness } = useAuth();

  // Centralized data via useResource (auto filters by activeBusiness.id)
  const { data: attendanceRows } = useResource<AttendanceRecordRow>('attendanceRecords');
  const { data: outlets } = useResource<Outlet>('outlets');
  const { data: employees } = useResource<Employee>('employees');
  const { data: roles } = useResource<AccessRole>('accessRoles');

  const [viewState, setViewState] = useState<'outlet-list' | 'details'>('outlet-list');
  const [selectedOutlet, setSelectedOutlet] = useState<{ id: string; name: string } | null>(null);

  // Logic for default date range: Last 30 days excluding today
  const defaultEndDate = new Date();
  defaultEndDate.setDate(defaultEndDate.getDate() - 1); // Yesterday

  const defaultStartDate = new Date(defaultEndDate);
  defaultStartDate.setDate(defaultEndDate.getDate() - 29); // 30 days window (inclusive)

  const [startDate, setStartDate] = useState(defaultStartDate.toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState(defaultEndDate.toISOString().split('T')[0]);

  const [statusFilter, setStatusFilter] = useState('all');
  const [viewProof, setViewProof] = useState<AttendanceRecord | null>(null);
  const [expandedEmployees, setExpandedEmployees] = useState<Set<string>>(new Set());

  const roleNameById = useMemo(() => {
    const m = new Map<string, string>();
    (roles || []).forEach((r) => m.set(r.id, r.name));
    return m;
  }, [roles]);

  const employeeById = useMemo(() => {
    const m = new Map<string, Employee>();
    (employees || []).forEach((e) => m.set(e.id, e));
    return m;
  }, [employees]);

  const attendanceRecords = useMemo<AttendanceRecord[]>(() => {
    return (attendanceRows || []).map((row) => {
      const employee = employeeById.get(row.employeeId);
      const roleLabel = employee?.roleId ? roleNameById.get(employee.roleId) || employee.roleId : '-';
      const normalizedStatus = normalizeStatus(row.status);

      return {
        id: row.id,
        outletId: row.outletId,
        businessId: row.businessId || '',
        employeeName: employee?.name || row.employeeId,
        role: roleLabel,
        date: normalizeDateOnly(row.date),
        shiftName: row.shift_name || '-',
        clockIn: formatClockTime(row.clock_in),
        clockOut: row.clock_out ? formatClockTime(row.clock_out) : null,
        status: normalizedStatus,
        duration: normalizedStatus === 'Absent' ? '-' : formatDurationFromClocks(row.clock_in, row.clock_out),
        notes: undefined,
        proofImageIn: row.proof_image_url || undefined,
        proofImageOut: undefined,
      };
    });
  }, [attendanceRows, employeeById, roleNameById]);

  // --- Outlet List States (Search & Pagination) ---
  const [outletSearch, setOutletSearch] = useState('');
  const [outletPage, setOutletPage] = useState(1);
  const OUTLETS_PER_PAGE = 10;

  // Outlets already business-scoped by useResource; keep this memo to avoid extra work
  const businessOutlets = useMemo(() => {
    if (!activeBusiness) return [];
    return outlets;
  }, [activeBusiness?.id, outlets]);

  // Handlers
  const handleSelectOutlet = (outlet: { id: string; name: string }) => {
    setSelectedOutlet(outlet);
    setViewState('details');
  };

  const toggleExpand = (employeeName: string) => {
    const newSet = new Set(expandedEmployees);
    if (newSet.has(employeeName)) newSet.delete(employeeName);
    else newSet.add(employeeName);
    setExpandedEmployees(newSet);
  };

  // Filter Logic
  const filteredRecords = useMemo(() => {
    if (!selectedOutlet) return [];
    return attendanceRecords.filter((record) => {
      // 1. Filter by Outlet
      if (record.outletId !== selectedOutlet.id) return false;

      // 2. Filter by Date Range
      if (record.date < startDate || record.date > endDate) return false;

      // 3. Filter by Status
      if (statusFilter !== 'all') {
        if (statusFilter === 'late' && record.status !== 'Late') return false;
        if (statusFilter === 'ontime' && record.status !== 'On Time') return false;
      }

      return true;
    });
  }, [attendanceRecords, selectedOutlet, startDate, endDate, statusFilter]);

  // Group Records by Employee
  const groupedData = useMemo(() => {
    const groups: Record<
      string,
      {
        info: AttendanceRecord;
        records: AttendanceRecord[];
        stats: { late: number; ontime: number; count: number };
      }
    > = {};

    filteredRecords.forEach((record) => {
      const key = record.employeeName; // Using Name as Key for mock simplicity
      if (!groups[key]) {
        groups[key] = {
          info: record, // Keep one record to access static info like Role
          records: [],
          stats: { late: 0, ontime: 0, count: 0 }
        };
      }
      groups[key].records.push(record);
      groups[key].stats.count++;
      if (record.status === 'Late') groups[key].stats.late++;
      if (record.status === 'On Time') groups[key].stats.ontime++;
    });

    return Object.values(groups);
  }, [filteredRecords]);

  // Download (needs filteredRecords available)
  const handleDownload = () => {
    if (!selectedOutlet) return;

    const headers = ['Employee', 'Role', 'Date', 'Shift', 'Clock In', 'Clock Out', 'Status', 'Duration', 'Notes'];
    const rows = filteredRecords.map((r) => [
      r.employeeName,
      r.role,
      r.date,
      r.shiftName,
      r.clockIn,
      r.clockOut || '-',
      r.status,
      r.duration,
      r.notes || ''
    ]);

    const csvContent = [headers.join(','), ...rows.map((r) => r.map((c) => `"${c}"`).join(','))].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `Absensi_${selectedOutlet.name}_${startDate}_to_${endDate}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Filtered & Paginated Outlets
  const filteredOutlets = useMemo(() => {
    return businessOutlets.filter((o) => {
      const q = outletSearch.toLowerCase();
      return (o.name || '').toLowerCase().includes(q) || (o.address || '').toLowerCase().includes(q);
    });
  }, [outletSearch, businessOutlets]);

  const paginatedOutlets = useMemo(() => {
    const start = (outletPage - 1) * OUTLETS_PER_PAGE;
    return filteredOutlets.slice(start, start + OUTLETS_PER_PAGE);
  }, [filteredOutlets, outletPage]);

  const totalOutletPages = Math.ceil(filteredOutlets.length / OUTLETS_PER_PAGE);

  // --- VIEW: OUTLET LIST ---
  if (viewState === 'outlet-list') {
    return (
      <div className="space-y-6">
        <header>
          <h2 className="text-2xl font-bold text-gray-900">Riwayat Absensi</h2>
          <p className="text-gray-500">
            Pilih outlet untuk melihat laporan kehadiran karyawan <strong>{activeBusiness?.name}</strong>.
          </p>
        </header>

        {/* Search Bar */}
        <div className="bg-white rounded-xl border border-gray-200 p-1 shadow-sm max-w-md">
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <svg className="h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                />
              </svg>
            </div>
            <input
              type="text"
              value={outletSearch}
              onChange={(e) => {
                setOutletSearch(e.target.value);
                setOutletPage(1);
              }}
              placeholder="Cari outlet..."
              className="w-full pl-10 pr-4 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 text-gray-900"
            />
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Nama Outlet
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Alamat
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
                {paginatedOutlets.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-6 py-12 text-center text-gray-500">
                      Outlet tidak ditemukan.
                    </td>
                  </tr>
                ) : (
                  paginatedOutlets.map((outlet) => (
                    <tr key={outlet.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4">
                        <div className="text-sm font-bold text-gray-900">{outlet.name}</div>
                        <div className="text-xs text-gray-500 font-mono">{outlet.code || '-'}</div>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-500 max-w-xs truncate">{outlet.address}</td>
                      <td className="px-6 py-4 text-center">
                        <span
                          className={`px-2 py-1 rounded-full text-xs font-bold ${
                            outlet.isActive ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'
                          }`}
                        >
                          {outlet.isActive ? 'Aktif' : 'Tutup'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <Button
                          className="text-xs py-1.5"
                          onClick={() => handleSelectOutlet({ id: outlet.id, name: outlet.name })}
                        >
                          Lihat Absensi
                        </Button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalOutletPages > 1 && (
            <div className="px-6 py-4 border-t border-gray-200 flex items-center justify-between bg-gray-50">
              <span className="text-xs text-gray-500">
                Showing {(outletPage - 1) * OUTLETS_PER_PAGE + 1} -{' '}
                {Math.min(outletPage * OUTLETS_PER_PAGE, filteredOutlets.length)} of {filteredOutlets.length}
              </span>
              <div className="flex gap-2">
                <Button
                  variant="secondary"
                  className="!px-3 !py-1.5 text-xs"
                  onClick={() => setOutletPage((p) => Math.max(1, p - 1))}
                  disabled={outletPage === 1}
                >
                  Previous
                </Button>
                <Button
                  variant="secondary"
                  className="!px-3 !py-1.5 text-xs"
                  onClick={() => setOutletPage((p) => Math.min(totalOutletPages, p + 1))}
                  disabled={outletPage === totalOutletPages}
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

  // --- VIEW: ATTENDANCE DETAILS ---
  return (
    <div className="space-y-6">
      <ProofModal isOpen={!!viewProof} onClose={() => setViewProof(null)} record={viewProof} />

      <header className="flex flex-col md:flex-row md:justify-between md:items-center gap-4">
        <div>
          <button
            onClick={() => setViewState('outlet-list')}
            className="flex items-center text-sm text-gray-500 hover:text-gray-900 mb-1 transition-colors"
          >
            <svg className="w-4 h-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            Kembali ke Daftar Outlet
          </button>
          <h2 className="text-2xl font-bold text-gray-900">Riwayat Absensi: {selectedOutlet?.name}</h2>
        </div>
        <div className="flex gap-2">
          <Button onClick={handleDownload} variant="secondary" className="flex items-center gap-2">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
              />
            </svg>
            Download Laporan
          </Button>
        </div>
      </header>

      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        {/* Filters */}
        <div className="p-4 border-b border-gray-100 flex flex-col md:flex-row justify-between items-end md:items-center gap-4 bg-gray-50/50">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-gray-500">Dari:</span>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="text-sm border-gray-300 rounded-lg px-3 py-2 shadow-sm focus:ring-indigo-500 focus:border-indigo-500"
              />
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-gray-500">Sampai:</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="text-sm border-gray-300 rounded-lg px-3 py-2 shadow-sm focus:ring-indigo-500 focus:border-indigo-500"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="text-sm border-gray-300 rounded-lg px-3 py-2 shadow-sm focus:ring-indigo-500 focus:border-indigo-500"
            >
              <option value="all">Semua Status</option>
              <option value="late">Terlambat</option>
              <option value="ontime">Tepat Waktu</option>
            </select>
          </div>
          <div className="text-sm text-gray-500">
            Menampilkan <strong>{groupedData.length}</strong> Karyawan ({filteredRecords.length} record)
          </div>
        </div>

        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-white">
            <tr>
              <th className="px-6 py-3 text-left w-10"></th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Karyawan & Role
              </th>
              <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                Total Hadir
              </th>
              <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                Tepat Waktu
              </th>
              <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                Terlambat
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200 bg-white">
            {groupedData.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-6 py-12 text-center text-gray-500">
                  Tidak ada data absensi untuk periode ini.
                </td>
              </tr>
            ) : (
              groupedData.map((group) => {
                const isExpanded = expandedEmployees.has(group.info.employeeName);
                return (
                  <React.Fragment key={group.info.employeeName}>
                    <tr
                      className={`hover:bg-gray-50 transition-colors cursor-pointer ${
                        isExpanded ? 'bg-indigo-50/30' : ''
                      }`}
                      onClick={() => toggleExpand(group.info.employeeName)}
                    >
                      <td className="px-6 py-4 text-center">
                        <button className={`text-gray-400 transform transition-transform ${isExpanded ? 'rotate-90' : ''}`}>
                          ▶
                        </button>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm font-bold text-gray-900">{group.info.employeeName}</div>
                        <div className="text-xs text-gray-500">{group.info.role}</div>
                      </td>
                      <td className="px-6 py-4 text-center text-sm font-medium text-gray-900">{group.stats.count} Hari</td>
                      <td className="px-6 py-4 text-center text-sm font-medium text-green-600">{group.stats.ontime}</td>
                      <td className="px-6 py-4 text-center text-sm font-medium text-red-600">{group.stats.late}</td>
                    </tr>

                    {isExpanded && (
                      <tr className="bg-gray-50">
                        <td colSpan={5} className="p-0">
                          <div className="px-4 py-3 border-t border-gray-200 shadow-inner">
                            <table className="w-full text-sm">
                              <thead className="text-xs text-gray-500 uppercase bg-gray-100 border-b border-gray-200">
                                <tr>
                                  <th className="px-4 py-2 text-left">Tanggal</th>
                                  <th className="px-4 py-2 text-left">Shift</th>
                                  <th className="px-4 py-2 text-center">Masuk</th>
                                  <th className="px-4 py-2 text-center">Pulang</th>
                                  <th className="px-4 py-2 text-center">Bukti</th>
                                  <th className="px-4 py-2 text-center">Status</th>
                                  <th className="px-4 py-2 text-right">Durasi</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-gray-200 bg-white">
                                {group.records.map((record) => (
                                  <tr key={record.id}>
                                    <td className="px-4 py-3 text-gray-900 font-medium">
                                      {new Date(record.date).toLocaleDateString('id-ID', {
                                        weekday: 'long',
                                        day: 'numeric',
                                        month: 'short'
                                      })}
                                      {record.notes && (
                                        <div className="text-[10px] text-orange-600 italic mt-0.5">{record.notes}</div>
                                      )}
                                    </td>
                                    <td className="px-4 py-3 text-gray-600">{record.shiftName}</td>
                                    <td className="px-4 py-3 text-center font-mono text-gray-700">{record.clockIn}</td>
                                    <td className="px-4 py-3 text-center font-mono text-gray-700">{record.clockOut || '-'}</td>
                                    <td className="px-4 py-3 text-center">
                                      <button
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          setViewProof(record);
                                        }}
                                        className="text-indigo-600 hover:text-indigo-800 p-1 hover:bg-indigo-50 rounded"
                                        title="Lihat Foto"
                                      >
                                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                          <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            strokeWidth={2}
                                            d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                                          />
                                        </svg>
                                      </button>
                                    </td>
                                    <td className="px-4 py-3 text-center">
                                      <span
                                        className={`px-2 py-0.5 rounded text-xs font-bold ${
                                          record.status === 'On Time'
                                            ? 'bg-green-100 text-green-800'
                                            : record.status === 'Late'
                                            ? 'bg-red-100 text-red-800'
                                            : 'bg-gray-100 text-gray-800'
                                        }`}
                                      >
                                        {record.status}
                                      </span>
                                    </td>
                                    <td className="px-4 py-3 text-right text-gray-900">{record.duration}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
