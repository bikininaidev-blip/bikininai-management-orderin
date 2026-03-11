// src/utils/reverseGeocode.ts
export type ReverseGeocodeResult = {
  formattedAddress?: string;
  postalCode?: string;
  province?: string;
  city?: string; // kab/kota
  district?: string; // kecamatan
  village?: string; // kelurahan/desa
  raw?: any;
};

export async function reverseGeocodeOSM(lat: number, lng: number): Promise<ReverseGeocodeResult> {
  // Nominatim reverse API docs :contentReference[oaicite:3]{index=3}
  const url =
    `https://nominatim.openstreetmap.org/reverse?` +
    new URLSearchParams({
      lat: String(lat),
      lon: String(lng),
      format: "jsonv2",
      addressdetails: "1",
      zoom: "18",
      "accept-language": "id",
    }).toString();

  const res = await fetch(url, {
    headers: {
      // Some deployments like having an explicit header.
      // In browser you can't set User-Agent; keep it simple.
      "Accept": "application/json",
    },
  });

  if (!res.ok) throw new Error(`Reverse geocode failed: ${res.status}`);
  const data = await res.json();

  const a = data?.address || {};
  const formatted = data?.display_name ? String(data.display_name) : undefined;

  // Heuristic mapping (OSM varies by area)
  const postalCode = a.postcode ? String(a.postcode) : undefined;

  // Province usually in "state"
  const province = a.state || a.province || undefined;

  // City/kab/kota might appear in: city, town, county, municipality
  const city = a.city || a.town || a.municipality || a.county || undefined;

  // District/kecamatan often: city_district, district, suburb
  const district = a.city_district || a.district || a.suburb || undefined;

  // Village/kelurahan often: village, neighbourhood, quarter, hamlet
  const village = a.village || a.neighbourhood || a.quarter || a.hamlet || undefined;

  return {
    formattedAddress: formatted,
    postalCode,
    province,
    city,
    district,
    village,
    raw: data,
  };
}

export function buildRegionLabel(r: ReverseGeocodeResult) {
  const parts = [r.province, r.city, r.district, r.village].filter(Boolean);
  return parts.join(" / ");
}
