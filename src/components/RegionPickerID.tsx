// src/components/RegionPickerID.tsx
import React, { useEffect, useMemo, useRef, useState } from "react";
import { RegionItem, findByName } from "@/src/utils/idRegions";

/**
 * ✅ PATCH: Avoid emsifa.github.io redirect-to-http issues by using HTTPS direct host.
 * This also removes dependency on getProvinces/getRegencies/getDistricts/getVillages from idRegions,
 * so this file is self-contained and won’t break if BASE changes elsewhere.
 */
const BASE = "https://www.emsifa.com/api-wilayah-indonesia/api";

// simple localStorage cache (same spirit as idRegions.ts but scoped here)
async function cachedFetch<T>(key: string, url: string, ttlMs = 1000 * 60 * 60 * 24 * 14): Promise<T> {
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw) as { t: number; v: T };
      if (Date.now() - parsed.t < ttlMs) return parsed.v;
    }
  } catch {}

  const res = await fetch(url, { headers: { Accept: "application/json" } });
  if (!res.ok) throw new Error(`Failed fetch ${url}: ${res.status}`);
  const data = (await res.json()) as T;

  try {
    localStorage.setItem(key, JSON.stringify({ t: Date.now(), v: data }));
  } catch {}

  return data;
}

function getProvinces(): Promise<RegionItem[]> {
  return cachedFetch("id_regions_provinces_v2", `${BASE}/provinces.json`);
}
function getRegencies(provinceId: string): Promise<RegionItem[]> {
  return cachedFetch(`id_regions_regencies_${provinceId}_v2`, `${BASE}/regencies/${provinceId}.json`);
}
function getDistricts(regencyId: string): Promise<RegionItem[]> {
  return cachedFetch(`id_regions_districts_${regencyId}_v2`, `${BASE}/districts/${regencyId}.json`);
}
function getVillages(districtId: string): Promise<RegionItem[]> {
  return cachedFetch(`id_regions_villages_${districtId}_v2`, `${BASE}/villages/${districtId}.json`);
}

export type RegionSelection = {
  provinceId?: string;
  regencyId?: string;
  districtId?: string;
  villageId?: string;

  provinceName?: string;
  regencyName?: string;
  districtName?: string;
  villageName?: string;
};

type Props = {
  value: RegionSelection;
  onChange: (next: RegionSelection & { label: string }) => void;
  hintNames?: {
    province?: string;
    city?: string;
    district?: string;
    village?: string;
  } | null;
  className?: string;
};

