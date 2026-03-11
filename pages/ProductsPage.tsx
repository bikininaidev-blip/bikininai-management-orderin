import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/Button';
import { useAuth } from '../context/AuthContext';
import { useResource } from '../hooks/useResource';
import { api } from '../services/api';
import type { Catalog, Product } from '../types';

const ITEMS_PER_PAGE = 10;

// --- MOCK RECIPE DATA FOR DISPLAY (still UI-only placeholder) ---
const MOCK_RECIPES_COSTS: Record<string, number> = {
  '1': 12500,
  '3': 1200,
  '6': 18000
};

// --- MODALS ---

interface BulkConfirmationModalProps {
  isOpen: boolean;
  onClose: () => void;
  action: 'archive' | 'delete' | 'activate';
  count: number;
  itemName?: string;
  onConfirm: () => void;
}

const BulkConfirmationModal = ({ isOpen, onClose, action, count, itemName, onConfirm }: BulkConfirmationModalProps) => {
  if (!isOpen) return null;

  const title = action === 'delete' ? 'Hapus Menu?' : action === 'archive' ? 'Arsipkan Menu?' : 'Aktifkan Menu?';

  let message = '';
  if (action === 'delete') {
    message = itemName
      ? `Apakah Anda yakin ingin menghapus "${itemName}" secara permanen? Tindakan ini tidak bisa dibatalkan.`
      : `Apakah Anda yakin ingin menghapus ${count} menu yang dipilih secara permanen?`;
  } else if (action === 'archive') {
    message = itemName
      ? `Menu "${itemName}" akan dinonaktifkan dan disembunyikan dari POS.`
      : `${count} menu yang dipilih akan dinonaktifkan dan disembunyikan dari POS.`;
  }

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-fade-in">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-sm overflow-hidden p-6 text-center">
        <div
          className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 ${
            action === 'delete' ? 'bg-red-100' : 'bg-orange-100'
          }`}
        >
          <svg
            className={`w-8 h-8 ${action === 'delete' ? 'text-red-600' : 'text-orange-600'}`}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d={
                action === 'delete'
                  ? 'M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16'
                  : 'M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4'
              }
            />
          </svg>
        </div>
        <h3 className="text-lg font-bold text-gray-900 mb-2">{title}</h3>
        <p className="text-sm text-gray-600 mb-6">{message}</p>
        <div className="flex gap-3">
          <Button variant="secondary" onClick={onClose} fullWidth>
            Batal
          </Button>
          <Button
            onClick={onConfirm}
            fullWidth
            className={action === 'delete' ? 'bg-red-600 hover:bg-red-700 text-white' : 'bg-orange-600 hover:bg-orange-700 text-white'}
          >
            Ya, {action === 'delete' ? 'Hapus' : 'Arsipkan'}
          </Button>
        </div>
      </div>
    </div>
  );
};

// --- Catalog List Modal ---
const CatalogListModal = ({
  isOpen,
  onClose,
  productCatalogs,
  availableCatalogs,
  itemName,
  basePrice
}: {
  isOpen: boolean;
  onClose: () => void;
  productCatalogs: string[];
  availableCatalogs: Catalog[];
  itemName: string;
  basePrice: number;
}) => {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  useEffect(() => {
    if (isOpen) {
      setSearchQuery('');
      setCurrentPage(1);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const getPriceForCatalog = (catalogName: string) => {
    if (catalogName.toLowerCase().includes('online')) return basePrice * 1.2;
    return basePrice;
  };

  const filteredCatalogs = availableCatalogs.filter((c) => c.name.toLowerCase().includes(searchQuery.toLowerCase()));
  const totalPages = Math.ceil(filteredCatalogs.length / itemsPerPage);
  const paginatedCatalogs = filteredCatalogs.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-fade-in">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-lg overflow-hidden flex flex-col max-h-[80vh]">
        <div className="flex justify-between items-center p-4 border-b border-gray-100 bg-gray-50">
          <div>
            <h3 className="text-lg font-bold text-gray-900">Ketersediaan Katalog</h3>
            <p className="text-xs text-gray-500">{itemName}</p>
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
              <svg className="w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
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
              placeholder="Cari katalog..."
              className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-indigo-500 focus:border-indigo-500 bg-gray-50 focus:bg-white"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {filteredCatalogs.length === 0 ? (
            <div className="p-8 text-center text-gray-500 text-sm">Tidak ada katalog yang sesuai.</div>
          ) : (
            <table className="min-w-full divide-y divide-gray-100">
              <thead className="bg-gray-50 sticky top-0">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Nama Katalog</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Harga Menu</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider w-16">Edit</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-100">
                {paginatedCatalogs.map((catalog) => {
                  const finalPrice = getPriceForCatalog(catalog.name);
                  const isMarkup = finalPrice > basePrice;
                  const isAssigned = productCatalogs.includes(catalog.id);

                  return (
                    <tr key={catalog.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-4 py-3 w-10 text-center">
                        {isAssigned ? (
                          <svg className="w-5 h-5 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                          </svg>
                        ) : (
                          <div className="w-4 h-4 border-2 border-gray-300 rounded-full mx-auto"></div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-sm font-medium text-gray-900">{catalog.name}</td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex flex-col items-end">
                          <span className="text-sm font-mono font-bold text-gray-900">Rp {finalPrice.toLocaleString()}</span>
                          {isMarkup && (
                            <span className="text-[10px] text-orange-600 bg-orange-50 px-1.5 rounded">+ Markup</span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() => navigate(`/app/catalogs/${catalog.id}`)}
                          className="text-gray-400 hover:text-indigo-600 transition-colors p-1.5 rounded-lg hover:bg-indigo-50"
                          title="Edit Harga di Katalog Ini"
                        >
                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                            />
                          </svg>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        <div className="p-4 border-t border-gray-100 bg-gray-50 flex items-center justify-between">
          <div className="text-xs text-gray-500">
            Page {currentPage} of {totalPages || 1}
          </div>
          <div className="flex gap-2">
            <Button
              variant="secondary"
              className="!px-2 !py-1 text-xs"
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
            >
              Prev
            </Button>
            <Button
              variant="secondary"
              className="!px-2 !py-1 text-xs"
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage >= totalPages}
            >
              Next
            </Button>
            <Button onClick={onClose} className="!px-3 !py-1 text-xs ml-2">
              Tutup
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

const FeatureDevelopmentModal = ({ isOpen, onClose }: any) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/40 p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-gray-900">Fitur dalam Pengembangan</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-700">
            +
          </button>
        </div>
        <p className="text-sm text-gray-600 mt-2">Fitur ini akan segera hadir.</p>
        <div className="mt-5">
          <Button onClick={onClose} fullWidth>
            Oke
          </Button>
        </div>
      </div>
    </div>
  );
};

// ------------------ AI IMPORT MODAL (image import stays as image) ------------------

type AIImportedItem = Omit<Product, 'id' | 'businessId'> & { id?: string };
type ImportProgress = {
  percent: number;
  stage: string;
  current: number;
  total: number;
};

const readFileAsBase64 = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file'));
    reader.onload = () => {
      const result = reader.result?.toString() || '';
      // result: data:image/png;base64,xxxx
      const base64 = result.split(',')[1] || '';
      resolve(base64);
    };
    reader.readAsDataURL(file);
  });

const safeJsonParse = (text: string) => {
  // try strict json
  try {
    return JSON.parse(text);
  } catch {}
  // try extract first json block
  const m = text.match(/\[[\s\S]*\]|\{[\s\S]*\}/);
  if (m?.[0]) {
    try {
      return JSON.parse(m[0]);
    } catch {}
  }
  return null;
};

const TERTIARY_ITEM_KEYWORDS = [
  'add on',
  'add-on',
  'addon',
  'tambahan',
  'topping',
  'toping',
  'pelengkap',
  'bungkus',
  'packing',
  'packaging',
  'kemasan',
  'plastik',
  'es batu',
  'ice cube',
  'sendok',
  'garpu',
  'sedotan',
  'sambal',
  'saus',
  'tisu',
  'tissue'
];

const normalizeSkuCandidate = (value: string) =>
  value
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);

const buildSkuSeedFromName = (name: string, fallbackIndex: number) => {
  const slug = String(name || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 24);
  return slug ? `SKU-${slug}` : `SKU-AI-${fallbackIndex}`;
};

const ensureUniqueSku = ({
  suggestedSku,
  name,
  fallbackIndex,
  usedSkuKeys
}: {
  suggestedSku: string;
  name: string;
  fallbackIndex: number;
  usedSkuKeys: Set<string>;
}) => {
  const normalizedSuggested = normalizeSkuCandidate(suggestedSku);
  const baseSeed = normalizedSuggested || buildSkuSeedFromName(name, fallbackIndex);
  const base = normalizeSkuCandidate(baseSeed) || `SKU-AI-${fallbackIndex}`;

  let candidate = base;
  let counter = 2;

  while (usedSkuKeys.has(candidate.toLowerCase())) {
    const suffix = `-${counter}`;
    const trimmedBase = base.slice(0, Math.max(1, 48 - suffix.length));
    candidate = `${trimmedBase}${suffix}`;
    counter += 1;
  }

  usedSkuKeys.add(candidate.toLowerCase());
  return candidate;
};

const isLikelyTertiaryItem = ({
  name,
  category,
  subCategory,
  description
}: {
  name: string;
  category: string;
  subCategory: string;
  description?: string;
}) => {
  const haystack = `${name} ${category} ${subCategory} ${description || ''}`.toLowerCase();
  return TERTIARY_ITEM_KEYWORDS.some((keyword) => haystack.includes(keyword));
};

const parseImportedPrice = (rawPrice: unknown) => {
  if (typeof rawPrice === 'number' && Number.isFinite(rawPrice)) return rawPrice;

  const raw = String(rawPrice ?? '').trim().toLowerCase();
  if (!raw) return 0;

  const compact = raw.replace(/\s+/g, '');
  const ribuanMatch = compact.match(/^(\d+(?:[.,]\d+)?)\s*(k|rb|ribu)$/i);
  if (ribuanMatch) {
    const num = Number(ribuanMatch[1].replace(',', '.'));
    if (Number.isFinite(num)) return Math.round(num * 1000);
  }

  const digits = compact.replace(/[^\d]/g, '');
  if (!digits) return 0;
  return Number(digits);
};

const normalizePriceForIndonesia = ({
  rawPrice,
  name,
  category,
  subCategory,
  description
}: {
  rawPrice: unknown;
  name: string;
  category: string;
  subCategory: string;
  description?: string;
}) => {
  const parsed = Math.round(parseImportedPrice(rawPrice));
  if (!Number.isFinite(parsed) || parsed < 0) return 0;
  if (parsed === 0 || parsed >= 1000) return parsed;
  if (isLikelyTertiaryItem({ name, category, subCategory, description })) return parsed;
  return parsed * 1000;
};

const GEMINI_TEXT_MODEL = ((import.meta as any).env?.VITE_GEMINI_TEXT_MODEL as string | undefined) || 'gemini-2.5-flash';
const AI_IMAGE_MODEL = ((import.meta as any).env?.VITE_GEMINI_IMAGE_MODEL as string | undefined) || 'imagen-4.0-generate-001';

const toModelPathSegment = (model: string) => {
  const normalized = (model || '').replace(/^models\//, '').trim();
  if (!/^[A-Za-z0-9._-]+$/.test(normalized)) {
    throw new Error('Nama model AI tidak valid.');
  }
  return normalized;
};

const parseGeminiError = (status: number, payload: any) =>
  payload?.error?.message || payload?.message || `Permintaan AI gagal (${status}).`;

const callGeminiGenerateContentFromProxy = async ({
  model,
  prompt,
  imageBase64,
  mimeType
}: {
  model: string;
  prompt: string;
  imageBase64: string;
  mimeType: string;
}) => {
  const modelSegment = toModelPathSegment(model);
  const response = await fetch(`/api-proxy/v1beta/models/${modelSegment}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [
        {
          role: 'user',
          parts: [
            { text: prompt },
            {
              inlineData: {
                mimeType: mimeType || 'image/png',
                data: imageBase64
              }
            }
          ]
        }
      ]
    })
  });

  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(parseGeminiError(response.status, payload));
  }
  return payload;
};

