// src/pages/QRConfigPage.tsx
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button } from '../components/Button';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Catalog, Outlet, OutletSection, OutletTable, TableFees } from '../types';
import { QRCodeCanvas } from 'qrcode.react';

const DEFAULT_FEES: TableFees = {
  service: { enabled: true, value: 5 },
  tax: { enabled: true, value: 10 },
  custom: []
};

const deepClone = <T,>(v: T): T => JSON.parse(JSON.stringify(v));

const normalizeFees = (fees?: TableFees | null): TableFees => {
  const f = fees ? deepClone(fees) : deepClone(DEFAULT_FEES);
  if (!f.service) f.service = { enabled: true, value: 5 };
  if (!f.tax) f.tax = { enabled: true, value: 10 };
  if (!Array.isArray(f.custom)) f.custom = [];
  return f;
};

const COLORS = [
  { name: 'Pink', bg: 'bg-[#d946ef]', text: 'text-[#d946ef]', hex: '#d946ef' },
  { name: 'Blue', bg: 'bg-blue-600', text: 'text-blue-600', hex: '#2563eb' },
  { name: 'Orange', bg: 'bg-orange-500', text: 'text-orange-500', hex: '#f97316' },
  { name: 'Green', bg: 'bg-emerald-600', text: 'text-emerald-600', hex: '#059669' }
];

// ---------- MODALS ----------
type CustomFee = { id: string; name: string; value: number; type: 'percent' | 'fixed' };