export const RegionPickerID: React.FC<Props> = ({ value, onChange, hintNames, className }) => {
  const [provinces, setProvinces] = useState<RegionItem[]>([]);
  const [regencies, setRegencies] = useState<RegionItem[]>([]);
  const [districts, setDistricts] = useState<RegionItem[]>([]);
  const [villages, setVillages] = useState<RegionItem[]>([]);
  const [loading, setLoading] = useState(false);

  // ✅ Prevent re-running hint auto-apply repeatedly
  const hintAppliedRef = useRef(false);

  const label = useMemo(() => {
    const parts = [value.provinceName, value.regencyName, value.districtName, value.villageName].filter(Boolean);
    return parts.join(" / ");
  }, [value.provinceName, value.regencyName, value.districtName, value.villageName]);

  // load provinces once
  useEffect(() => {
    let alive = true;
    const ac = new AbortController();

    (async () => {
      try {
        setLoading(true);
        const list = await getProvinces();
        if (!alive) return;
        setProvinces(list);
      } catch (e) {
        // eslint-disable-next-line no-console
        console.error("[RegionPickerID] Failed to load provinces", e);
      } finally {
        if (alive) setLoading(false);
      }
    })();

    return () => {
      alive = false;
      ac.abort();
    };
  }, []);

  // load regencies when provinceId changes
  useEffect(() => {
    let alive = true;
    (async () => {
      if (!value.provinceId) {
        setRegencies([]);
        return;
      }
      try {
        const list = await getRegencies(value.provinceId);
        if (!alive) return;
        setRegencies(list);
      } catch (e) {
        // eslint-disable-next-line no-console
        console.error("[RegionPickerID] Failed to load regencies", e);
        if (alive) setRegencies([]);
      }
    })();
    return () => {
      alive = false;
    };
  }, [value.provinceId]);

  // load districts when regencyId changes
  useEffect(() => {
    let alive = true;
    (async () => {
      if (!value.regencyId) {
        setDistricts([]);
        return;
      }
      try {
        const list = await getDistricts(value.regencyId);
        if (!alive) return;
        setDistricts(list);
      } catch (e) {
        // eslint-disable-next-line no-console
        console.error("[RegionPickerID] Failed to load districts", e);
        if (alive) setDistricts([]);
      }
    })();
    return () => {
      alive = false;
    };
  }, [value.regencyId]);

  // load villages when districtId changes
  useEffect(() => {
    let alive = true;
    (async () => {
      if (!value.districtId) {
        setVillages([]);
        return;
      }
      try {
        const list = await getVillages(value.districtId);
        if (!alive) return;
        setVillages(list);
      } catch (e) {
        // eslint-disable-next-line no-console
        console.error("[RegionPickerID] Failed to load villages", e);
        if (alive) setVillages([]);
      }
    })();
    return () => {
      alive = false;
    };
  }, [value.districtId]);

  // Auto-apply hints (from map reverse geocode) by matching names → IDs
  useEffect(() => {
    let alive = true;

    (async () => {
      if (!hintNames) return;
      if (!provinces.length) return;

      // only auto if user hasn't selected anything yet
      if (value.provinceId || value.regencyId || value.districtId || value.villageId) return;

      // prevent repeated application when provinces state changes, etc.
      if (hintAppliedRef.current) return;

      const p = hintNames.province ? findByName(provinces, hintNames.province) : null;
      if (!p) return;

      hintAppliedRef.current = true;

      const regs = await getRegencies(p.id);
      if (!alive) return;
      const r = hintNames.city ? findByName(regs, hintNames.city) : null;

      let dList: RegionItem[] = [];
      let d: RegionItem | null = null;
      if (r) {
        dList = await getDistricts(r.id);
        if (!alive) return;
        d = hintNames.district ? findByName(dList, hintNames.district) : null;
      }

      let vList: RegionItem[] = [];
      let v: RegionItem | null = null;
      if (d) {
        vList = await getVillages(d.id);
        if (!alive) return;
        v = hintNames.village ? findByName(vList, hintNames.village) : null;
      }

      const next: RegionSelection = {
        provinceId: p.id,
        provinceName: p.name,
        regencyId: r?.id,
        regencyName: r?.name,
        districtId: d?.id,
        districtName: d?.name,
        villageId: v?.id,
        villageName: v?.name,
      };

      onChange({
        ...next,
        label: [next.provinceName, next.regencyName, next.districtName, next.villageName].filter(Boolean).join(" / "),
      });
    })();

    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hintNames, provinces]);

  const emit = (next: RegionSelection) => {
    // user action overrides hint auto-apply
    hintAppliedRef.current = true;

    const nextLabel = [next.provinceName, next.regencyName, next.districtName, next.villageName].filter(Boolean).join(" / ");
    onChange({ ...next, label: nextLabel });
  };

  return (
    <div className={className}>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {/* Province */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Provinsi</label>
          <select
            className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white"
            value={value.provinceId || ""}
            onChange={async (e) => {
              const id = e.target.value || undefined;
              const item = provinces.find((x) => x.id === id);

              // reset downstream immediately
              emit({
                provinceId: id,
                provinceName: item?.name,
                regencyId: undefined,
                regencyName: undefined,
                districtId: undefined,
                districtName: undefined,
                villageId: undefined,
                villageName: undefined,
              });

              // prefetch regencies for snappier UX
              if (id) {
                try {
                  const list = await getRegencies(id);
                  setRegencies(list);
                } catch {}
              }
            }}
          >
            <option value="" disabled>
              {loading ? "Memuat..." : "Pilih Provinsi..."}
            </option>
            {provinces.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>

        {/* Regency */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Kab/Kota</label>
          <select
            className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white disabled:bg-gray-50"
            value={value.regencyId || ""}
            disabled={!value.provinceId}
            onChange={async (e) => {
              const id = e.target.value || undefined;
              const item = regencies.find((x) => x.id === id);

              emit({
                ...value,
                regencyId: id,
                regencyName: item?.name,
                districtId: undefined,
                districtName: undefined,
                villageId: undefined,
                villageName: undefined,
              });

              // prefetch districts
              if (id) {
                try {
                  const list = await getDistricts(id);
                  setDistricts(list);
                } catch {}
              }
            }}
          >
            <option value="" disabled>
              {!value.provinceId ? "Pilih provinsi dulu" : "Pilih Kab/Kota..."}
            </option>
            {regencies.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
        </div>

        {/* District */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Kecamatan</label>
          <select
            className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white disabled:bg-gray-50"
            value={value.districtId || ""}
            disabled={!value.regencyId}
            onChange={async (e) => {
              const id = e.target.value || undefined;
              const item = districts.find((x) => x.id === id);

              emit({
                ...value,
                districtId: id,
                districtName: item?.name,
                villageId: undefined,
                villageName: undefined,
              });

              // prefetch villages
              if (id) {
                try {
                  const list = await getVillages(id);
                  setVillages(list);
                } catch {}
              }
            }}
          >
            <option value="" disabled>
              {!value.regencyId ? "Pilih kab/kota dulu" : "Pilih Kecamatan..."}
            </option>
            {districts.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </div>

        {/* Village */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Kelurahan/Desa</label>
          <select
            className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white disabled:bg-gray-50"
            value={value.villageId || ""}
            disabled={!value.districtId}
            onChange={(e) => {
              const id = e.target.value || undefined;
              const item = villages.find((x) => x.id === id);
              emit({
                ...value,
                villageId: id,
                villageName: item?.name,
              });
            }}
          >
            <option value="" disabled>
              {!value.districtId ? "Pilih kecamatan dulu" : "Pilih Kelurahan/Desa..."}
            </option>
            {villages.map((v) => (
              <option key={v.id} value={v.id}>
                {v.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Preview label */}
      <div className="mt-2 text-xs text-gray-600">
        {label ? (
          <>
            Terpilih: <span className="font-medium">{label}</span>
          </>
        ) : (
          <>Belum ada wilayah dipilih.</>
        )}
      </div>
    </div>
  );
};