const callGeminiGenerateImageFromProxy = async ({
  model,
  prompt
}: {
  model: string;
  prompt: string;
}) => {
  const modelSegment = toModelPathSegment(model);
  const response = await fetch(`/api-proxy/v1beta/models/${modelSegment}:predict`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      instances: [{ prompt }],
      parameters: {
        sampleCount: 1,
        aspectRatio: '1:1',
        outputOptions: {
          mimeType: 'image/jpeg',
          compressionQuality: 88
        }
      }
    })
  });

  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(parseGeminiError(response.status, payload));
  }

  const generated = payload?.predictions?.find((item: any) => typeof item?.bytesBase64Encoded === 'string');
  if (!generated?.bytesBase64Encoded) return undefined;

  return {
    imageBytes: generated.bytesBase64Encoded as string,
    mimeType: (generated?.mimeType as string | undefined) || 'image/jpeg'
  };
};

const sanitizePathPart = (value: string) =>
  (value || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60) || 'item';

const inferExtFromMime = (mimeType: string) => {
  if (mimeType.includes('png')) return 'png';
  if (mimeType.includes('webp')) return 'webp';
  return 'jpg';
};

const base64ToFile = (base64: string, fileName: string, mimeType: string) => {
  const normalized = (base64 || '').replace(/\s/g, '');
  const binary = atob(normalized);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return new File([bytes], fileName, { type: mimeType });
};

