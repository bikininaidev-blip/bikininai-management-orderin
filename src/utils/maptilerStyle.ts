// src/utils/maptilerStyle.ts
export async function loadMapTilerStyle(mapId: string, key: string) {
  const styleUrl = `https://api.maptiler.com/maps/${mapId}/style.json?key=${encodeURIComponent(key)}`;

  const res = await fetch(styleUrl);
  if (!res.ok) {
    throw new Error(`MapTiler style fetch failed: ${res.status} ${res.statusText}`);
  }

  const style = await res.json();

  // Patch sprite URL if missing key
  if (typeof style.sprite === "string" && !style.sprite.includes("key=")) {
    style.sprite = `${style.sprite}${style.sprite.includes("?") ? "&" : "?"}key=${encodeURIComponent(key)}`;
  }

  // Patch glyphs URL if missing key
  if (typeof style.glyphs === "string" && !style.glyphs.includes("key=")) {
    style.glyphs = `${style.glyphs}${style.glyphs.includes("?") ? "&" : "?"}key=${encodeURIComponent(key)}`;
  }

  return style;
}
