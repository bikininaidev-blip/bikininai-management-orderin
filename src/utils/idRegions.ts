// src/utils/idRegions.ts
export type RegionItem = { id: string; name: string; [k: string]: any };

const BASE = "https://emsifa.github.io/api-wilayah-indonesia/api"; // :contentReference[oaicite:2]{index=2}

async function cachedFetch<T>(key: string, url: string, ttlMs = 1000 * 60 * 60 * 24 * 14): Promise<T> {
  // 14 days cache
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw) as { t: number; v: T };
      if (Date.now() - parsed.t < ttlMs) return parsed.v;
    }
  } catch {}

  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed fetch ${url}: ${res.status}`);
  const data = (await res.json()) as T;

  try {
    localStorage.setItem(key, JSON.stringify({ t: Date.now(), v: data }));
  } catch {}

  return data;
}

export function getProvinces(): Promise<RegionItem[]> {
  return cachedFetch("id_regions_provinces_v1", `${BASE}/provinces.json`);
}

export function getRegencies(provinceId: string): Promise<RegionItem[]> {
  return cachedFetch(`id_regions_regencies_${provinceId}_v1`, `${BASE}/regencies/${provinceId}.json`);
}

export function getDistricts(regencyId: string): Promise<RegionItem[]> {
  return cachedFetch(`id_regions_districts_${regencyId}_v1`, `${BASE}/districts/${regencyId}.json`);
}

export function getVillages(districtId: string): Promise<RegionItem[]> {
  return cachedFetch(`id_regions_villages_${districtId}_v1`, `${BASE}/villages/${districtId}.json`);
}

export function normalizeName(s: string) {
  return (s || "")
    .toUpperCase()
    .replace(/\s+/g, " ")
    .replace(/[^\p{L}\p{N}\s]/gu, "")
    .trim();
}

export function findByName(list: RegionItem[], name: string) {
  const target = normalizeName(name);
  return list.find((x) => normalizeName(x.name) === target) || null;
}
