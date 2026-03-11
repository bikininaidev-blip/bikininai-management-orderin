// src/components/MapPickerModal.tsx
import React, { useEffect, useMemo, useRef, useState } from "react";
import maplibregl, { Map as MLMap, Marker } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { Button } from "@/components/Button";

type LatLng = { lat: number; lng: number };

type Props = {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (value: {
    lat: number;
    lng: number;
    formattedAddress?: string;
    postalCode?: string;
    regionLabel?: string;

    // ✅ NEW: names for syncing your cascading selects
    province?: string;
    city?: string;
    district?: string;
    village?: string;
  }) => void;
  initial?: LatLng | null;
  title?: string;
};

// ✅ do NOT throw; return null if missing
function getMapTilerKeySafe(): string | null {
  const key = (import.meta as any).env?.VITE_MAPTILER_KEY as string | undefined;
  if (!key || !String(key).trim()) return null;
  return String(key).trim();
}

/**
 * Reverse geocode via MapTiler Geocoding API.
 * Also attempts to extract Indonesian admin levels (province/city/district/village)
 * using both `context` and `properties`.
 */
async function reverseGeocode(key: string, lat: number, lng: number) {
  const url =
    `https://api.maptiler.com/geocoding/${lng},${lat}.json` +
    `?key=${encodeURIComponent(key)}&language=id`;

  const res = await fetch(url);
  if (!res.ok) return null;

  const json = await res.json();
  const feature = json?.features?.[0];
  if (!feature) return null;

  const props = feature.properties || {};
  const ctx: any[] = Array.isArray(feature.context) ? feature.context : [];

  const pickCtx = (...types: string[]) => {
    for (const t of types) {
      const found = ctx.find((c) => {
        const cTypes = c?.types || c?.type;
        if (Array.isArray(cTypes)) return cTypes.includes(t);
        return cTypes === t;
      });
      if (found) return found.text || found.name || found.label;
    }
    return undefined;
  };

  // MapTiler often:
  // - province ~ "region"
  // - city/kab-kota ~ "place" or sometimes "locality"
  // - district/kecamatan ~ "locality" / "neighborhood"
  // - village/kelurahan ~ "neighborhood"
  const province =
    props.region ||
    pickCtx("region", "province", "state") ||
    undefined;

  const city =
    props.city ||
    props.county || // sometimes kabupaten appears as county
    pickCtx("place", "city", "town", "county") ||
    undefined;

  const district =
    props.locality ||
    pickCtx("locality", "district", "suburb") ||
    undefined;

  const village =
    props.neighbourhood ||
    props.neighborhood ||
    pickCtx("neighborhood", "quarter", "hamlet", "village") ||
    undefined;

  const regionLabel = [province, city, district, village].filter(Boolean).join(" / ");

  return {
    formattedAddress: feature.place_name || props.label || props.name,
    postalCode: props.postcode || props.postal_code,
    regionLabel: regionLabel || props.region || props.county || props.city || props.locality || props.place,
    province,
    city,
    district,
    village,
  };
}

