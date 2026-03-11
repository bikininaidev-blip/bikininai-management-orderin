// src/pages/ShiftSchedulePage.tsx
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Button } from '../components/Button';
import { useAuth } from '../context/AuthContext';
import { useResource } from '../hooks/useResource';
import type { Outlet, Employee } from '../types';

// Types
interface Shift {
  id: string;
  businessId: string;
  outletId?: string; // Optional if specific to outlet
  name: string;
  shortName: string;
  startTime: string;
  endTime: string;
  color: string;
  textColor: string;
  isOvernight?: boolean;
}

interface ShiftAssignment {
  id: string;
  outletId: string;
  employeeId: string;
  date: string;
  shiftId: string;
  businessId: string;
}

// Updated Type: OutletID -> EmployeeID -> DateString (YYYY-MM-DD) -> ShiftID
type ScheduleMap = Record<string, Record<string, Record<string, string>>>;

const DAYS = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];

// --- UTILS ---
const getStartOfWeek = (date: Date) => {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  return new Date(d.setDate(diff));
};

const formatDateShort = (date: Date) =>
  date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });

const formatDateKey = (date: Date) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const getISOWeekNumber = (d: Date) => {
  const date = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const dayNum = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  return Math.ceil((((date.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
};

// --- MODAL COMPONENT ---
const ShiftTemplateModal = ({
  isOpen,
  onClose,
  onSave,
  initialData,
  onDelete,
}: {
  isOpen: boolean;
  onClose: () => void;
  onSave: (s: Shift) => void;
  initialData?: Shift;
  onDelete?: (id: string) => void;
}) => {
  const [formData, setFormData] = useState<Partial<Shift>>({
    name: '',
    shortName: '',
    startTime: '09:00',
    endTime: '17:00',
    color: 'bg-blue-100',
    textColor: 'text-blue-800',
  });

  useEffect(() => {
    if (!isOpen) return;
    if (initialData) setFormData(initialData);
    else
      setFormData({
        name: '',
        shortName: '',
        startTime: '09:00',
        endTime: '17:00',
        color: 'bg-blue-100',
        textColor: 'text-blue-800',
      });
  }, [isOpen, initialData]);

  if (!isOpen) return null;

  const isOvernight =
    (formData.endTime || '') < (formData.startTime || '') &&
    formData.endTime !== '-' &&
    formData.startTime !== '-';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      ...(initialData || ({} as Shift)),
      ...(formData as Shift),
      isOvernight,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-fade-in">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-sm overflow-hidden">
        <div className="p-4 border-b border-gray-100 flex justify-between items-center">
          <h3 className="font-bold text-gray-900">
            {initialData ? 'Edit Template' : 'Tambah Template Shift'}
          </h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Nama Shift</label>
            <input
              required
              className="w-full px-3 py-2 border rounded-lg"
              value={formData.name || ''}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="Contoh: Late Night"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Kode (Singkat)</label>
            <input
              required
              className="w-full px-3 py-2 border rounded-lg uppercase"
              maxLength={5}
              value={formData.shortName || ''}
              onChange={(e) => setFormData({ ...formData, shortName: e.target.value })}
              placeholder="LATE"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Masuk</label>
              <input
                type="time"
                className="w-full px-3 py-2 border rounded-lg"
                value={formData.startTime || '09:00'}
                onChange={(e) => setFormData({ ...formData, startTime: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Pulang</label>
              <input
                type="time"
                className="w-full px-3 py-2 border rounded-lg"
                value={formData.endTime || '17:00'}
                onChange={(e) => setFormData({ ...formData, endTime: e.target.value })}
              />
            </div>
          </div>

          {isOvernight && (
            <div className="text-xs text-orange-600 bg-orange-50 p-2 rounded flex items-center gap-2">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
              Shift ini melewati tengah malam (+1 hari)
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Warna Tampilan</label>
            <div className="flex gap-2">
              {[
                { bg: 'bg-blue-100', text: 'text-blue-800' },
                { bg: 'bg-green-100', text: 'text-green-800' },
                { bg: 'bg-yellow-100', text: 'text-yellow-800' },
                { bg: 'bg-purple-100', text: 'text-purple-800' },
                { bg: 'bg-red-100', text: 'text-red-800' },
                { bg: 'bg-gray-100', text: 'text-gray-800' },
                { bg: 'bg-indigo-100', text: 'text-indigo-800' },
              ].map((c, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setFormData({ ...formData, color: c.bg, textColor: c.text })}
                  className={`w-8 h-8 rounded-full ${c.bg} ${c.text} flex items-center justify-center border-2 ${
                    formData.color === c.bg ? 'border-gray-600' : 'border-transparent'
                  }`}
                >
                  A
                </button>
              ))}
            </div>
          </div>

          <div className="flex justify-between items-center pt-4 border-t border-gray-100">
            {initialData && onDelete ? (
              <button
                type="button"
                onClick={() => {
                  onDelete(initialData.id);
                  onClose();
                }}
                className="text-red-600 text-sm hover:underline"
              >
                Hapus
              </button>
            ) : (
              <div />
            )}
            <div className="flex gap-2">
              <Button variant="secondary" type="button" onClick={onClose}>
                Batal
              </Button>
              <Button type="submit">Simpan</Button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

export const ShiftSchedulePage = () => {
  const { activeBusiness } = useAuth();

  // Resources
  const { data: outlets } = useResource<Outlet>('outlets');
  const { data: employees } = useResource<Employee>('employees');
  const {
    data: shiftTemplates,
    create: createTemplate,
    update: updateTemplate,
    remove: removeTemplate,
  } = useResource<Shift>('shiftTemplates');
  const {
    data: assignments,
    create: createAssignment,
    deleteMany: deleteAssignment,
  } = useResource<ShiftAssignment>('shiftAssignments');

  const [viewState, setViewState] = useState<'outlet-list' | 'schedule'>('outlet-list');
  const [selectedOutlet, setSelectedOutlet] = useState<{ id: string; name: string } | null>(null);
  const dateInputRef = useRef<HTMLInputElement>(null);
  const [currentDate, setCurrentDate] = useState(new Date());

  // Transform flat assignments to map for easy lookup
  const scheduleMap = useMemo(() => {
    const map: ScheduleMap = {};
    (assignments || []).forEach((a) => {
      if (!map[a.outletId]) map[a.outletId] = {};
      if (!map[a.outletId][a.employeeId]) map[a.outletId][a.employeeId] = {};
      map[a.outletId][a.employeeId][a.date] = a.shiftId;
    });
    return map;
  }, [assignments]);

  // Clicked cell position for floating popover
  const [selectedCell, setSelectedCell] = useState<{
    empId: string;
    dayIdx: number;
    anchor: { top: number; left: number; bottom: number; right: number };
  } | null>(null);

  // Popover flip positioning
  const popoverRef = useRef<HTMLDivElement>(null);
  const [popoverPos, setPopoverPos] = useState<{ top: number; left: number } | null>(null);

  const recomputePopoverPosition = () => {
    if (!selectedCell) return;

    const margin = 8;
    const anchor = selectedCell.anchor;
    const popW = 208; // w-52
    const popH = popoverRef.current?.getBoundingClientRect().height ?? 260;

    const spaceBelow = window.innerHeight - anchor.bottom;
    const spaceAbove = anchor.top;

    const placeAbove = spaceBelow < popH + margin && spaceAbove > spaceBelow;

    const top = placeAbove
      ? Math.max(margin, anchor.top - popH - margin)
      : Math.min(window.innerHeight - popH - margin, anchor.bottom + margin);

    const left = Math.min(Math.max(margin, anchor.left), window.innerWidth - popW - margin);

    setPopoverPos({ top, left });
  };

  useEffect(() => {
    if (!selectedCell) {
      setPopoverPos(null);
      return;
    }
    const t = window.setTimeout(recomputePopoverPosition, 0);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCell, shiftTemplates?.length]);

  useEffect(() => {
    if (!selectedCell) return;

    // ✅ FIX: do NOT capture nested scroll events (tables/popover). Only close on window scroll.
    const onScroll = () => setSelectedCell(null);
    const onResize = () => recomputePopoverPosition();

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize);

    return () => {
      window.removeEventListener('scroll', onScroll as any);
      window.removeEventListener('resize', onResize);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCell]);

  const [templateModal, setTemplateModal] = useState<{ isOpen: boolean; data?: Shift }>({ isOpen: false });

  const [outletSearch, setOutletSearch] = useState('');
  const [outletPage, setOutletPage] = useState(1);
  const OUTLETS_PER_PAGE = 10;

  const startOfWeek = useMemo(() => getStartOfWeek(currentDate), [currentDate]);
  const weekDates = useMemo(() => {
    return Array.from({ length: 7 }).map((_, i) => {
      const d = new Date(startOfWeek);
      d.setDate(d.getDate() + i);
      return d;
    });
  }, [startOfWeek]);

  // Filter Logic
  const filteredOutlets = useMemo(() => {
    return (outlets || []).filter(
      (o) =>
        (o.name || '').toLowerCase().includes(outletSearch.toLowerCase()) ||
        (o.address || '').toLowerCase().includes(outletSearch.toLowerCase())
    );
  }, [outletSearch, outlets]);

  const paginatedOutlets = useMemo(() => {
    const start = (outletPage - 1) * OUTLETS_PER_PAGE;
    return filteredOutlets.slice(start, start + OUTLETS_PER_PAGE);
  }, [filteredOutlets, outletPage]);

  const totalOutletPages = Math.ceil(filteredOutlets.length / OUTLETS_PER_PAGE);

  const outletEmployees = useMemo(() => {
    if (!selectedOutlet) return [];
    return (employees || []).filter((emp) => emp.outletAssignments && (emp.outletAssignments as any)[selectedOutlet.id]);
  }, [selectedOutlet, employees]);

  const handleSelectOutlet = (outlet: { id: string; name: string }) => {
    setSelectedOutlet(outlet);
    setViewState('schedule');
  };

  const handleAssignShift = async (shiftId: string) => {
    if (!selectedCell || !selectedOutlet || !activeBusiness) return;

    const targetDate = weekDates[selectedCell.dayIdx];
    const dateKey = formatDateKey(targetDate);

    const existingAssignment = (assignments || []).find(
      (a) => a.outletId === selectedOutlet.id && a.employeeId === selectedCell.empId && a.date === dateKey
    );

    if (existingAssignment) {
      await deleteAssignment([existingAssignment.id]);
    }

    await createAssignment({
      businessId: activeBusiness.id,
      outletId: selectedOutlet.id,
      employeeId: selectedCell.empId,
      date: dateKey,
      shiftId,
    });

    setSelectedCell(null);
  };

  const handleClearShift = async () => {
    if (!selectedCell || !selectedOutlet) return;

    const targetDate = weekDates[selectedCell.dayIdx];
    const dateKey = formatDateKey(targetDate);

    const existingAssignment = (assignments || []).find(
      (a) => a.outletId === selectedOutlet.id && a.employeeId === selectedCell.empId && a.date === dateKey
    );

    if (existingAssignment) {
      await deleteAssignment([existingAssignment.id]);
    }

    setSelectedCell(null);
  };

  const handleSaveTemplate = async (newShift: Shift) => {
    if (!activeBusiness) return;
    const data = { ...newShift, businessId: activeBusiness.id, outletId: selectedOutlet?.id };

    if (newShift.id && (shiftTemplates || []).find((s) => s.id === newShift.id)) {
      await updateTemplate(newShift.id, data);
    } else {
      await createTemplate(data);
    }
  };

  const handleDeleteTemplate = async (id: string) => {
    if (confirm('Hapus template shift ini?')) {
      await removeTemplate(id);
    }
  };

  const navigateWeek = (direction: 'prev' | 'next') => {
    const newDate = new Date(currentDate);
    newDate.setDate(newDate.getDate() + (direction === 'next' ? 7 : -7));
    setCurrentDate(newDate);
  };

  const handleDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.value) setCurrentDate(new Date(e.target.value));
  };

  const getTotalHours = (empId: string) => {
    if (!selectedOutlet) return 0;
    const empData = scheduleMap[selectedOutlet.id]?.[empId] || {};
    let count = 0;

    weekDates.forEach((date) => {
      const key = formatDateKey(date);
      const shiftId = empData[key];
      const shift = (shiftTemplates || []).find((s) => s.id === shiftId);

      if (shift && shift.startTime !== '-') {
        let start = parseInt(shift.startTime.split(':')[0] || '0', 10);
        let end = parseInt(shift.endTime.split(':')[0] || '0', 10);
        if (shift.isOvernight) end += 24;
        count += end - start;
      }
    });

    return count;
  };

  const getActiveShiftId = () => {
    if (!selectedCell || !selectedOutlet) return null;
    const dateKey = formatDateKey(weekDates[selectedCell.dayIdx]);
    return scheduleMap[selectedOutlet.id]?.[selectedCell.empId]?.[dateKey];
  };

  // --- RENDER VIEWS ---
  if (viewState === 'outlet-list') {
    return (
      <div className="space-y-6">
        <header>
          <h2 className="text-2xl font-bold text-gray-900">Jadwal Shift</h2>
          <p className="text-gray-500">
            Pilih outlet untuk mengatur jadwal karyawan <strong>{activeBusiness?.name}</strong>.
          </p>
        </header>

        {/* Search Bar */}
        <div className="bg-white rounded-xl border border-gray-200 p-1 shadow-sm max-w-md">
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <svg className="h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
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
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Nama Outlet</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Alamat</th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Aksi</th>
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
                        <div className="text-xs text-gray-500 font-mono">{(outlet as any).code || '-'}</div>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-500 max-w-xs truncate">{outlet.address}</td>
                      <td className="px-6 py-4 text-center">
                        <span
                          className={`px-2 py-1 rounded-full text-xs font-bold ${
                            (outlet as any).isActive ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'
                          }`}
                        >
                          {(outlet as any).isActive ? 'Aktif' : 'Tutup'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <Button className="text-xs py-1.5" onClick={() => handleSelectOutlet({ id: outlet.id, name: outlet.name })}>
                          Atur Jadwal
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
                Showing {(outletPage - 1) * OUTLETS_PER_PAGE + 1} - {Math.min(outletPage * OUTLETS_PER_PAGE, filteredOutlets.length)} of{' '}
                {filteredOutlets.length}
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

  // SCHEDULE VIEW
  return (
    <div className="space-y-6 pb-20 relative">
      {/* FLOATING POPOVER OVERLAY */}
      {selectedCell && (
        <>
          <div className="fixed inset-0 z-[60] bg-transparent" onClick={() => setSelectedCell(null)} />
          <div
            ref={popoverRef}
            onClick={(e) => e.stopPropagation()} // ✅ prevent overlay click closing when clicking inside popover
            className="fixed z-[70] bg-white shadow-xl rounded-lg border border-gray-200 p-2 animate-fade-in text-left w-52"
            style={{
              top: popoverPos?.top ?? selectedCell.anchor.bottom + 8,
              left: popoverPos?.left ?? selectedCell.anchor.left,
              maxHeight: '300px',
              overflowY: 'auto',
            }}
          >
            <div className="text-[10px] text-gray-400 mb-2 font-bold px-1 uppercase tracking-wide sticky top-0 bg-white pb-1 border-b border-gray-100">
              Pilih Shift
            </div>

            <div className="space-y-1">
              {getActiveShiftId() && (
                <button
                  onClick={handleClearShift}
                  className="w-full text-left px-2 py-2 rounded-md text-xs font-bold text-red-600 hover:bg-red-50 flex items-center gap-2 border border-dashed border-red-200 mb-2"
                >
                  <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                  Kosongkan Jadwal
                </button>
              )}

              {(shiftTemplates || []).map((s) => (
                <button
                  key={s.id}
                  onClick={() => handleAssignShift(s.id)}
                  className={`w-full text-left px-2 py-1.5 rounded-md text-xs font-medium hover:bg-gray-50 flex justify-between items-center group ${
                    s.id === getActiveShiftId() ? 'bg-indigo-50 text-indigo-700' : 'text-gray-700'
                  }`}
                >
                  <div className="flex flex-col">
                    <span>{s.name}</span>
                    <span className="text-[9px] text-gray-400">
                      {s.startTime}-{s.endTime} {s.isOvernight && '(+1d)'}
                    </span>
                  </div>
                  {s.id === getActiveShiftId() && <span>✓</span>}
                </button>
              ))}
            </div>
          </div>
        </>
      )}

      <ShiftTemplateModal
        isOpen={templateModal.isOpen}
        onClose={() => setTemplateModal({ isOpen: false })}
        onSave={handleSaveTemplate}
        initialData={templateModal.data}
        onDelete={handleDeleteTemplate}
      />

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
          <h2 className="text-2xl font-bold text-gray-900">Jadwal: {selectedOutlet?.name}</h2>
        </div>
      </header>

      {/* TOP SECTION: Templates & Navigator */}
      <div className="space-y-4">
        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
          <div className="flex justify-between items-center mb-3">
            <h4 className="font-bold text-gray-700 text-sm uppercase tracking-wider">Template Shift</h4>
            <button
              onClick={() => setTemplateModal({ isOpen: true })}
              className="text-indigo-600 hover:text-indigo-800 text-xs font-bold flex items-center gap-1"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              Buat Template Baru
            </button>
          </div>

          <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide">
            {(shiftTemplates || []).map((shift) => (
              <div
                key={shift.id}
                onClick={() => setTemplateModal({ isOpen: true, data: shift })}
                className={`flex-shrink-0 flex items-center gap-3 p-2.5 rounded-lg border hover:shadow-md cursor-pointer transition-all group min-w-[180px] ${shift.color} border-transparent`}
              >
                <div
                  className={`w-8 h-8 rounded-full bg-white/60 flex items-center justify-center text-xs font-bold ${shift.textColor}`}
                >
                  {shift.shortName?.[0] || '?'}
                </div>
                <div>
                  <span className={`block font-bold text-xs ${shift.textColor}`}>{shift.name}</span>
                  <span className={`text-[10px] ${shift.textColor} opacity-80 block`}>
                    {shift.startTime} - {shift.endTime} {shift.isOvernight && '(+1d)'}
                  </span>
                </div>
              </div>
            ))}
            {(shiftTemplates || []).length === 0 && (
              <div className="text-xs text-gray-400 italic py-2 px-1">Belum ada template. Buat baru untuk memulai.</div>
            )}
          </div>
        </div>

        <div className="flex justify-between items-center bg-white p-4 rounded-xl border border-gray-200 shadow-sm relative">
          <button onClick={() => navigateWeek('prev')} className="p-2 hover:bg-gray-100 rounded-lg text-gray-600">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>

          <div className="text-center cursor-pointer group relative" onClick={() => (dateInputRef.current as any)?.showPicker?.()}>
            <h3 className="font-bold text-gray-900 group-hover:text-indigo-600 transition-colors flex items-center gap-2 justify-center">
              {formatDateShort(weekDates[0])} - {formatDateShort(weekDates[6])}, {weekDates[0].getFullYear()}
              <svg
                className="w-4 h-4 text-gray-400 group-hover:text-indigo-600"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </h3>
            <p className="text-xs text-gray-500">ISO Week {getISOWeekNumber(weekDates[0])}</p>

            <input
              type="date"
              ref={dateInputRef}
              className="absolute inset-0 opacity-0 cursor-pointer w-full h-full z-10"
              onChange={handleDateChange}
              value={formatDateKey(currentDate)}
            />
          </div>

          <button onClick={() => navigateWeek('next')} className="p-2 hover:bg-gray-100 rounded-lg text-gray-600">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          {outletEmployees.length === 0 ? (
            <div className="p-10 text-center flex flex-col items-center justify-center">
              <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4 text-gray-400">
                <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
                  />
                </svg>
              </div>
              <h3 className="text-lg font-bold text-gray-900">Belum Ada Staff</h3>
              <p className="text-gray-500 max-w-sm mx-auto mt-1 mb-4">
                Tidak ada karyawan yang ditugaskan di outlet ini. Silakan tambahkan atau tugaskan staff di menu Daftar Staff.
              </p>
              <Button onClick={() => (window.location.hash = '#/app/staff')}>Ke Daftar Staff</Button>
            </div>
          ) : (
            <table className="min-w-full divide-y divide-gray-200">
              <thead>
                <tr className="bg-gray-50">
                  <th className="px-4 py-3 text-left text-xs font-bold text-gray-500 uppercase w-48 sticky left-0 bg-gray-50 z-10 border-r border-gray-200">
                    Staff
                  </th>
                  {DAYS.map((day, idx) => (
                    <th key={day} className="px-2 py-3 text-center min-w-[80px]">
                      <div className="text-xs font-bold text-gray-900">{day}</div>
                      <div className="text-[10px] text-gray-500 font-medium">{formatDateShort(weekDates[idx])}</div>
                    </th>
                  ))}
                  <th className="px-2 py-3 text-center text-xs font-bold text-gray-500 uppercase w-20">Total</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-200 bg-white">
                {outletEmployees.map((emp) => {
                  const totalHours = getTotalHours(emp.id);
                  const currentOutletSchedule = (selectedOutlet && scheduleMap[selectedOutlet.id]) || {};
                  const empSchedule = currentOutletSchedule[emp.id] || {};

                  return (
                    <tr key={emp.id}>
                      <td className="px-4 py-3 whitespace-nowrap sticky left-0 bg-white z-10 border-r border-gray-200">
                        <div className="flex items-center">
                          <div className="h-8 w-8 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-700 font-bold text-xs mr-3">
                            {(emp.name || '').substring(0, 2).toUpperCase()}
                          </div>
                          <div>
                            <div className="text-sm font-medium text-gray-900">{emp.name}</div>
                            <div className="text-xs text-gray-500">{emp.id}</div>
                          </div>
                        </div>
                      </td>

                      {DAYS.map((_, dayIdx) => {
                        const dateKey = formatDateKey(weekDates[dayIdx]);
                        const shiftId = empSchedule[dateKey];
                        const shift = (shiftTemplates || []).find((s) => s.id === shiftId);
                        const isSelected = selectedCell?.empId === emp.id && selectedCell?.dayIdx === dayIdx;

                        return (
                          <td key={dayIdx} className="px-1 py-2 text-center relative">
                            <button
                              onClick={(e) => {
                                e.stopPropagation(); // ✅ avoid bubbling into overlay logic in some browsers
                                const rect = e.currentTarget.getBoundingClientRect();
                                setSelectedCell({
                                  empId: emp.id,
                                  dayIdx,
                                  anchor: {
                                    top: rect.top,
                                    left: rect.left,
                                    bottom: rect.bottom,
                                    right: rect.right,
                                  },
                                });
                              }}
                              className={`w-full h-12 rounded-lg text-xs font-bold flex flex-col items-center justify-center transition-all relative overflow-hidden ${
                                shift
                                  ? `${shift.color} ${shift.textColor} border border-transparent`
                                  : 'bg-gray-50 text-gray-400 border border-gray-200 hover:border-gray-300'
                              } ${isSelected ? 'ring-2 ring-indigo-500 ring-offset-1 z-20' : ''}`}
                            >
                              {shift ? (
                                <>
                                  <span>{shift.shortName}</span>
                                  <span className="text-[9px] font-normal opacity-80">{shift.startTime}</span>
                                  {shift.isOvernight && (
                                    <span className="absolute top-0 right-0 bg-black/10 text-[8px] px-1 rounded-bl-md">+1</span>
                                  )}
                                </>
                              ) : (
                                <span>+</span>
                              )}
                            </button>
                          </td>
                        );
                      })}

                      <td className="px-2 py-3 text-center">
                        <span className="text-xs font-bold text-gray-700">{totalHours}j</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};
