// src/components/MapPreview.tsx
import React, { useEffect, useMemo, useRef } from "react";
import maplibregl, { Map as MLMap, Marker } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";

type Props = {
  lat: number;
  lng: number;
  zoom?: number;
  className?: string;
};

function getMapTilerKeySafe(): string | null {
  const key = (import.meta as any).env?.VITE_MAPTILER_KEY as string | undefined;
  if (!key || !String(key).trim()) return null;
  return String(key).trim();
}

export const MapPreview: React.FC<Props> = ({ lat, lng, zoom = 15, className }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MLMap | null>(null);
  const markerRef = useRef<Marker | null>(null);
  const roRef = useRef<ResizeObserver | null>(null);

  const mapTilerKey = useMemo(() => getMapTilerKeySafe(), []);
  const styleUrl = useMemo(() => {
    if (!mapTilerKey) return null;
    return `https://api.maptiler.com/maps/streets-v2/style.json?key=${encodeURIComponent(mapTilerKey)}`;
  }, [mapTilerKey]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    if (!mapTilerKey || !styleUrl) return;
    if (mapRef.current) return;

    const map = new maplibregl.Map({
      container: el,
      style: styleUrl,
      center: [lng, lat],
      zoom,
      interactive: false,
      attributionControl: false,

      // ✅ make sure sprite/glyph/tiles ALWAYS get key
      transformRequest: (url) => {
        if (url.includes("api.maptiler.com") && !url.includes("key=")) {
          const sep = url.includes("?") ? "&" : "?";
          url = `${url}${sep}key=${encodeURIComponent(mapTilerKey)}`;
        }
        return { url };
      },
    });

    map.scrollZoom.disable();
    map.boxZoom.disable();
    map.dragPan.disable();
    map.dragRotate.disable();
    map.keyboard.disable();
    map.doubleClickZoom.disable();
    map.touchZoomRotate.disable();

    const marker = new maplibregl.Marker({ draggable: false })
      .setLngLat([lng, lat])
      .addTo(map);

    mapRef.current = map;
    markerRef.current = marker;

    map.once("load", () => {
      requestAnimationFrame(() => {
        try { map.resize(); } catch {}
      });
    });

    const ro = new ResizeObserver(() => {
      try { map.resize(); } catch {}
    });
    ro.observe(el);
    roRef.current = ro;

    return () => {
      try { ro.disconnect(); } catch {}
      roRef.current = null;
      try { marker.remove(); } catch {}
      markerRef.current = null;
      try { map.remove(); } catch {}
      mapRef.current = null;
    };
  }, [mapTilerKey, styleUrl]);

  useEffect(() => {
    const map = mapRef.current;
    const marker = markerRef.current;
    if (!map || !marker) return;

    marker.setLngLat([lng, lat]);
    map.setCenter([lng, lat]);
    map.setZoom(zoom);

    requestAnimationFrame(() => {
      try { map.resize(); } catch {}
    });
  }, [lat, lng, zoom]);

  if (!mapTilerKey) {
    return (
      <div className={`rounded-lg border border-dashed border-gray-300 bg-gray-50 flex items-center justify-center text-xs text-gray-500 ${className || ""}`}>
        Missing VITE_MAPTILER_KEY
      </div>
    );
  }

  return <div ref={containerRef} className={className || "w-full h-full"} />;
};
