// src/pages/TableLayoutPage.tsx
import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { Button } from '../components/Button';
import { useParams, useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import type { Outlet, OutletSection, OutletTable } from '../types';

type TableShape = 'Square' | 'Round';

// --- Modal Component: Table Form ---
interface TableModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: Partial<OutletTable>) => void;
  onDelete: (id: string) => void;
  initialData?: OutletTable;
}

const TableModal = ({ isOpen, onClose, onSave, onDelete, initialData }: TableModalProps) => {
  const [formData, setFormData] = useState<Partial<OutletTable>>({
    name: '',
    seats: 2,
    minOrder: 0,
    type: 'Square' as any,
  });

  useEffect(() => {
    if (!isOpen) return;

    if (initialData) {
      const anyInit = initialData as any;
      setFormData({
        ...initialData,
        seats: Number(anyInit.seats ?? 0),
        minOrder: Number(anyInit.minOrder ?? anyInit.min_order ?? 0),
        type: (anyInit.type ?? 'Square') as TableShape,
      });
    } else {
      setFormData({ name: '', seats: 2, minOrder: 0, type: 'Square' as any });
    }
  }, [isOpen, initialData]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(formData);
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-fade-in">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-sm overflow-hidden">
        <div className="flex justify-between items-center p-4 border-b border-gray-100 bg-gray-50">
          <h3 className="text-lg font-bold text-gray-900">{initialData ? 'Edit Meja' : 'Tambah Meja'}</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Nama / Nomor Meja</label>
            <input
              required
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500"
              value={String(formData.name || '')}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="Contoh: 12, A1, VIP"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Tipe Meja</label>
            <select
              className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white"
              value={(formData as any).type || 'Square'}
              onChange={(e) => setFormData({ ...formData, type: e.target.value as any })}
            >
              <option value="Square">Kotak (Square)</option>
              <option value="Round">Bulat (Round)</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Jumlah Kursi</label>
              <input
                type="number"
                min="1"
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500"
                value={Number(formData.seats ?? 0)}
                onChange={(e) => setFormData({ ...formData, seats: Math.max(1, parseInt(e.target.value || '1', 10)) })}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Min. Tagihan</label>
              <div className="relative">
                <span className="absolute left-3 top-2 text-gray-500 text-sm">Rp</span>
                <input
                  type="number"
                  min="0"
                  className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500"
                  value={Number((formData as any).minOrder ?? 0)}
                  onChange={(e) => setFormData({ ...formData, minOrder: Math.max(0, parseInt(e.target.value || '0', 10)) })}
                  placeholder="0"
                />
              </div>
            </div>
          </div>

          <div className="flex gap-3 justify-end pt-4">
            {initialData && (
              <button
                type="button"
                onClick={() => {
                  if (initialData && window.confirm('Hapus meja ini?')) {
                    onDelete(initialData.id);
                    onClose();
                  }
                }}
                className="mr-auto text-red-600 hover:text-red-800 text-sm font-medium"
              >
                Hapus
              </button>
            )}
            <Button variant="secondary" type="button" onClick={onClose}>
              Batal
            </Button>
            <Button type="submit">Simpan</Button>
          </div>
        </form>
      </div>
    </div>
  );
};

type DragState = {
  dragging: boolean;
  tableId: string | null;
  pointerId: number | null;
  startClientX: number;
  startClientY: number;
  startX: number;
  startY: number;
  startW: number;
  startH: number;
};