const escapeSvgText = (value: string) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const createPlaceholderImageDataUrl = (name: string, category: string) => {
  const source = `${name}${category}`;
  let hash = 0;
  for (let i = 0; i < source.length; i += 1) hash = (hash << 5) - hash + source.charCodeAt(i);

  const palettes = [
    { from: '#0EA5E9', to: '#2563EB' },
    { from: '#10B981', to: '#059669' },
    { from: '#F97316', to: '#EA580C' },
    { from: '#EC4899', to: '#DB2777' },
    { from: '#64748B', to: '#475569' }
  ];
  const pick = palettes[Math.abs(hash) % palettes.length];
  const title = escapeSvgText((name || 'Menu').slice(0, 28));
  const cat = escapeSvgText((category || 'General').slice(0, 24));

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${pick.from}"/><stop offset="100%" stop-color="${pick.to}"/></linearGradient></defs>
<rect width="1024" height="1024" fill="url(#g)"/>
<circle cx="860" cy="170" r="140" fill="#ffffff22"/>
<circle cx="140" cy="890" r="180" fill="#ffffff18"/>
<text x="512" y="470" text-anchor="middle" fill="#ffffff" font-family="Arial, sans-serif" font-size="78" font-weight="700">${title}</text>
<text x="512" y="560" text-anchor="middle" fill="#ffffffcc" font-family="Arial, sans-serif" font-size="40">${cat}</text>
</svg>`;

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
};

const createItemImagePrompt = (item: AIImportedItem) =>
  [
    'Create a professional food or drink product photo for restaurant menu usage.',
    `Menu item name: ${item.name}.`,
    `Category: ${item.category}.`,
    item.description ? `Description: ${item.description}.` : '',
    'Style: centered plate or cup, clean composition, realistic studio lighting, high detail.',
    'No text, no watermark, no logo, no human hands, no packaging brand.'
  ]
    .filter(Boolean)
    .join(' ');

const generateAndUploadItemImage = async ({
  item,
  businessId
}: {
  item: AIImportedItem;
  businessId: string;
}) => {
  const prompt = createItemImagePrompt(item);
  const generated = await callGeminiGenerateImageFromProxy({
    model: AI_IMAGE_MODEL,
    prompt
  });

  const imageBytes = generated?.imageBytes;
  const mimeType = generated?.mimeType || 'image/jpeg';
  if (!imageBytes) return undefined;

  const ext = inferExtFromMime(mimeType);
  const safeName = sanitizePathPart(item.name);
  const now = Date.now();
  const fileName = `${safeName}-${now}.${ext}`;
  const uploadPath = `products/ai-import/${businessId}/${fileName}`;
  const file = base64ToFile(imageBytes, fileName, mimeType);
  return await api.storage.upload('item_menu', uploadPath, file);
};

const MenuImportModal = ({
  isOpen,
  onClose,
  onSuccess,
  existingCategories,
  existingProducts,
  businessId
}: {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (items: Product[]) => void;
  existingCategories: string[];
  existingProducts: Product[];
  businessId?: string;
}) => {
  const { activeBusiness } = useAuth();
  const [file, setFile] = useState<File | null>(null);
  const [isWorking, setIsWorking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState<ImportProgress | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>('');

  useEffect(() => {
    if (!file) {
      setPreviewUrl('');
      return;
    }
    const objectUrl = URL.createObjectURL(file);
    setPreviewUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [file]);

  // âœ… IMPORTANT: image import stays as image (file input) â€” unchanged conceptually.
  if (!isOpen) return null;

  const canRun = !!(businessId || activeBusiness?.id);
  const setImportProgress = (percent: number, stage: string, current = 0, total = 0) => {
    const clamped = Math.max(0, Math.min(100, Math.round(percent)));
    setProgress({ percent: clamped, stage, current, total });
  };

  const runAI = async () => {
    setError(null);
    setImportProgress(1, 'Menyiapkan import...', 0, 0);

    if (!canRun) {
      setError('Tidak ada bisnis aktif.');
      return;
    }
    if (!file) {
      setError('Silakan pilih gambar menu terlebih dahulu.');
      return;
    }

    setImportProgress(5, 'Membaca gambar menu...', 0, 0);
    setIsWorking(true);

    try {
      const base64 = await readFileAsBase64(file);
      const categoryHints = (existingCategories || [])
        .filter((cat) => cat && cat !== 'All')
        .slice(0, 30)
        .join(', ');

      // NOTE: keep prompt minimal but strict for JSON
      const prompt = `
Kamu adalah asisten ekstraksi menu restoran dari gambar (foto/scan).
Output WAJIB JSON array tanpa markdown, tanpa komentar.

Schema per item:
{
  "sku": "SKU-XXX (boleh kosong tapi disarankan unik)",
  "name": "Nama menu",
  "category": "Kategori utama (contoh: Makanan/Minuman/Snack)",
  "subCategory": "Sub kategori (contoh: General)",
  "description": "opsional",
  "catalogs": ["CAT-001", "CAT-002"] (boleh kosong jika tidak diketahui),
  "price": number (Rupiah, integer),
  "status": "active" | "inactive",
  "image": "" (kosong saja)
}

Aturan:
- price harus angka (tanpa Rp, tanpa titik/koma)
- status default "active"
- sku boleh di-generate seperti "SKU-AI-<urut>"
- Jangan mengulang menu yang sama.
- Jika harga terlalu kecil (contoh 29, 35, 120), asumsikan rupiah ribuan (29000, 35000, 120000) kecuali item tambahan kecil seperti bungkus/es batu.
- Jika kategori tidak jelas -> "General".
- Jika subCategory tidak jelas -> "General".
- catalogs boleh [].
${categoryHints ? `- Jika memungkinkan, gunakan kategori yang sudah ada: ${categoryHints}.` : ''}

Sekarang ekstrak dari gambar berikut.
`;

      const startedAt = Date.now();
      setImportProgress(15, 'Mengekstrak daftar menu dari gambar...', 0, 0);

      const resp = await callGeminiGenerateContentFromProxy({
        model: GEMINI_TEXT_MODEL,
        prompt,
        imageBase64: base64,
        mimeType: file.type || 'image/png'
      });

      const text =
        (resp as any)?.text ??
        ((resp as any)?.candidates?.[0]?.content?.parts
          ?.map((p: any) => (typeof p?.text === 'string' ? p.text : ''))
          .join('') ?? '');
      const parsed = safeJsonParse(text);

      if (!parsed || !Array.isArray(parsed)) {
        throw new Error('AI tidak mengembalikan JSON array yang valid.');
      }

      setImportProgress(30, 'Membersihkan hasil ekstraksi...', 0, 0);

      // Normalize + de-dupe vs existingProducts by name+category
      const cleaned: AIImportedItem[] = parsed
        .map((it: any, idx: number) => {
          const name = String(it?.name ?? '').trim();
          const category = String(it?.category ?? '').trim() || 'General';
          const subCategory = String(it?.subCategory ?? '').trim() || 'General';
          const description = it?.description ? String(it.description) : undefined;
          const priceNum = normalizePriceForIndonesia({
            rawPrice: it?.price,
            name,
            category,
            subCategory,
            description
          });
          const sku = String(it?.sku ?? '').trim() || `SKU-AI-${idx + 1}`;
          const status: "active" | "inactive" = it?.status === 'inactive' ? 'inactive' : 'active';

          return {
            sku,
            name,
            category,
            subCategory,
            description,
            catalogs: Array.isArray(it?.catalogs) ? it.catalogs.map((x: any) => String(x)) : [],
            price: Number.isFinite(priceNum) ? priceNum : 0,
            status,
            image: it?.image ? String(it.image) : undefined
          };
        })
        .filter((it) => it.name);

      const seen = new Set<string>();
      const deduped = cleaned.filter((it) => {
        const key = `${it.category}__${it.subCategory}__${it.name}`.toLowerCase();
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });

      const existingKey = new Set(
        (existingProducts ?? []).map((p) => `${p.category}__${p.subCategory}__${p.name}`.toLowerCase())
      );
      const finalItems = deduped.filter((it) => !existingKey.has(`${it.category}__${it.subCategory}__${it.name}`.toLowerCase()));
      const usedSkuKeys = new Set(
        (existingProducts ?? [])
          .map((p) => String(p?.sku ?? '').trim().toLowerCase())
          .filter(Boolean)
      );
      const finalItemsWithUniqueSku = finalItems.map((it, idx) => ({
        ...it,
        sku: ensureUniqueSku({
          suggestedSku: it.sku,
          name: it.name,
          fallbackIndex: idx + 1,
          usedSkuKeys
        })
      }));

      const bizId = businessId || activeBusiness!.id;
      if (!finalItemsWithUniqueSku.length) {
        setImportProgress(100, 'Tidak ada menu baru untuk diimport.', 0, 0);
        setError('Semua item pada gambar sudah ada, atau AI tidak menemukan item baru.');
        return;
      }

      const created: Product[] = [];
      const totalSteps = Math.max(finalItemsWithUniqueSku.length * 2, 1);
      let completedSteps = 0;
      const updateLoopProgress = (stage: string, current: number, total: number) => {
        const percent = 35 + (completedSteps / totalSteps) * 60;
        setImportProgress(percent, stage, current, total);
      };

      for (let index = 0; index < finalItemsWithUniqueSku.length; index += 1) {
        const item = finalItemsWithUniqueSku[index];
        const itemNo = index + 1;

        updateLoopProgress(`Membuat gambar ${itemNo}/${finalItemsWithUniqueSku.length}: ${item.name}`, itemNo, finalItemsWithUniqueSku.length);
        let imageUrl = item.image;
        if (!imageUrl) {
          try {
            imageUrl = await generateAndUploadItemImage({
              item,
              businessId: bizId
            });
          } catch (imgErr) {
            console.warn('[AI Import] Image generation failed:', item.name, imgErr);
          }
        }
        if (!imageUrl) imageUrl = createPlaceholderImageDataUrl(item.name, item.category);
        completedSteps += 1;

        updateLoopProgress(`Menyimpan menu ${itemNo}/${finalItemsWithUniqueSku.length}: ${item.name}`, itemNo, finalItemsWithUniqueSku.length);
        const row: Partial<Product> = {
          businessId: bizId,
          sku: item.sku,
          name: item.name,
          category: item.category,
          subCategory: item.subCategory,
          description: item.description,
          catalogs: item.catalogs,
          price: item.price,
          status: item.status,
          image: imageUrl
        };

        const res = await api.products.create(row as any);
        if (res?.data) created.push(res.data as Product);
        completedSteps += 1;
      }

      // (Optional) log AI usage locally to ai_usage table (best-effort)
      setImportProgress(97, 'Mencatat penggunaan AI...', finalItemsWithUniqueSku.length, finalItemsWithUniqueSku.length);
      try {
        await api.aiUsage.create({
          business_id: bizId,
          user_id: 'unknown',
          timestamp: new Date().toISOString(),
          model_name: `${GEMINI_TEXT_MODEL} + ${AI_IMAGE_MODEL}`,
          context: 'menu_import_image',
          prompt_text: 'menu_import_image',
          input_tokens: 0,
          output_tokens: 0,
          total_tokens: 0,
          estimated_cost_idr: 0,
          latency_ms: Date.now() - startedAt
        } as any);
      } catch {}

      setImportProgress(100, 'Import selesai.', finalItemsWithUniqueSku.length, finalItemsWithUniqueSku.length);
      onSuccess(created);
      setFile(null);
      setProgress(null);
      onClose();
    } catch (e: any) {
      setError(e?.message || 'Gagal import via AI');
    } finally {
      setIsWorking(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-fade-in">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-lg overflow-hidden">
        <div className="flex items-center justify-between p-4 border-b border-gray-100 bg-gray-50">
          <div>
            <h3 className="text-lg font-bold text-gray-900">Import Menu via AI</h3>
            <p className="text-xs text-gray-500">Upload gambar menu (foto / scan) untuk diekstrak.</p>
          </div>
          <button
            onClick={() => {
              if (!isWorking) onClose();
            }}
            disabled={isWorking}
            className={`text-gray-400 hover:text-gray-700 ${isWorking ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            x
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="border border-dashed border-gray-300 rounded-xl p-4 bg-gray-50">
            <div className="flex items-center justify-between gap-3">
              <div className="text-sm">
                <div className="font-medium text-gray-900">Gambar menu</div>
                <div className="text-gray-500 text-xs">{file ? file.name : 'Belum ada file dipilih'}</div>
              </div>

              <label className="inline-flex items-center px-3 py-2 rounded-lg bg-white border border-gray-300 text-sm cursor-pointer hover:bg-gray-50">
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    setFile(e.target.files?.[0] || null);
                    setError(null);
                    setProgress(null);
                  }}
                />
                Pilih Gambar
              </label>
            </div>

            {previewUrl && (
              <div className="mt-3 rounded-lg overflow-hidden border border-gray-200 bg-white">
                <img src={previewUrl} alt="Preview" className="w-full max-h-64 object-contain" />
              </div>
            )}
          </div>

          {progress && (
            <div className="bg-indigo-50 border border-indigo-100 rounded-lg p-3">
              <div className="flex items-center justify-between text-xs font-medium text-indigo-900 gap-3">
                <span className="truncate">{progress.stage}</span>
                <span>{progress.percent}%</span>
              </div>
              <div className="mt-2 h-2 bg-indigo-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-indigo-500 to-blue-500 transition-all duration-300"
                  style={{ width: `${progress.percent}%` }}
                />
              </div>
              {progress.total > 0 && (
                <div className="mt-1 text-[11px] text-indigo-700">
                  Item {Math.min(progress.current, progress.total)} / {progress.total}
                </div>
              )}
            </div>
          )}

          {error && <div className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-lg p-3">{error}</div>}

          <div className="flex gap-2 justify-end">
            <Button
              variant="secondary"
              onClick={() => {
                if (!isWorking) onClose();
              }}
              disabled={isWorking}
            >
              Batal
            </Button>
            <Button onClick={runAI} disabled={isWorking}>
              {isWorking ? `Memproses ${progress?.percent ?? 0}%...` : 'Import'}
            </Button>
          </div>

          <div className="text-[11px] text-gray-500 leading-relaxed">
            Tips: Pastikan gambar jelas (teks terbaca). Jika format harga pakai titik/koma, AI akan coba normalisasi jadi angka.
          </div>
        </div>
      </div>
    </div>
  );
};