export const MapPickerModal: React.FC<Props> = ({
  isOpen,
  onClose,
  onConfirm,
  initial,
  title = "Atur Titik Peta",
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MLMap | null>(null);
  const markerRef = useRef<Marker | null>(null);

  const [picked, setPicked] = useState<LatLng | null>(initial ?? null);
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState<{
    formattedAddress?: string;
    postalCode?: string;
    regionLabel?: string;
    province?: string;
    city?: string;
    district?: string;
    village?: string;
  } | null>(null);

  const mapTilerKey = useMemo(() => getMapTilerKeySafe(), []);
  const styleUrl = useMemo(() => {
    if (!mapTilerKey) return null;
    return `https://api.maptiler.com/maps/streets-v2/style.json?key=${encodeURIComponent(
      mapTilerKey
    )}`;
  }, [mapTilerKey]);

  // ✅ helper: ensure marker exists + attach drag handler once
  const ensureMarker = (map: MLMap, lng: number, lat: number) => {
    if (!markerRef.current) {
      const m = new maplibregl.Marker({ draggable: true })
        .setLngLat([lng, lat])
        .addTo(map);

      m.on("dragend", () => {
        const p = m.getLngLat();
        setPicked({ lat: p.lat, lng: p.lng });
      });

      markerRef.current = m;
    } else {
      markerRef.current.setLngLat([lng, lat]);
    }
  };

  // Init map when open
  useEffect(() => {
    if (!isOpen) return;
    if (!mapTilerKey || !styleUrl) return;

    const el = containerRef.current;
    if (!el) return;

    // if already have map, just resize and fly to picked/initial
    if (mapRef.current) {
      mapRef.current.resize();
      const map = mapRef.current;
      const p = picked ?? initial ?? null;
      if (p) {
        ensureMarker(map, p.lng, p.lat);
        map.setCenter([p.lng, p.lat]);
      }
      return;
    }

    const start = picked ?? initial ?? { lng: 106.816666, lat: -6.2 }; // Jakarta fallback

    const map = new maplibregl.Map({
      container: el,
      style: styleUrl,
      center: [start.lng, start.lat],
      zoom: start ? 15 : 11,
    });

    map.addControl(new maplibregl.NavigationControl(), "top-right");

    // ✅ Fix missing sprite icons warnings by providing a harmless fallback
    // This prevents noisy console logs like "Image 'marketplace' could not be loaded..."
    map.on("styleimagemissing", (e) => {
      const id = (e as any)?.id as string | undefined;
      if (!id || !map.hasImage(id)) {
        const empty = new Uint8Array(4 * 4 * 4); // 4x4 transparent RGBA
        map.addImage(id || "missing", { width: 4, height: 4, data: empty }, { sdf: true });
      }
    });

    // place marker if starting point exists (picked/initial)
    if (start) {
      ensureMarker(map, start.lng, start.lat);
      setPicked({ lat: start.lat, lng: start.lng });
    }

    map.on("click", (e) => {
      const lng = e.lngLat.lng;
      const lat = e.lngLat.lat;
      setPicked({ lat, lng });
      ensureMarker(map, lng, lat);
    });

    mapRef.current = map;
  }, [isOpen, mapTilerKey, styleUrl, picked, initial]);

  // Sync initial pin on open
  useEffect(() => {
    if (!isOpen) return;
    if (!initial) return;

    setPicked(initial);

    const map = mapRef.current;
    if (!map) return;

    ensureMarker(map, initial.lng, initial.lat);
    map.setCenter([initial.lng, initial.lat]);
    map.setZoom(15);
  }, [isOpen, initial]);

  // Reverse geocode preview
  useEffect(() => {
    if (!isOpen) return;
    if (!picked) return;
    if (!mapTilerKey) return;

    let alive = true;
    (async () => {
      setBusy(true);
      const info = await reverseGeocode(mapTilerKey, picked.lat, picked.lng);
      if (!alive) return;
      setPreview(info);
      setBusy(false);
    })();

    return () => {
      alive = false;
    };
  }, [picked, isOpen, mapTilerKey]);

  // Destroy map on close to prevent WebGL leaks
  useEffect(() => {
    if (isOpen) return;
    if (mapRef.current) {
      mapRef.current.remove();
      mapRef.current = null;
    }
    markerRef.current = null;
    setPreview(null);
    setBusy(false);
  }, [isOpen]);

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) return;
    setBusy(true);

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setPicked({ lat, lng });

        const map = mapRef.current;
        if (map) {
          ensureMarker(map, lng, lat);
          map.setCenter([lng, lat]);
          map.setZoom(16);
        }
        setBusy(false);
      },
      () => setBusy(false),
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleConfirm = () => {
    if (!picked) return;
    onConfirm({
      lat: picked.lat,
      lng: picked.lng,
      formattedAddress: preview?.formattedAddress,
      postalCode: preview?.postalCode,
      regionLabel: preview?.regionLabel,

      // ✅ NEW
      province: preview?.province,
      city: preview?.city,
      district: preview?.district,
      village: preview?.village,
    });
  };

  if (!isOpen) return null;

  // ✅ graceful UX if env missing (no crash)
  if (!mapTilerKey) {
    return (
      <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-fade-in">
        <div className="bg-white rounded-xl shadow-xl w-full max-w-lg overflow-hidden">
          <div className="p-4 border-b border-gray-100 flex items-center justify-between">
            <div>
              <div className="text-lg font-bold text-gray-900">{title}</div>
              <div className="text-xs text-gray-500">Konfigurasi MapTiler belum lengkap.</div>
            </div>
            <button type="button" onClick={onClose} className="p-2 rounded-lg hover:bg-gray-100 text-gray-600">
              ✕
            </button>
          </div>

          <div className="p-4 space-y-3">
            <div className="bg-yellow-50 border border-yellow-100 rounded-lg p-3 text-sm text-yellow-800">
              Environment variable <span className="font-mono font-semibold">VITE_MAPTILER_KEY</span> belum terdeteksi.
            </div>

            <div className="text-xs text-gray-600 space-y-2">
              <div>
                Pastikan kamu sudah set di file <span className="font-mono">.env</span> /{" "}
                <span className="font-mono">.env.local</span>:
              </div>
              <div className="font-mono text-[11px] bg-gray-50 border border-gray-200 rounded p-2">
                VITE_MAPTILER_KEY=YOUR_KEY_HERE
              </div>
              <div>
                Setelah itu <span className="font-semibold">restart</span> dev server (Vite tidak selalu reload env tanpa restart).
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="secondary" type="button" onClick={onClose}>
                Tutup
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-fade-in">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-3xl overflow-hidden">
        <div className="p-4 border-b border-gray-100 flex items-center justify-between">
          <div>
            <div className="text-lg font-bold text-gray-900">{title}</div>
            <div className="text-xs text-gray-500">Klik peta untuk memilih titik. Kamu juga bisa drag pin.</div>
          </div>
          <button type="button" onClick={onClose} className="p-2 rounded-lg hover:bg-gray-100 text-gray-600">
            ✕
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-0">
          <div className="lg:col-span-2">
            <div ref={containerRef} className="h-[420px] w-full" />
          </div>

          <div className="p-4 border-t lg:border-t-0 lg:border-l border-gray-100">
            <div className="space-y-3">
              <Button type="button" variant="secondary" onClick={handleUseMyLocation}>
                Gunakan Lokasi Saya
              </Button>

              <div className="bg-gray-50 border border-gray-100 rounded-lg p-3">
                <div className="text-xs font-semibold text-gray-600 mb-1">Titik dipilih</div>
                {picked ? (
                  <div className="text-xs text-gray-700 space-y-1">
                    <div>
                      <span className="font-medium">Lat:</span> {picked.lat.toFixed(6)}
                    </div>
                    <div>
                      <span className="font-medium">Lng:</span> {picked.lng.toFixed(6)}
                    </div>

                    <div className="pt-2">
                      <div className="text-xs font-semibold text-gray-600">Hasil alamat (preview)</div>
                      <div className="text-xs text-gray-700 mt-1">
                        {busy ? "Mencari alamat..." : preview?.formattedAddress || "-"}
                      </div>

                      {preview?.regionLabel && (
                        <div className="text-[11px] text-gray-600 mt-1">{preview.regionLabel}</div>
                      )}
                      {preview?.postalCode && (
                        <div className="text-[11px] text-gray-600">Kode pos: {preview.postalCode}</div>
                      )}

                      {/* ✅ NEW: show extracted levels (optional UI debug) */}
                      {(preview?.province || preview?.city || preview?.district || preview?.village) && (
                        <div className="mt-2 text-[11px] text-gray-600 space-y-0.5">
                          {preview?.province && <div>Provinsi: {preview.province}</div>}
                          {preview?.city && <div>Kab/Kota: {preview.city}</div>}
                          {preview?.district && <div>Kecamatan: {preview.district}</div>}
                          {preview?.village && <div>Kel/Desa: {preview.village}</div>}
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="text-xs text-gray-500">Belum ada titik. Klik peta untuk memilih.</div>
                )}
              </div>

              <div className="flex gap-2 justify-end pt-2">
                <Button type="button" variant="secondary" onClick={onClose}>
                  Batal
                </Button>
                <Button type="button" onClick={handleConfirm} disabled={!picked}>
                  Pakai Titik Ini
                </Button>
              </div>
            </div>
          </div>
        </div>

        <div className="px-4 py-3 border-t border-gray-100 text-[11px] text-gray-500">
          Map tiles by MapTiler + MapLibre (requires API key).
        </div>
      </div>
    </div>
  );
};