export const TableLayoutPage = () => {
  const { id } = useParams(); // outletId
  const navigate = useNavigate();
  const { activeBusiness } = useAuth();

  const [outlet, setOutlet] = useState<Outlet | null>(null);

  const [sections, setSections] = useState<OutletSection[]>([]);
  const [tables, setTables] = useState<OutletTable[]>([]);
  const [activeSectionId, setActiveSectionId] = useState('');

  const [selectedTableId, setSelectedTableId] = useState<string | null>(null);
  const [zoomScale, setZoomScale] = useState(1);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const tablesRef = useRef<OutletTable[]>([]);
  const dragRef = useRef<DragState>({
    dragging: false,
    tableId: null,
    pointerId: null,
    startClientX: 0,
    startClientY: 0,
    startX: 0,
    startY: 0,
    startW: 0,
    startH: 0,
  });
  const saveTimerRef = useRef<number | null>(null);

  useEffect(() => {
    tablesRef.current = tables;
  }, [tables]);

  const normalizeId = (x: any) => (x == null ? '' : String(x));
  const pickOutletId = (obj: any) => normalizeId(obj?.outletId ?? obj?.outlet_id ?? obj?.outletID);
  const pickSectionId = (obj: any) => normalizeId(obj?.sectionId ?? obj?.section_id ?? obj?.sectionID);
  const pickMinOrder = (obj: any) => {
    const v = obj?.minOrder ?? obj?.min_order ?? 0;
    const n = Number(v);
    return Number.isFinite(n) ? n : 0;
  };
  const pickSeats = (obj: any) => {
    const v = obj?.seats ?? obj?.seat ?? obj?.capacity ?? 0;
    const n = Number(v);
    return Number.isFinite(n) ? n : 0;
  };
  const pickType = (obj: any): TableShape => {
    const raw = obj?.type ?? obj?.tableType ?? obj?.shape ?? obj?.table_type;
    const v = String(raw || '').toLowerCase();
    if (v === 'round' || v === 'circle' || v === 'bulat') return 'Round';
    return 'Square';
  };
  const clampNum = (v: any, min: number, fallback: number) => {
    const n = Number(v);
    if (!Number.isFinite(n)) return fallback;
    return Math.max(min, n);
  };

  // --- Load Data ---
  useEffect(() => {
    const fetchData = async () => {
      if (!id) return;

      const outletRes = await api.outlets.get(id);
      if (outletRes.data) setOutlet(outletRes.data as Outlet);

      const secRes = await api.sections.list({ businessId: activeBusiness?.id });
      const allSections = (secRes.data || []) as any[];
      const sectionData = allSections
        .map((s) => ({ ...s, outletId: pickOutletId(s) }))
        .filter((s) => pickOutletId(s) === id) as OutletSection[];

      setSections(sectionData);
      setActiveSectionId(sectionData.length > 0 ? sectionData[0].id : '');

      const tblRes = await api.tables.list({ businessId: activeBusiness?.id });
      const allTables = (tblRes.data || []) as any[];
      const tableData = allTables
        .map((t) => ({
          ...t,
          outletId: pickOutletId(t),
          sectionId: pickSectionId(t),
          seats: pickSeats(t),
          minOrder: pickMinOrder(t),
          type: pickType(t),
          x: clampNum(t?.x, 0, 100),
          y: clampNum(t?.y, 0, 100),
          w: clampNum(t?.w, 40, 80),
          h: clampNum(t?.h, 40, 80),
          status: (t?.status as any) || 'available',
        }))
        .filter((t) => pickOutletId(t) === id) as OutletTable[];

      setTables(tableData);
    };

    fetchData();
  }, [id, activeBusiness?.id]);

  const activeTables = useMemo(
    () => tables.filter((t: any) => normalizeId(t.sectionId) === normalizeId(activeSectionId)),
    [tables, activeSectionId]
  );

  const editingTable = selectedTableId ? (tables.find((t) => t.id === selectedTableId) as OutletTable | undefined) : undefined;

  const formatShortCurrency = (val: number) => {
    if (val >= 1000000) return `${(val / 1000000).toFixed(1)}jt`;
    if (val >= 1000) return `${(val / 1000).toFixed(0)}rb`;
    return String(val);
  };

  const flushSave = useCallback(async (tableId: string) => {
    const t = tablesRef.current.find((x: any) => String(x.id) === String(tableId)) as any;
    if (!t) return;
    await api.tables.update(tableId, {
      x: Number(t.x ?? 0),
      y: Number(t.y ?? 0),
      w: Number(t.w ?? 80),
      h: Number(t.h ?? 80),
    });
  }, []);

  const scheduleSave = useCallback(
    (tableId: string) => {
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = window.setTimeout(() => {
        flushSave(tableId);
        saveTimerRef.current = null;
      }, 250);
    },
    [flushSave]
  );

  // --- Drag (Pointer Events) ---
  const startDrag = (e: React.PointerEvent, tableId: string) => {
    if ((e.target as HTMLElement).closest('button, input, select')) return;

    e.preventDefault();
    e.stopPropagation();

    const table = tablesRef.current.find((t) => String((t as any).id) === String(tableId)) as any;
    if (!table) return;

    setSelectedTableId(tableId);

    dragRef.current = {
      dragging: true,
      tableId,
      pointerId: e.pointerId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startX: Number(table.x ?? 0),
      startY: Number(table.y ?? 0),
      startW: Number(table.w ?? 80),
      startH: Number(table.h ?? 80),
    };

    try {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    } catch {}
  };

  const onPointerMoveWindow = useCallback(
    (ev: PointerEvent) => {
      const d = dragRef.current;
      if (!d.dragging || !d.tableId) return;
      if (d.pointerId != null && ev.pointerId !== d.pointerId) return;

      const dx = (ev.clientX - d.startClientX) / zoomScale;
      const dy = (ev.clientY - d.startClientY) / zoomScale;

      setTables((prev) => {
        const next = prev.map((t: any) => {
          if (String(t.id) !== String(d.tableId)) return t;
          return {
            ...t,
            x: Math.max(0, d.startX + dx),
            y: Math.max(0, d.startY + dy),
          };
        }) as any;
        tablesRef.current = next as any;
        return next as any;
      });

      scheduleSave(d.tableId);
    },
    [zoomScale, scheduleSave]
  );

  const onPointerUpWindow = useCallback(
    async (ev: PointerEvent) => {
      const d = dragRef.current;
      if (!d.dragging || !d.tableId) return;
      if (d.pointerId != null && ev.pointerId !== d.pointerId) return;

      dragRef.current = {
        dragging: false,
        tableId: null,
        pointerId: null,
        startClientX: 0,
        startClientY: 0,
        startX: 0,
        startY: 0,
        startW: 0,
        startH: 0,
      };

      if (saveTimerRef.current) {
        window.clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }

      await flushSave(d.tableId);
    },
    [flushSave]
  );

  useEffect(() => {
    window.addEventListener('pointermove', onPointerMoveWindow);
    window.addEventListener('pointerup', onPointerUpWindow);
    window.addEventListener('pointercancel', onPointerUpWindow);
    return () => {
      window.removeEventListener('pointermove', onPointerMoveWindow);
      window.removeEventListener('pointerup', onPointerUpWindow);
      window.removeEventListener('pointercancel', onPointerUpWindow);
    };
  }, [onPointerMoveWindow, onPointerUpWindow]);

  const handleBackgroundMouseDown = (e: React.MouseEvent) => {
    if (e.target === containerRef.current) setSelectedTableId(null);
  };

  // --- Table Logic ---
  const handleAddTable = () => {
    if (!activeSectionId) {
      alert('Silakan buat atau pilih area (section) terlebih dahulu.');
      return;
    }
    setSelectedTableId(null);
    setIsModalOpen(true);
  };

  const handleSaveTable = async (data: Partial<OutletTable>) => {
    if (!id) return;

    const nextType: TableShape = pickType({ type: (data as any).type });

    if (selectedTableId) {
      const patch: any = {
        name: data.name,
        seats: data.seats,
        minOrder: (data as any).minOrder,
        type: nextType,
      };

      await api.tables.update(selectedTableId, patch);

      setTables((prev) => {
        const next = prev.map((t: any) => (String(t.id) === String(selectedTableId) ? ({ ...t, ...patch } as any) : t));
        tablesRef.current = next as any;
        return next as any;
      });
    } else {
      const payload: any = {
        businessId: activeBusiness?.id,
        outletId: id,
        sectionId: activeSectionId,
        x: 100,
        y: 100,
        w: 80,
        h: 80,
        name: data.name || 'New',
        type: nextType,
        seats: Number(data.seats ?? 2),
        minOrder: Number((data as any).minOrder ?? 0),
        status: 'available',
      };

      const res = await api.tables.create(payload);
      const created = res.data as any;

      const newTable: OutletTable = {
        ...(created as any),
        outletId: pickOutletId(created) || id,
        sectionId: pickSectionId(created) || activeSectionId,
        seats: pickSeats(created) || Number(payload.seats),
        minOrder: pickMinOrder(created) || Number(payload.minOrder),
        type: pickType(created ?? payload),
        x: clampNum(created?.x ?? payload.x, 0, payload.x),
        y: clampNum(created?.y ?? payload.y, 0, payload.y),
        w: clampNum(created?.w ?? payload.w, 40, payload.w),
        h: clampNum(created?.h ?? payload.h, 40, payload.h),
        status: created?.status || 'available',
      };

      setTables((prev) => {
        const next = [...prev, newTable] as any;
        tablesRef.current = next as any;
        return next as any;
      });
    }

    setIsModalOpen(false);
  };

  const handleDeleteTable = async (tableId: string) => {
    if (window.confirm('Hapus meja ini?')) {
      await api.tables.delete(tableId);
      setTables((prev) => {
        const next = prev.filter((t) => String(t.id) !== String(tableId));
        tablesRef.current = next as any;
        return next as any;
      });
      setSelectedTableId(null);
    }
  };

  const handleScaleTable = async (e: React.MouseEvent, tableId: string, direction: 'up' | 'down') => {
    e.stopPropagation();
    const table = (tablesRef.current.find((t: any) => String(t.id) === String(tableId)) as any) || null;
    if (!table) return;

    const step = 10;
    const newW = direction === 'up' ? Number(table.w ?? 80) + step : Math.max(40, Number(table.w ?? 80) - step);
    const newH = direction === 'up' ? Number(table.h ?? 80) + step : Math.max(40, Number(table.h ?? 80) - step);

    setTables((prev) => {
      const next = prev.map((t: any) => (String(t.id) === String(tableId) ? ({ ...t, w: newW, h: newH } as any) : t));
      tablesRef.current = next as any;
      return next as any;
    });

    await api.tables.update(tableId, { w: newW, h: newH });
  };

  // --- Section Logic ---
  const handleAddSection = async () => {
    if (!id) return;
    const name = window.prompt('Masukkan nama area baru (contoh: Rooftop, Lantai 2):');
    if (!name) return;

    const res = await api.sections.create({ businessId: activeBusiness?.id, outletId: id, name });
    const created = res.data as any;

    const newSection: OutletSection = {
      ...(created as any),
      outletId: pickOutletId(created) || id,
      businessId: (created as any).businessId ?? (created as any).business_id ?? activeBusiness?.id ?? '',
      name: created?.name ?? name,
    };

    setSections((prev) => [...prev, newSection]);
    setActiveSectionId(newSection.id);
  };

  const handleDeleteSection = async (sectionId: string) => {
    if (!window.confirm('Hapus area ini beserta semua meja di dalamnya?')) return;

    const tablesToDelete = tablesRef.current.filter((t: any) => normalizeId((t as any).sectionId) === normalizeId(sectionId));
    for (const t of tablesToDelete) {
      await api.tables.delete((t as any).id);
    }

    setTables((prev) => {
      const next = prev.filter((t: any) => normalizeId((t as any).sectionId) !== normalizeId(sectionId));
      tablesRef.current = next as any;
      return next as any;
    });

    await api.sections.delete(sectionId);

    const nextSections = sections.filter((s) => String(s.id) !== String(sectionId));
    setSections(nextSections);

    if (String(activeSectionId) === String(sectionId)) {
      setActiveSectionId(nextSections.length > 0 ? nextSections[0].id : '');
    }
    setSelectedTableId(null);
  };

  return (
    <div className="flex flex-col h-[calc(100vh-80px)]">
      <TableModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSaveTable}
        onDelete={handleDeleteTable}
        initialData={editingTable}
      />

      <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-4 mb-4 shrink-0">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate('/app/tables')} className="p-2 hover:bg-gray-100 rounded-full transition-colors text-gray-500">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
          </button>
          <div>
            <h2 className="text-2xl font-bold text-gray-900">{outlet ? outlet.name : 'Loading...'}</h2>
            <p className="text-gray-500 text-sm">Editor Tata Letak Meja</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button onClick={handleAddTable}>+ Tambah Meja</Button>
        </div>
      </div>

      <div className="flex items-center justify-between bg-white p-2 rounded-t-xl border border-gray-200 border-b-0 shrink-0">
        <div className="flex gap-1 overflow-x-auto scrollbar-hide">
          {sections.map((sec) => (
            <div key={sec.id} className="relative group flex items-center">
              <button
                onClick={() => {
                  setActiveSectionId(sec.id);
                  setSelectedTableId(null);
                }}
                className={`pl-4 pr-8 py-2 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
                  activeSectionId === sec.id ? 'bg-indigo-50 text-indigo-700' : 'text-gray-600 hover:bg-gray-50'
                }`}
              >
                {sec.name}
              </button>

              {activeSectionId === sec.id && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDeleteSection(sec.id);
                  }}
                  className="absolute right-2 top-1/2 -translate-x-1/2 p-1 text-gray-400 hover:text-red-600 rounded-full hover:bg-red-50 z-10"
                  title="Hapus Area"
                >
                  <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                    />
                  </svg>
                </button>
              )}
            </div>
          ))}

          <button
            onClick={handleAddSection}
            className="px-3 py-2 text-sm text-gray-400 hover:text-indigo-600 font-bold border border-dashed border-gray-300 rounded-lg hover:border-indigo-300 ml-1 transition-colors flex-shrink-0"
            title="Tambah Area Baru"
          >
            +
          </button>
        </div>

        <div className="flex items-center gap-2 px-2 border-l border-gray-200 ml-2">
          <button
            onClick={() => setZoomScale((s) => Math.max(0.5, Number((s - 0.1).toFixed(2))))}
            className="p-1 text-gray-500 hover:bg-gray-100 rounded"
            title="Zoom Out"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 12H4" />
            </svg>
          </button>
          <span className="text-xs font-mono w-10 text-center">{Math.round(zoomScale * 100)}%</span>
          <button
            onClick={() => setZoomScale((s) => Math.min(1.5, Number((s + 0.1).toFixed(2))))}
            className="p-1 text-gray-500 hover:bg-gray-100 rounded"
            title="Zoom In"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
          </button>
        </div>
      </div>

      <div
        className="flex-1 bg-gray-100 relative overflow-hidden border border-gray-200 rounded-b-xl select-none"
        ref={containerRef}
        onMouseDown={handleBackgroundMouseDown}
        style={{ touchAction: 'none' }}
      >
        <div
          className="absolute inset-0 pointer-events-none opacity-10"
          style={{
            backgroundImage: 'linear-gradient(#000 1px, transparent 1px), linear-gradient(90deg, #000 1px, transparent 1px)',
            backgroundSize: '20px 20px',
            transform: `scale(${zoomScale})`,
            transformOrigin: 'top left',
          }}
        />

        <div className="absolute inset-0 origin-top-left transition-transform duration-75 ease-out" style={{ transform: `scale(${zoomScale})` }}>
          {activeTables.map((tableAny) => {
            const table = tableAny as any;
            const isSelected = selectedTableId === table.id;
            const tableType: TableShape = pickType(table);

            return (
              <div
                key={table.id}
                onPointerDown={(e) => startDrag(e, table.id)}
                className={`absolute flex flex-col items-center justify-center cursor-move shadow-sm transition-shadow group ${
                  tableType === 'Round' ? 'rounded-full' : 'rounded-lg'
                } ${
                  isSelected
                    ? 'bg-orange-500 text-white ring-4 ring-orange-200 shadow-lg z-10'
                    : 'bg-white text-gray-800 border border-gray-300 hover:border-orange-400'
                }`}
                style={{
                  left: Number(table.x ?? 0),
                  top: Number(table.y ?? 0),
                  width: Number(table.w ?? 80),
                  height: Number(table.h ?? 80),
                }}
              >
                <span className="font-bold text-lg select-none pointer-events-none truncate max-w-full px-1">{table.name}</span>
                <span className={`text-[10px] select-none pointer-events-none ${isSelected ? 'text-orange-100' : 'text-gray-400'}`}>
                  {Number(table.seats ?? 0)} Seats
                </span>

                {Number(table.minOrder ?? 0) > 0 && (
                  <div
                    className={`absolute -bottom-5 text-[9px] font-bold px-1.5 py-0.5 rounded shadow-sm whitespace-nowrap ${
                      isSelected ? 'bg-orange-700 text-white' : 'bg-green-100 text-green-700 border border-green-200'
                    }`}
                  >
                    Min: {formatShortCurrency(Number(table.minOrder ?? 0))}
                  </div>
                )}

                {isSelected && (
                  <div
                    className="absolute -top-12 left-1/2 -translate-x-1/2 flex items-center gap-1 bg-white shadow-xl rounded-lg p-1 border border-gray-200 z-50 cursor-default"
                    onPointerDown={(e) => e.stopPropagation()}
                    onMouseDown={(e) => e.stopPropagation()}
                  >
                    <button
                      onClick={(e) => handleScaleTable(e, table.id, 'down')}
                      className="w-8 h-8 flex items-center justify-center rounded hover:bg-gray-100 text-gray-600 font-bold"
                      title="Perkecil"
                    >
                      -
                    </button>
                    <button
                      onClick={(e) => handleScaleTable(e, table.id, 'up')}
                      className="w-8 h-8 flex items-center justify-center rounded hover:bg-gray-100 text-gray-600 font-bold"
                      title="Perbesar"
                    >
                      +
                    </button>
                    <div className="w-px h-5 bg-gray-200 mx-1"></div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setIsModalOpen(true);
                      }}
                      className="w-8 h-8 flex items-center justify-center rounded hover:bg-indigo-50 text-indigo-600"
                      title="Edit Detail"
                    >
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"
                        />
                      </svg>
                    </button>
                    <button
                      onPointerDown={(e) => e.stopPropagation()}
                      onMouseDown={(e) => e.stopPropagation()}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteTable(table.id);
                      }}
                      className="w-8 h-8 flex items-center justify-center rounded hover:bg-red-50 text-red-500"
                      title="Hapus Meja"
                    >
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                        />
                      </svg>
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {(!activeSectionId || activeTables.length === 0) && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="text-center text-gray-400">
              <p className="text-lg font-medium">{!activeSectionId ? 'Belum ada area' : 'Area Kosong'}</p>
              <p className="text-sm">{!activeSectionId ? "Klik '+' untuk membuat area baru." : "Klik '+ Tambah Meja' untuk mengisi layout."}</p>
            </div>
          </div>
        )}
      </div>

      <div className="mt-2 text-xs text-gray-500 flex justify-between">
        <span>Klik meja untuk memilih. Drag meja untuk memindahkan. Posisi otomatis tersimpan.</span>
        <span>
          {activeTables.length} Meja di {sections.find((s) => s.id === activeSectionId)?.name || '-'}
        </span>
      </div>
    </div>
  );
};