// ------------------ PAGE ------------------

export const ProductsPage = () => {
  const navigate = useNavigate();
  const { activeBusiness } = useAuth();

  // âœ… Centralized data (no direct mockSupabase usage in page)
  const {
    data: products,
    loading: productsLoading,
    error: productsError,
    update: updateProduct,
    deleteMany: deleteManyProducts,
    setData: setProducts
  } = useResource<Product>('products');

  const { data: catalogs } = useResource<Catalog>('catalogs');

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  const [activeFilters, setActiveFilters] = useState({
    category: 'All',
    subCategory: 'All',
    status: 'all',
    catalog: 'All',
    priceMin: '',
    priceMax: ''
  });

  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [tempFilters, setTempFilters] = useState(activeFilters);
  const filterRef = useRef<HTMLDivElement>(null);

  const [isDevModalOpen, setIsDevModalOpen] = useState(false);
  const [isAIModalOpen, setIsAIModalOpen] = useState(false);

  // Close filter popup on click outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (filterRef.current && !filterRef.current.contains(event.target as Node)) setIsFilterOpen(false);
    }
    if (isFilterOpen) document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isFilterOpen]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, activeFilters]);

  const openFilters = () => {
    setTempFilters(activeFilters);
    setIsFilterOpen(true);
  };

  const applyFilters = () => {
    setActiveFilters(tempFilters);
    setIsFilterOpen(false);
  };

  const resetTempFilters = () => {
    setTempFilters({
      category: 'All',
      subCategory: 'All',
      status: 'all',
      catalog: 'All',
      priceMin: '',
      priceMax: ''
    });
  };

  // Bulk Action State
  const [bulkModal, setBulkModal] = useState<{
    isOpen: boolean;
    action: 'archive' | 'delete' | 'activate';
    itemId?: string;
    itemName?: string;
    count?: number;
  }>({ isOpen: false, action: 'archive', count: 0 });

  // Catalog modal
  const [catalogModal, setCatalogModal] = useState<{
    isOpen: boolean;
    itemId: string;
    itemName: string;
    productCatalogs: string[];
    basePrice: number;
  } | null>(null);

  const categories = useMemo(() => ['All', ...Array.from(new Set((products ?? []).map((p) => p.category))).filter(Boolean)], [products]);

  const tempSubCategories = useMemo(() => {
    if (tempFilters.category === 'All') return ['All'];
    const subs = (products ?? [])
      .filter((p) => p.category === tempFilters.category)
      .map((p) => p.subCategory)
      .filter(Boolean);
    return ['All', ...Array.from(new Set(subs))];
  }, [products, tempFilters.category]);

  const filteredProducts = useMemo(() => {
    const list = (products ?? []).filter((product) => {
      // extra safety: activeBusiness scope
      if (activeBusiness && product.businessId !== activeBusiness.id) return false;

      const matchesSearch =
        product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        product.sku.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesCategory = activeFilters.category === 'All' || product.category === activeFilters.category;
      const matchesSubCategory = activeFilters.subCategory === 'All' || product.subCategory === activeFilters.subCategory;
      const matchesStatus = activeFilters.status === 'all' || product.status === activeFilters.status;
      const matchesCatalog = activeFilters.catalog === 'All' || (product.catalogs ?? []).includes(activeFilters.catalog);

      const matchesPriceMin = activeFilters.priceMin === '' || product.price >= Number(activeFilters.priceMin);
      const matchesPriceMax = activeFilters.priceMax === '' || product.price <= Number(activeFilters.priceMax);

      return matchesSearch && matchesCategory && matchesSubCategory && matchesStatus && matchesCatalog && matchesPriceMin && matchesPriceMax;
    });

    return list.sort((a, b) => {
      if (a.status === 'active' && b.status !== 'active') return -1;
      if (a.status !== 'active' && b.status === 'active') return 1;
      return a.sku.localeCompare(b.sku, undefined, { numeric: true, sensitivity: 'base' });
    });
  }, [products, searchQuery, activeFilters, activeBusiness?.id]);

  const totalItems = filteredProducts.length;
  const totalPages = Math.ceil(totalItems / ITEMS_PER_PAGE);
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const endIndex = Math.min(startIndex + ITEMS_PER_PAGE, totalItems);
  const paginatedProducts = filteredProducts.slice(startIndex, startIndex + ITEMS_PER_PAGE);

  const activeFilterCount = [
    activeFilters.category !== 'All',
    activeFilters.subCategory !== 'All',
    activeFilters.status !== 'all',
    activeFilters.catalog !== 'All',
    activeFilters.priceMin !== '' || activeFilters.priceMax !== ''
  ].filter(Boolean).length;

  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) setSelectedIds(new Set(filteredProducts.map((p) => p.id)));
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

  const openSingleAction = (action: 'archive' | 'delete', item: Product) => {
    setBulkModal({
      isOpen: true,
      action,
      count: 1,
      itemId: item.id,
      itemName: item.name
    });
  };

  const handleBulkAction = async (action: 'archive' | 'delete' | 'activate') => {
    const ids = Array.from(selectedIds);
    if (ids.length === 0) return;

    if (action === 'activate') {
      for (const id of ids) {
        await updateProduct(id as string, { status: 'active' } as any);
      }
      setSelectedIds(new Set());
      return;
    }

    setBulkModal({ isOpen: true, action, count: selectedIds.size });
  };

  const confirmBulkAction = async () => {
    const { action, itemId } = bulkModal;
    const idsToProcess = itemId ? [itemId] : Array.from(selectedIds);

    try {
      if (action === 'delete') {
        await deleteManyProducts(idsToProcess);
      } else if (action === 'archive') {
        for (const id of idsToProcess) {
          await updateProduct(id as string, { status: 'inactive' } as any);
        }
      }
    } finally {
      setSelectedIds(new Set());
      setBulkModal({ isOpen: false, action: 'archive', count: 0 });
    }
  };

  const handleAIImportSuccess = (createdItems: Product[]) => {
    // already inserted via api in modal; just merge into current list quickly
    if (!createdItems?.length) return;
    setProducts((prev) => [...createdItems, ...(prev ?? [])]);
    alert(`Berhasil mengimpor ${createdItems.length} menu baru dari AI!`);
  };

  const getRecipeInfo = (productId: string) => {
    const cost = MOCK_RECIPES_COSTS[productId];
    return cost ? { hasRecipe: true, cost } : { hasRecipe: false, cost: 0 };
  };

  const isAllSelected = filteredProducts.length > 0 && filteredProducts.every((p) => selectedIds.has(p.id));
  const isIndeterminate = selectedIds.size > 0 && !isAllSelected;

  return (
    <div className="space-y-6">
      <FeatureDevelopmentModal isOpen={isDevModalOpen} onClose={() => setIsDevModalOpen(false)} />

      <BulkConfirmationModal
        isOpen={bulkModal.isOpen}
        onClose={() => setBulkModal((b) => ({ ...b, isOpen: false }))}
        action={bulkModal.action}
        count={bulkModal.count || selectedIds.size}
        itemName={bulkModal.itemName}
        onConfirm={confirmBulkAction}
      />

      {catalogModal && (
        <CatalogListModal
          isOpen={true}
          onClose={() => setCatalogModal(null)}
          productCatalogs={catalogModal.productCatalogs}
          availableCatalogs={catalogs}
          itemName={catalogModal.itemName}
          basePrice={catalogModal.basePrice}
        />
      )}

      <MenuImportModal
        isOpen={isAIModalOpen}
        onClose={() => setIsAIModalOpen(false)}
        onSuccess={handleAIImportSuccess}
        existingCategories={categories}
        existingProducts={products}
        businessId={activeBusiness?.id}
      />

      <header className="flex flex-col md:flex-row md:justify-between md:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Menu Utama</h2>
          <p className="text-gray-500 text-base">Kelola semua produk dan menu outlet Anda</p>
        </div>
        <div className="flex gap-3">
          <Button
            onClick={() => setIsAIModalOpen(true)}
            className="bg-gradient-to-r from-indigo-600 to-purple-600 text-white border-none shadow-lg shadow-indigo-200 hover:shadow-xl transform hover:-translate-y-0.5 transition-all"
          >
            <span className="mr-2">+</span> Import via AI
          </Button>
          <Button onClick={() => navigate('/app/products/new')}>+ Tambah Menu</Button>
        </div>
      </header>

      {(productsLoading || productsError) && (
        <div className="bg-white border border-gray-200 rounded-xl p-4 text-sm">
          {productsLoading && <div className="text-gray-600">Memuat menu...</div>}
          {productsError && <div className="text-red-600">Gagal memuat: {productsError}</div>}
        </div>
      )}

      {selectedIds.size > 0 && (
        <div className="bg-indigo-50 border border-indigo-100 rounded-lg px-4 py-3 flex items-center justify-between animate-fade-in shadow-sm">
          <div className="flex items-center gap-2">
            <span className="bg-indigo-600 text-white text-xs font-bold px-2 py-1 rounded-full">{selectedIds.size}</span>
            <span className="text-sm font-medium text-indigo-900">Menu Dipilih</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => handleBulkAction('activate')}
              className="px-3 py-1.5 bg-white border border-green-200 text-green-700 rounded-md text-sm font-medium hover:bg-green-50 transition-colors flex items-center gap-1"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
              Aktifkan
            </button>
            <button
              onClick={() => handleBulkAction('archive')}
              className="px-3 py-1.5 bg-white border border-orange-200 text-orange-700 rounded-md text-sm font-medium hover:bg-orange-50 transition-colors flex items-center gap-1"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4"
                />
              </svg>
              Arsipkan
            </button>
            <button
              onClick={() => handleBulkAction('delete')}
              className="px-3 py-1.5 bg-white border border-red-200 text-red-700 rounded-md text-sm font-medium hover:bg-red-50 transition-colors flex items-center gap-1"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                />
              </svg>
              Hapus
            </button>
          </div>
        </div>
      )}

      <div className="flex flex-col sm:flex-row gap-3 relative z-40">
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
            type="text"
            className="block w-full pl-10 pr-3 py-2.5 border border-gray-300 rounded-lg bg-white placeholder-gray-500 text-gray-900 focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm shadow-sm"
            placeholder="Cari nama menu, SKU, atau kategori..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        <div className="relative" ref={filterRef}>
          <button
            onClick={openFilters}
            className={`flex items-center px-4 py-2.5 rounded-lg border text-sm font-medium transition-colors shadow-sm ${
              isFilterOpen || activeFilterCount > 0
                ? 'bg-white border-indigo-500 text-indigo-600 ring-1 ring-indigo-500'
                : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50'
            }`}
          >
            <svg className={`w-5 h-5 mr-2 ${activeFilterCount > 0 ? 'text-indigo-600' : 'text-gray-400'}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z"
              />
            </svg>
            Filter
            {activeFilterCount > 0 && (
              <svg className="w-3 h-3 ml-2 text-indigo-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
            )}
          </button>

          {isFilterOpen && (
            <div className="absolute top-full right-0 mt-2 w-full sm:w-[400px] bg-white rounded-xl shadow-2xl border border-gray-100 p-6 z-50 animate-fade-in">
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1.5">Kategori</label>
                  <select
                    value={tempFilters.category}
                    onChange={(e) => setTempFilters({ ...tempFilters, category: e.target.value, subCategory: 'All' })}
                    className="block w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 bg-white text-gray-900"
                  >
                    {categories.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1.5">Sub Kategori</label>
                  <select
                    value={tempFilters.subCategory}
                    onChange={(e) => setTempFilters({ ...tempFilters, subCategory: e.target.value })}
                    className="block w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 bg-white text-gray-900"
                  >
                    {tempSubCategories.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1.5">Status</label>
                  <select
                    value={tempFilters.status}
                    onChange={(e) => setTempFilters({ ...tempFilters, status: e.target.value })}
                    className="block w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 bg-white text-gray-900"
                  >
                    <option value="all">Semua</option>
                    <option value="active">Aktif</option>
                    <option value="inactive">Nonaktif</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1.5">Katalog</label>
                  <select
                    value={tempFilters.catalog}
                    onChange={(e) => setTempFilters({ ...tempFilters, catalog: e.target.value })}
                    className="block w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 bg-white text-gray-900"
                  >
                    <option value="All">Semua Katalog</option>
                    {catalogs.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1.5">Harga Min</label>
                    <input
                      value={tempFilters.priceMin}
                      onChange={(e) => setTempFilters({ ...tempFilters, priceMin: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:ring-indigo-500 focus:border-indigo-500"
                      placeholder="0"
                      inputMode="numeric"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1.5">Harga Max</label>
                    <input
                      value={tempFilters.priceMax}
                      onChange={(e) => setTempFilters({ ...tempFilters, priceMax: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:ring-indigo-500 focus:border-indigo-500"
                      placeholder="999999"
                      inputMode="numeric"
                    />
                  </div>
                </div>
              </div>

              <div className="mt-6 flex justify-between items-center pt-4 border-t border-gray-100">
                <button onClick={resetTempFilters} className="text-sm text-gray-500 hover:text-gray-800 font-medium px-2 py-1">
                  Reset Filter
                </button>
                <div className="flex gap-2">
                  <Button variant="secondary" onClick={() => setIsFilterOpen(false)} className="text-sm">
                    Batal
                  </Button>
                  <Button onClick={applyFilters} className="text-sm">
                    Terapkan Filter
                  </Button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th scope="col" className="px-6 py-4 text-left w-12">
                  <input
                    type="checkbox"
                    className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500 w-5 h-5 cursor-pointer bg-white transition-all"
                    checked={isAllSelected}
                    ref={(input) => {
                      if (input) input.indeterminate = isIndeterminate;
                    }}
                    onChange={handleSelectAll}
                  />
                </th>
                <th scope="col" className="px-6 py-3 text-left text-sm font-medium text-gray-500 uppercase tracking-wider w-[35%] min-w-[250px]">
                  Nama Menu
                </th>
                <th scope="col" className="px-6 py-3 text-left text-sm font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap w-[15%] min-w-[120px]">
                  Harga
                </th>
                <th scope="col" className="px-6 py-3 text-left text-sm font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap w-[20%] min-w-[150px]">
                  Kategori
                </th>
                <th scope="col" className="px-6 py-3 text-center text-sm font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap w-[20%] min-w-[150px]">
                  Katalog
                </th>
                <th scope="col" className="px-6 py-3 text-right text-sm font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap w-[10%] min-w-[100px]">
                  Actions
                </th>
              </tr>
            </thead>

            <tbody className="bg-white divide-y divide-gray-200">
              {paginatedProducts.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-gray-500">
                    Tidak ada menu yang ditemukan.
                  </td>
                </tr>
              ) : (
                paginatedProducts.map((product) => {
                  const isSelected = selectedIds.has(product.id);
                  const { hasRecipe } = getRecipeInfo(product.id);

                  return (
                    <tr key={product.id} className={`hover:bg-gray-50 transition-colors ${isSelected ? 'bg-indigo-50/30' : ''}`}>
                      <td className="px-6 py-4 whitespace-nowrap w-12">
                        <input
                          type="checkbox"
                          className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500 w-5 h-5 cursor-pointer bg-white transition-all"
                          checked={isSelected}
                          onChange={() => handleSelectOne(product.id)}
                        />
                      </td>

                      <td className="px-6 py-4">
                        <div className="flex items-center group cursor-pointer" onClick={() => navigate(`/app/products/${product.id}`)}>
                          <div className="h-10 w-10 flex-shrink-0 mr-3 bg-gray-100 rounded-lg flex items-center justify-center border border-gray-200 overflow-hidden">
                            {product.image ? (
                              <img src={product.image} alt={product.name} className="w-full h-full object-cover" />
                            ) : (
                              <svg className="h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth={1.5}
                                  d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                                />
                              </svg>
                            )}
                          </div>

                          <div className="flex flex-col max-w-[200px] sm:max-w-[280px] md:max-w-[400px]">
                            <div className="flex items-center gap-2">
                              <span
                                className={`w-2 h-2 rounded-full ${product.status === 'active' ? 'bg-green-500' : 'bg-gray-300'}`}
                                title={product.status === 'active' ? 'Aktif' : 'Tidak Aktif'}
                              />
                              <span
                                className="text-sm font-medium text-gray-900 truncate group-hover:text-indigo-600 transition-colors"
                                title={product.name}
                              >
                                {product.name}
                              </span>

                              {hasRecipe && (
                                <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-100">
                                  Resep
                                </span>
                              )}
                            </div>
                            <div className="text-sm text-gray-400 pl-4">SKU: {product.sku}</div>
                          </div>
                        </div>
                      </td>

                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">Rp {product.price.toLocaleString()}</td>

                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                        {product.category} <span className="text-gray-300">/</span> {product.subCategory}
                      </td>

                      <td className="px-6 py-4 whitespace-nowrap text-center">
                        <div className="flex justify-center">
                          <button
                            onClick={() =>
                              setCatalogModal({
                                isOpen: true,
                                itemId: product.id,
                                itemName: product.name,
                                productCatalogs: product.catalogs ?? [],
                                basePrice: product.price
                              })
                            }
                            className="inline-flex items-center px-2.5 py-0.5 rounded-full text-sm font-medium bg-orange-100 text-orange-800 hover:bg-orange-200 transition-colors cursor-pointer"
                          >
                            {(product.catalogs ?? []).length} Katalog
                          </button>
                        </div>
                      </td>

                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <div className="flex items-center justify-end gap-3">
                          <button
                            className="text-gray-400 hover:text-blue-600 transition-colors"
                            title="Atur Resep"
                            onClick={() => navigate('/app/recipes')}
                          >
                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z"
                              />
                            </svg>
                          </button>

                          <button onClick={() => navigate(`/app/products/${product.id}`)} className="text-gray-400 hover:text-green-600 transition-colors" title="Edit">
                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                            </svg>
                          </button>

                          <button onClick={() => openSingleAction('delete', product)} className="text-gray-400 hover:text-red-600 transition-colors" title="Delete">
                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                              />
                            </svg>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {totalItems > 0 && (
          <div className="px-6 py-4 bg-white border-t border-gray-200 flex items-center justify-between">
            <span className="text-sm text-gray-700">
              Showing <span className="font-medium">{startIndex + 1}</span> to <span className="font-medium">{endIndex}</span> of{' '}
              <span className="font-medium">{totalItems}</span> entries
            </span>

            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
                disabled={currentPage === 1}
                className="!px-3 !py-1.5 text-xs"
              >
                Previous
              </Button>

              <div className="flex gap-1">
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                  <button
                    key={page}
                    onClick={() => setCurrentPage(page)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                      currentPage === page ? 'bg-indigo-600 text-white border border-indigo-600' : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
                    }`}
                  >
                    {page}
                  </button>
                ))}
              </div>

              <Button
                variant="secondary"
                onClick={() => setCurrentPage((prev) => Math.min(totalPages, prev + 1))}
                disabled={currentPage === totalPages}
                className="!px-3 !py-1.5 text-xs"
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