const TableFeesModal = ({
  isOpen,
  onClose,
  fees,
  onSave
}: {
  isOpen: boolean;
  onClose: () => void;
  fees: TableFees;
  onSave: (f: TableFees) => void;
}) => {
  const [localFees, setLocalFees] = useState<TableFees>(normalizeFees(fees));

  useEffect(() => {
    if (isOpen) setLocalFees(normalizeFees(fees));
  }, [fees, isOpen]);

  if (!isOpen) return null;

  const addCustomFee = () => {
    const newFee: CustomFee = { id: `cf-${Date.now()}`, name: '', value: 0, type: 'fixed' };
    setLocalFees((prev) => ({ ...prev, custom: [...(prev.custom || []), newFee] }));
  };

  const updateCustomFee = (id: string, field: keyof CustomFee, value: any) => {
    setLocalFees((prev) => ({
      ...prev,
      custom: (prev.custom || []).map((cf: any) => (cf.id === id ? { ...cf, [field]: value } : cf))
    }));
  };

  const removeCustomFee = (id: string) => {
    setLocalFees((prev) => ({ ...prev, custom: (prev.custom || []).filter((cf: any) => cf.id !== id) }));
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-fade-in">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh]">
        <div className="flex justify-between items-center p-4 border-b border-gray-100 bg-gray-50">
          <h3 className="font-bold text-gray-900">Atur Biaya & Pajak</h3>
          <button onClick={onClose}>
            <svg className="w-5 h-5 text-gray-400" viewBox="0 0 24 24" fill="none" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="p-6 space-y-6 overflow-y-auto">
          <div className="bg-blue-50/50 p-4 rounded-xl border border-blue-100">
            <div className="flex items-center justify-between mb-2">
              <label className="flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  className="rounded text-indigo-600 focus:ring-indigo-500 h-4 w-4"
                  checked={!!localFees.service?.enabled}
                  onChange={(e) => setLocalFees({ ...localFees, service: { ...localFees.service, enabled: e.target.checked } })}
                />
                <span className="ml-2 text-sm font-bold text-gray-900">Service Fee (Layanan)</span>
              </label>
            </div>
            <div className="pl-6">
              <div className="relative max-w-[120px]">
                <input
                  type="number"
                  min="0"
                  disabled={!localFees.service?.enabled}
                  value={Number(localFees.service?.value ?? 0)}
                  onChange={(e) => setLocalFees({ ...localFees, service: { ...localFees.service, value: Number(e.target.value) } })}
                  className="w-full pl-3 pr-8 py-2 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500 text-right disabled:bg-gray-100 disabled:text-gray-400"
                />
                <span className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-500 text-sm font-bold">%</span>
              </div>
              <p className="text-xs text-gray-500 mt-1">Dihitung dari subtotal pesanan.</p>
            </div>
          </div>

          <div className="bg-orange-50/50 p-4 rounded-xl border border-orange-100">
            <div className="flex items-center justify-between mb-2">
              <label className="flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  className="rounded text-indigo-600 focus:ring-indigo-500 h-4 w-4"
                  checked={!!localFees.tax?.enabled}
                  onChange={(e) => setLocalFees({ ...localFees, tax: { ...localFees.tax, enabled: e.target.checked } })}
                />
                <span className="ml-2 text-sm font-bold text-gray-900">Pajak (Tax / PB1)</span>
              </label>
            </div>
            <div className="pl-6">
              <div className="relative max-w-[120px]">
                <input
                  type="number"
                  min="0"
                  disabled={!localFees.tax?.enabled}
                  value={Number(localFees.tax?.value ?? 0)}
                  onChange={(e) => setLocalFees({ ...localFees, tax: { ...localFees.tax, value: Number(e.target.value) } })}
                  className="w-full pl-3 pr-8 py-2 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500 text-right disabled:bg-gray-100 disabled:text-gray-400"
                />
                <span className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-500 text-sm font-bold">%</span>
              </div>
              <p className="text-xs text-gray-500 mt-1">Biasanya 10% atau 11%. Dikenakan setelah Service Fee.</p>
            </div>
          </div>

          <div>
            <div className="flex justify-between items-center mb-3">
              <h4 className="text-sm font-bold text-gray-900">Biaya Tambahan Lainnya</h4>
              <button onClick={addCustomFee} className="text-xs flex items-center gap-1 text-indigo-600 hover:text-indigo-800 font-medium">
                <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                Tambah Biaya
              </button>
            </div>

            {(localFees.custom || []).length === 0 ? (
              <div className="text-center py-4 bg-gray-50 rounded-lg border border-dashed border-gray-200 text-xs text-gray-400">
                Tidak ada biaya tambahan.
              </div>
            ) : (
              <div className="space-y-3">
                {(localFees.custom || []).map((fee: any) => (
                  <div key={fee.id} className="flex gap-2 items-start">
                    <div className="flex-1">
                      <input
                        placeholder="Nama Biaya (mis: VIP Room)"
                        value={fee.name}
                        onChange={(e) => updateCustomFee(fee.id, 'name', e.target.value)}
                        className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm"
                      />
                    </div>
                    <div className="w-24">
                      <select
                        value={fee.type}
                        onChange={(e) => updateCustomFee(fee.id, 'type', e.target.value)}
                        className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm bg-white"
                      >
                        <option value="percent">Persen %</option>
                        <option value="fixed">Rupiah Rp</option>
                      </select>
                    </div>
                    <div className="w-28 relative">
                      <input
                        type="number"
                        value={fee.value}
                        onChange={(e) => updateCustomFee(fee.id, 'value', Number(e.target.value))}
                        className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm text-right"
                        placeholder="0"
                      />
                    </div>
                    <button onClick={() => removeCustomFee(fee.id)} className="p-1.5 text-gray-400 hover:text-red-500 rounded hover:bg-red-50 mt-0.5">
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="p-4 border-t border-gray-100 flex justify-end gap-2 bg-gray-50">
          <Button variant="secondary" onClick={onClose}>
            Batal
          </Button>
          <Button
            onClick={() => {
              onSave(normalizeFees(localFees));
              onClose();
            }}
          >
            Simpan Konfigurasi
          </Button>
        </div>
      </div>
    </div>
  );
};

function downloadDataUrl(filename: string, dataUrl: string) {
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

function clampText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number) {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let t = text;
  while (t.length > 0 && ctx.measureText(t + '…').width > maxWidth) {
    t = t.slice(0, -1);
  }
  return t.length ? t + '…' : text;
}

const TableQRModal = ({
  isOpen,
  onClose,
  tableName,
  url
}: {
  isOpen: boolean;
  onClose: () => void;
  tableName: string;
  url: string;
}) => {
  const [designMode, setDesignMode] = useState<'default' | 'custom'>('default');
  const [selectedColor, setSelectedColor] = useState(COLORS[2]); // default orange biar match brand

  // preview QR (for UI)
  const qrCanvasRef = useRef<HTMLCanvasElement | null>(null);
  // export QR (high-res, for download)
  const exportQrCanvasRef = useRef<HTMLCanvasElement | null>(null);

  if (!isOpen) return null;

  const handleDownload = async () => {
    // Prefer the high-res QR for export
    const qrCanvas = exportQrCanvasRef.current || qrCanvasRef.current;
    if (!qrCanvas) {
      alert('QR belum siap. Coba lagi ya.');
      return;
    }

    // Export canvas size
    const size = 900;
    const sidebarW = 150;
    const padding = 60;

    // Left content width (area before orange sidebar)
    const leftW = size - sidebarW;

    const exportCanvas = document.createElement('canvas');
    exportCanvas.width = size;
    exportCanvas.height = size;
    const ctx = exportCanvas.getContext('2d');
    if (!ctx) return;

    // background putih
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, size, size);

    // sidebar color
    ctx.fillStyle = selectedColor.hex;
    ctx.fillRect(size - sidebarW, 0, sidebarW, size);

    // tulisan sidebar
    ctx.save();
    ctx.translate(size - sidebarW / 2, size / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 52px system-ui, -apple-system, Segoe UI, Roboto, Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('PESAN DI SINI', 0, 0);
    ctx.restore();

    // header kiri
    ctx.fillStyle = '#111827';
    ctx.font = '800 26px system-ui, -apple-system, Segoe UI, Roboto, Arial';
    ctx.textAlign = 'left';
    ctx.fillText('Orderin', padding, 70);

    ctx.fillStyle = '#6B7280';
    ctx.font = '700 16px system-ui, -apple-system, Segoe UI, Roboto, Arial';
    ctx.fillText('QR untuk pemesanan meja', padding, 100);

    // ✅ Center the QR inside the left area
    const qrSize = 460;
    const qrX = Math.round((leftW - qrSize) / 2);
    const qrY = 150;

    // frame
    ctx.fillStyle = '#111827';
    ctx.fillRect(qrX - 14, qrY - 14, qrSize + 28, qrSize + 28);
    // white border
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(qrX - 6, qrY - 6, qrSize + 12, qrSize + 12);

    // ✅ draw QR crisp (no smoothing)
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(qrCanvas, qrX, qrY, qrSize, qrSize);
    ctx.imageSmoothingEnabled = true;

    // ✅ Center the 3 steps under the QR
    const steps = ['Scan', 'Pesan', 'Bayar'];
    const stepY = qrY + qrSize + 70;

    const centerX = leftW / 2;
    const stepGap = 150;
    const positions = [centerX - stepGap, centerX, centerX + stepGap];

    for (let i = 0; i < steps.length; i++) {
      const cx = positions[i];

      // circle
      ctx.fillStyle = selectedColor.hex;
      ctx.beginPath();
      ctx.arc(cx, stepY, 22, 0, Math.PI * 2);
      ctx.fill();

      // number
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '900 18px system-ui, -apple-system, Segoe UI, Roboto, Arial';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(i + 1), cx, stepY);

      // label
      ctx.fillStyle = '#6B7280';
      ctx.font = '800 14px system-ui, -apple-system, Segoe UI, Roboto, Arial';
      ctx.textAlign = 'center';
      ctx.fillText(steps[i].toUpperCase(), cx, stepY + 42);
    }

    // footer meja
    ctx.fillStyle = '#9CA3AF';
    ctx.font = '900 16px system-ui, -apple-system, Segoe UI, Roboto, Arial';
    ctx.textAlign = 'left';
    ctx.fillText('MEJA NO.', padding, size - 150);

    ctx.fillStyle = '#111827';
    ctx.font = '950 92px system-ui, -apple-system, Segoe UI, Roboto, Arial';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    const safeName = clampText(ctx, String(tableName), leftW - padding - 20);
    ctx.fillText(safeName, padding, size - 60);

    const dataUrl = exportCanvas.toDataURL('image/png');
    downloadDataUrl(`QR-Meja-${tableName}.png`, dataUrl);
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-fade-in">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl overflow-hidden flex flex-col md:flex-row h-[90vh] md:h-auto md:max-h-[800px]">
        <div className="flex-1 bg-gray-100 p-8 flex flex-col items-center justify-center border-r border-gray-200 relative">
          <h3 className="absolute top-4 left-4 text-xs font-bold text-gray-400 uppercase tracking-widest">
            Live Preview (9x9 cm)
          </h3>

          <div className="relative shadow-2xl rounded-3xl overflow-hidden bg-white w-[340px] h-[340px] shrink-0 transform transition-all duration-300 hover:scale-[1.02]">
            {designMode === 'default' ? (
              <div className="flex h-full w-full">
                <div className="flex-1 p-5 flex flex-col items-center justify-between relative z-10">
                  <div className="w-full flex justify-between items-start">
                    <div className="text-[10px] font-bold text-gray-800 leading-tight">
                      QR
                      <br />
                      <span className="text-gray-400 font-normal">Order Link</span>
                    </div>
                    <div className="font-bold text-lg text-gray-800 tracking-tight">Orderin</div>
                  </div>

                  <div className="flex flex-col items-center gap-2">
                    <div className="w-40 h-40 bg-gray-900 rounded-xl p-1.5 relative flex items-center justify-center">
                      <div className="bg-white rounded-lg p-2">
                        {/* ✅ Preview QR (small on screen) */}
                        <QRCodeCanvas
                          value={url}
                          size={140}
                          level="H"
                          includeMargin
                          // @ts-ignore
                          ref={(node: any) => {
                            if (node && node.tagName === 'CANVAS') qrCanvasRef.current = node as HTMLCanvasElement;
                          }}
                        />

                        {/* ✅ Hidden high-res QR for export (same value) */}
                        <div className="absolute -left-[99999px] -top-[99999px] opacity-0 pointer-events-none">
                          <QRCodeCanvas
                            value={url}
                            size={460}          // match export draw size (no upscaling = crisp)
                            level="H"
                            includeMargin
                            // @ts-ignore
                            ref={(node: any) => {
                              if (node && node.tagName === 'CANVAS') exportQrCanvasRef.current = node as HTMLCanvasElement;
                            }}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="flex gap-4 mt-1">
                      {['Scan', 'Pesan', 'Bayar'].map((label, idx) => (
                        <div key={label} className="flex flex-col items-center gap-1">
                          <div
                            className={`w-6 h-6 rounded-full ${selectedColor.bg} text-white flex items-center justify-center text-[10px] font-bold`}
                          >
                            {idx + 1}
                          </div>
                          <span className="text-[8px] font-bold text-gray-500 uppercase">{label}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="w-full flex items-end gap-1">
                    <div className="flex flex-col">
                      <span className="text-[10px] text-gray-400 font-bold uppercase">Meja No.</span>
                      <span className="text-5xl font-black text-gray-800 leading-none -mb-1">{tableName}</span>
                    </div>
                  </div>
                </div>

                <div className={`w-14 ${selectedColor.bg} h-full flex items-center justify-center relative overflow-hidden`}>
                  <div className="absolute inset-0 bg-black/10" />
                  <div
                    className="text-white font-black text-xl tracking-widest whitespace-nowrap drop-shadow-md transform rotate-180"
                    style={{ writingMode: 'vertical-rl' }}
                  >
                    PESAN DI SINI
                  </div>
                  <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex flex-col gap-1 opacity-50">
                    <div className="w-1 h-1 bg-white rounded-full" />
                    <div className="w-1 h-1 bg-white rounded-full" />
                    <div className="w-1 h-1 bg-white rounded-full" />
                  </div>
                </div>
              </div>
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center bg-gray-50 text-gray-400 border-2 border-dashed border-gray-300 m-2 rounded-2xl">
                <svg className="w-10 h-10 mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                  />
                </svg>
                <span className="text-sm font-medium">Custom Design Preview</span>
              </div>
            )}
          </div>

          <p className="text-gray-400 text-xs mt-6 text-center max-w-xs">
            Ukuran cetak optimal <strong>9cm x 9cm</strong>. Material disarankan: Akrilik atau Sticker Vinyl.
          </p>
        </div>

        <div className="w-full md:w-96 bg-white p-6 flex flex-col overflow-y-auto">
          {/* ... REST OF YOUR RIGHT PANEL STAYS THE SAME ... */}
          <div className="mb-6 flex justify-between items-center">
            <h3 className="font-bold text-xl text-gray-900">Desain QR</h3>
            <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full text-gray-500">
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <div className="flex bg-gray-100 p-1 rounded-lg mb-6">
            <button
              onClick={() => setDesignMode('default')}
              className={`flex-1 py-2 text-sm font-medium rounded-md transition-all ${
                designMode === 'default' ? 'bg-white text-indigo-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              Template Default
            </button>
            <button
              onClick={() => setDesignMode('custom')}
              className={`flex-1 py-2 text-sm font-medium rounded-md transition-all ${
                designMode === 'custom' ? 'bg-white text-indigo-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              Custom Upload
            </button>
          </div>

          {designMode === 'default' && (
            <div className="space-y-6 flex-1">
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-3">Warna Tema</label>
                <div className="flex gap-3">
                  {COLORS.map((c) => (
                    <button
                      key={c.name}
                      onClick={() => setSelectedColor(c)}
                      className={`w-10 h-10 rounded-full ${c.bg} shadow-sm border-2 transition-all ${
                        selectedColor.name === c.name ? 'border-gray-900 scale-110 ring-2 ring-offset-2 ring-gray-200' : 'border-transparent hover:scale-105'
                      }`}
                      title={c.name}
                    />
                  ))}
                </div>
              </div>

              <div className="p-4 bg-blue-50 border border-blue-100 rounded-xl text-sm text-blue-800">
                <p className="font-bold mb-1">Tip Cetak</p>
                <p className="text-xs opacity-90">
                  Gunakan bahan yang tahan air dan mudah dibersihkan. Pastikan QR Code tidak terlipat atau tergores.
                </p>
              </div>

              <div className="p-3 bg-gray-50 border border-gray-200 rounded-lg text-xs text-gray-600 break-all">
                <div className="font-bold text-gray-700 mb-1">QR Value</div>
                {url}
              </div>
            </div>
          )}

          {designMode === 'custom' && (
            <div className="flex-1 flex flex-col items-center justify-center border-2 border-dashed border-gray-200 rounded-xl p-6 bg-gray-50">
              <Button variant="secondary" className="mb-2">
                Upload Desain .PNG
              </Button>
              <p className="text-xs text-gray-400 text-center">Nanti bisa ditambah, untuk sekarang QR default sudah valid.</p>
            </div>
          )}

          <div className="mt-8 space-y-3 pt-6 border-t border-gray-100">
            <Button fullWidth className="h-12 text-base shadow-lg shadow-indigo-200" onClick={handleDownload}>
              Download PNG
            </Button>

            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => window.open(url, '_blank')}
                className="px-4 py-2.5 rounded-lg border border-gray-300 bg-white text-gray-700 font-medium hover:bg-gray-50 text-sm flex items-center justify-center gap-2"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                </svg>
                Buka Link
              </button>
              <button
                onClick={() => alert('Orderin Team will contact you shortly!')}
                className="px-4 py-2.5 rounded-lg border border-indigo-200 bg-indigo-50 text-indigo-700 font-medium hover:bg-indigo-100 text-sm flex items-center justify-center gap-2"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
                Pesan Cetak
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const BulkActionModal = ({
  isOpen,
  onClose,
  count,
  catalogs,
  onApply
}: {
  isOpen: boolean;
  onClose: () => void;
  count: number;
  catalogs: Catalog[];
  onApply: (updates: Partial<OutletTable>) => void;
}) => {
  const [minOrder, setMinOrder] = useState('');
  const [catalogId, setCatalogId] = useState('');

  const [updateFees, setUpdateFees] = useState(false);
  const [fees, setFees] = useState<TableFees>(deepClone(DEFAULT_FEES));

  useEffect(() => {
    if (!isOpen) return;
    setMinOrder('');
    setCatalogId('');
    setUpdateFees(false);
    setFees(deepClone(DEFAULT_FEES));
  }, [isOpen]);

  if (!isOpen) return null;

  const addCustomFee = () => {
    const newFee: CustomFee = { id: `cf-${Date.now()}`, name: '', value: 0, type: 'fixed' };
    setFees((prev) => ({ ...prev, custom: [...(prev.custom || []), newFee] }));
  };

  const updateCustomFee = (id: string, field: keyof CustomFee, value: any) => {
    setFees((prev) => ({
      ...prev,
      custom: (prev.custom || []).map((cf: any) => (cf.id === id ? { ...cf, [field]: value } : cf))
    }));
  };

  const removeCustomFee = (id: string) => setFees((prev) => ({ ...prev, custom: (prev.custom || []).filter((cf: any) => cf.id !== id) }));

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-fade-in">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh]">
        <div className="p-4 border-b border-gray-100">
          <h3 className="font-bold text-gray-900">Edit Massal ({count} Meja)</h3>
        </div>

        <div className="p-6 space-y-6 overflow-y-auto">
          <div className="space-y-4">
            <div className="p-3 bg-blue-50 text-blue-700 text-xs rounded-lg">
              Hanya isi field yang ingin diubah. Biarkan kosong jika tidak ingin mengubah data yang ada.
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Katalog</label>
                <select className="w-full px-3 py-2 border rounded-lg text-sm bg-white" value={catalogId} onChange={(e) => setCatalogId(e.target.value)}>
                  <option value="">-- Tidak Berubah --</option>
                  {catalogs.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Min Tagihan</label>
                <input
                  type="number"
                  placeholder="-- Tidak Berubah --"
                  className="w-full px-3 py-2 border rounded-lg text-sm"
                  value={minOrder}
                  onChange={(e) => setMinOrder(e.target.value)}
                />
              </div>
            </div>
          </div>

          <hr className="border-gray-100" />

          <div>
            <div className="flex items-center gap-2 mb-4">
              <input
                type="checkbox"
                id="toggleUpdateFees"
                checked={updateFees}
                onChange={(e) => setUpdateFees(e.target.checked)}
                className="rounded text-indigo-600 focus:ring-indigo-500 h-4 w-4"
              />
              <label htmlFor="toggleUpdateFees" className="text-sm font-bold text-gray-900 select-none cursor-pointer">
                Update Pajak & Biaya
              </label>
            </div>

            {updateFees && (
              <div className="space-y-4 pl-6 border-l-2 border-indigo-100 animate-fade-in">
                <div className="flex items-center justify-between">
                  <label className="flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      className="rounded text-indigo-600 h-4 w-4"
                      checked={fees.service.enabled}
                      onChange={(e) => setFees({ ...fees, service: { ...fees.service, enabled: e.target.checked } })}
                    />
                    <span className="ml-2 text-sm text-gray-700">Service Fee (%)</span>
                  </label>
                  <input
                    type="number"
                    min="0"
                    disabled={!fees.service.enabled}
                    value={fees.service.value}
                    onChange={(e) => setFees({ ...fees, service: { ...fees.service, value: Number(e.target.value) } })}
                    className="w-20 px-2 py-1 border rounded text-right text-sm"
                  />
                </div>

                <div className="flex items-center justify-between">
                  <label className="flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      className="rounded text-indigo-600 h-4 w-4"
                      checked={fees.tax.enabled}
                      onChange={(e) => setFees({ ...fees, tax: { ...fees.tax, enabled: e.target.checked } })}
                    />
                    <span className="ml-2 text-sm text-gray-700">Pajak / PB1 (%)</span>
                  </label>
                  <input
                    type="number"
                    min="0"
                    disabled={!fees.tax.enabled}
                    value={fees.tax.value}
                    onChange={(e) => setFees({ ...fees, tax: { ...fees.tax, value: Number(e.target.value) } })}
                    className="w-20 px-2 py-1 border rounded text-right text-sm"
                  />
                </div>

                <div>
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-sm font-medium text-gray-700">Biaya Tambahan Lain</span>
                    <button onClick={addCustomFee} className="text-xs text-indigo-600 font-medium hover:underline">
                      + Tambah
                    </button>
                  </div>

                  {(fees.custom || []).map((fee: any) => (
                    <div key={fee.id} className="flex gap-2 mb-2">
                      <input
                        placeholder="Nama"
                        value={fee.name}
                        onChange={(e) => updateCustomFee(fee.id, 'name', e.target.value)}
                        className="flex-1 px-2 py-1 border rounded text-sm"
                      />
                      <select
                        value={fee.type}
                        onChange={(e) => updateCustomFee(fee.id, 'type', e.target.value)}
                        className="w-20 px-1 py-1 border rounded text-sm bg-white"
                      >
                        <option value="percent">%</option>
                        <option value="fixed">Rp</option>
                      </select>
                      <input
                        type="number"
                        value={fee.value}
                        onChange={(e) => updateCustomFee(fee.id, 'value', Number(e.target.value))}
                        className="w-20 px-2 py-1 border rounded text-sm text-right"
                      />
                      <button onClick={() => removeCustomFee(fee.id)} className="text-red-500 hover:text-red-700">
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    </div>
                  ))}

                  {(fees.custom || []).length === 0 && <p className="text-xs text-gray-400 italic">Tidak ada biaya tambahan.</p>}
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="p-4 border-t border-gray-100 flex justify-end gap-2 bg-gray-50">
          <Button variant="secondary" onClick={onClose}>
            Batal
          </Button>
          <Button
            onClick={() => {
              const updates: Partial<OutletTable> = {};
              if (minOrder !== '') updates.minOrder = Number(minOrder);
              if (catalogId) updates.catalogId = catalogId;
              if (updateFees) updates.fees = normalizeFees(fees);
              onApply(updates);
              onClose();
            }}
          >
            Terapkan Update
          </Button>
        </div>
      </div>
    </div>
  );
};

// ---------- PAGE ----------
type RowVM = OutletTable & { sectionName: string };

// build URL yang dipakai QR & tombol "Buka Link" (HARUS sama)
function buildTableUrl(outletCode: string, tableName: string) {
  const base = (import.meta as any)?.env?.VITE_POS_BASE_URL || 'https://qr-orderin.bikinin.ai';
  const oc = encodeURIComponent(String(outletCode || ''));
  const tn = encodeURIComponent(String(tableName || ''));
  return `${base.replace(/\/+$/, '')}/${oc}/${tn}`;
}

export const QRConfigPage = () => {
  const { channelId, outletId } = useParams();
  const navigate = useNavigate();
  const { activeBusiness } = useAuth();

  const businessId = activeBusiness?.id;

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [outlet, setOutlet] = useState<Outlet | null>(null);
  const [catalogs, setCatalogs] = useState<Catalog[]>([]);
  const [sections, setSections] = useState<OutletSection[]>([]);
  const [tables, setTables] = useState<RowVM[]>([]);
  const [dirtyIds, setDirtyIds] = useState<Set<string>>(new Set());

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const [feesModal, setFeesModal] = useState<{ isOpen: boolean; tableId: string } | null>(null);
  const [qrModal, setQrModal] = useState<{ isOpen: boolean; tableId: string; name: string } | null>(null);
  const [bulkModalOpen, setBulkModalOpen] = useState(false);

  const sectionNameById = useMemo(() => {
    const map = new Map<string, string>();
    for (const s of sections) map.set(s.id, s.name);
    return map;
  }, [sections]);

  const renderFeeSummary = (fees: TableFees) => {
    const f = normalizeFees(fees);
    const parts: string[] = [];
    if (f.service.enabled) parts.push(`Svc ${f.service.value}%`);
    if (f.tax.enabled) parts.push(`Tax ${f.tax.value}%`);
    if ((f.custom || []).length > 0) parts.push(`+${f.custom.length} Lainnya`);
    return parts.length ? parts.join(', ') : 'Tidak ada biaya';
  };

  useEffect(() => {
    let mounted = true;

    const load = async () => {
      if (!businessId || !outletId) return;

      setLoading(true);
      setError(null);

      try {
        const [outletRes, catalogsRes, sectionsRes, tablesRes] = await Promise.all([
          api.outlets.get(outletId),
          api.catalogs.list({ businessId }),
          api.sections.list({ businessId, outletId }),
          api.tables.list({ businessId, outletId })
        ]);

        if (!mounted) return;

        const o = outletRes.data || null;
        const cats = catalogsRes.data || [];
        const secs = sectionsRes.data || [];
        const tbls = (tablesRes.data || []) as OutletTable[];

        setOutlet(o as any);
        setCatalogs(cats as any);
        setSections(secs as any);

        const secMap = new Map<string, string>();
        for (const s of secs as any[]) secMap.set(s.id, s.name);

        const finalVM: RowVM[] = tbls.map((t) => ({
          ...t,
          catalogId: (t as any).catalogId || (cats[0]?.id ?? ''),
          fees: normalizeFees((t as any).fees),
          minOrder: Number((t as any).minOrder ?? 0),
          sectionName: secMap.get((t as any).sectionId || '') || 'Main Area'
        }));

        setTables(finalVM);
        setSelectedIds(new Set());
        setDirtyIds(new Set());
      } catch (e: any) {
        if (!mounted) return;
        setError(e?.message || 'Gagal memuat data');
      } finally {
        if (!mounted) return;
        setLoading(false);
      }
    };

    load();

    return () => {
      mounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [businessId, outletId]);

  const markDirty = (id: string) => {
    setDirtyIds((prev) => {
      const next = new Set(prev);
      next.add(id);
      return next;
    });
  };

  const updateTableLocal = (id: string, patch: Partial<RowVM>) => {
    setTables((prev) => prev.map((t) => (t.id === id ? { ...t, ...patch } : t)));
    markDirty(id);
  };

  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) setSelectedIds(new Set(tables.map((t) => t.id)));
    else setSelectedIds(new Set());
  };

  const handleSelectOne = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleBulkUpdate = (updates: Partial<OutletTable>) => {
    setTables((prev) =>
      prev.map((t) => {
        if (!selectedIds.has(t.id)) return t;
        const next = { ...t, ...(updates as any) };
        return {
          ...next,
          fees: normalizeFees((next as any).fees),
          minOrder: Number((next as any).minOrder ?? 0)
        };
      })
    );

    setDirtyIds((prev) => {
      const next = new Set(prev);
      for (const id of selectedIds) next.add(id);
      return next;
    });

    setSelectedIds(new Set());
  };

  const handleSave = async () => {
    if (!businessId || !outletId) return;
    if (dirtyIds.size === 0) return;

    setSaving(true);
    setError(null);

    try {
      const dirty = tables.filter((t) => dirtyIds.has(t.id));
      await Promise.all(
        dirty.map((t) =>
          api.tables.update(t.id, {
            name: t.name,
            minOrder: Number((t as any).minOrder ?? 0),
            catalogId: (t as any).catalogId || '',
            fees: normalizeFees((t as any).fees),
            businessId: (t as any).businessId,
            outletId: (t as any).outletId,
            sectionId: (t as any).sectionId ?? null
          } as any)
        )
      );

      setDirtyIds(new Set());
      alert('Disimpan!');
    } catch (e: any) {
      setError(e?.message || 'Gagal menyimpan perubahan');
    } finally {
      setSaving(false);
    }
  };

  if (!businessId) return <div className="p-6">Business not selected</div>;
  if (loading) return <div className="p-6">Loading...</div>;
  if (!outlet) return <div className="p-6">Outlet not found</div>;

  const allSelected = tables.length > 0 && selectedIds.size === tables.length;

  return (
    <div className="space-y-6">
      {feesModal && (
        <TableFeesModal
          isOpen={feesModal.isOpen}
          onClose={() => setFeesModal(null)}
          fees={tables.find((t) => t.id === feesModal.tableId)?.fees || deepClone(DEFAULT_FEES)}
          onSave={(newFees) => updateTableLocal(feesModal.tableId, { fees: normalizeFees(newFees) })}
        />
      )}

      {qrModal && (
        <TableQRModal
          isOpen={qrModal.isOpen}
          onClose={() => setQrModal(null)}
          tableName={qrModal.name}
          url={buildTableUrl(outlet.code as any, qrModal.name)}
        />
      )}

      <BulkActionModal isOpen={bulkModalOpen} onClose={() => setBulkModalOpen(false)} count={selectedIds.size} catalogs={catalogs} onApply={handleBulkUpdate} />

      <header className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-4">
          <button onClick={() => navigate(`/app/channels/${channelId}`)} className="p-2 hover:bg-gray-100 rounded-full transition-colors text-gray-500">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
          </button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Konfigurasi Meja & QR</h1>
            <p className="text-sm text-gray-500">
              {outlet.name} • {outlet.address}
            </p>
          </div>
        </div>

        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => navigate(`/app/tables/${outletId}`)}>
            Atur Layout Visual
          </Button>
          <Button onClick={handleSave} disabled={saving || dirtyIds.size === 0}>
            {saving ? 'Menyimpan...' : dirtyIds.size === 0 ? 'Tersimpan' : 'Simpan Perubahan'}
          </Button>
        </div>
      </header>

      {error && <div className="p-3 bg-red-50 border border-red-100 rounded-lg text-sm text-red-700">{error}</div>}

      {selectedIds.size > 0 && (
        <div className="mb-4 p-3 bg-indigo-50 border border-indigo-100 rounded-lg flex justify-between items-center animate-fade-in">
          <span className="text-sm text-indigo-800 font-medium">{selectedIds.size} meja dipilih</span>
          <button
            onClick={() => setBulkModalOpen(true)}
            className="text-sm bg-white border border-indigo-200 text-indigo-700 px-3 py-1.5 rounded-lg font-medium hover:bg-indigo-50 transition-colors"
          >
            Edit Massal
          </button>
        </div>
      )}

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 w-10">
                  <input type="checkbox" className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500" checked={allSelected} onChange={handleSelectAll} />
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">No. Meja</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Area</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Min Tagihan</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-48">Katalog Menu</th>
                <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Pajak & Biaya</th>
                <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">QR Code</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-200 bg-white">
              {tables.map((table) => (
                <tr key={table.id} className={`hover:bg-gray-50 transition-colors ${selectedIds.has(table.id) ? 'bg-indigo-50/40' : ''}`}>
                  <td className="px-4 py-3 text-center">
                    <input
                      type="checkbox"
                      className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                      checked={selectedIds.has(table.id)}
                      onChange={() => handleSelectOne(table.id)}
                    />
                  </td>

                  <td className="px-4 py-3">
                    <input
                      type="text"
                      value={table.name}
                      onChange={(e) => updateTableLocal(table.id, { name: e.target.value })}
                      className="w-16 px-2 py-1 text-sm border border-gray-300 rounded text-center font-bold text-gray-900"
                    />
                  </td>

                  <td className="px-4 py-3 text-sm text-gray-600">{table.sectionName}</td>

                  <td className="px-4 py-3">
                    <div className="relative max-w-[140px]">
                      <span className="absolute left-2 top-1.5 text-xs text-gray-500">Rp</span>
                      <input
                        type="number"
                        min="0"
                        value={Number((table as any).minOrder ?? 0)}
                        onChange={(e) => updateTableLocal(table.id, { minOrder: Number(e.target.value) } as any)}
                        className="w-full pl-7 pr-2 py-1 text-sm border border-gray-300 rounded focus:ring-indigo-500 focus:border-indigo-500"
                      />
                    </div>
                  </td>

                  <td className="px-4 py-3">
                    <select
                      value={(table as any).catalogId || ''}
                      onChange={(e) => updateTableLocal(table.id, { catalogId: e.target.value } as any)}
                      className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:ring-indigo-500 focus:border-indigo-500 bg-white"
                    >
                      {catalogs.map((cat) => (
                        <option key={cat.id} value={cat.id}>
                          {cat.name}
                        </option>
                      ))}
                    </select>
                  </td>

                  <td className="px-4 py-3 text-center">
                    <button
                      onClick={() => setFeesModal({ isOpen: true, tableId: table.id })}
                      className="text-xs font-medium text-indigo-600 hover:text-indigo-800 hover:bg-indigo-50 px-3 py-1 rounded-full border border-indigo-200 transition-colors"
                    >
                      {renderFeeSummary(normalizeFees((table as any).fees))}
                    </button>
                  </td>

                  <td className="px-4 py-3 text-center">
                    <button onClick={() => setQrModal({ isOpen: true, tableId: table.id, name: table.name })} className="text-gray-400 hover:text-gray-900 transition-colors">
                      <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z"
                        />
                      </svg>
                    </button>
                  </td>
                </tr>
              ))}

              {tables.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-sm text-gray-400">
                    Belum ada meja untuk outlet ini.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
