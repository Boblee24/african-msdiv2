"use client";

import { useEffect, useRef, useState } from "react";
import type { DataPoint, CsbSubmission } from "@/lib/db";
import { MAP_THEMES, type MapThemeId } from "@/lib/mapThemes";
import { CSB_COLORS, NODES } from "@/lib/nodes";
import type { Selected } from "@/components/ReadingPanel";

type MapProps = {
  datasets: DataPoint[];
  submissions: CsbSubmission[];
  onPick: (data: Selected) => void;
  selected: Selected | null;
  country: string;
  navyView: boolean;
  mapTheme: MapThemeId;
};

/** Below this zoom a survey is one buoy; from it on, individual soundings. */
const SOUNDING_ZOOM = 10;

const ICONS = {
  plus: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
  minus: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14"/></svg>',
  grip: '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="9" cy="6" r="2"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="15" cy="12" r="2"/><circle cx="9" cy="18" r="2"/><circle cx="15" cy="18" r="2"/></svg>',
};

/** Chart style: metres large, decimals small and lowered. */
function soundingHtml(depth: number, navyView: boolean) {
  const [whole, part] = depth.toFixed(navyView ? 2 : 1).split(".");
  return `<span>${whole}<sub>${part}</sub></span>`;
}

export default function MapClient({ datasets, submissions, onPick, selected, country, navyView, mapTheme }: MapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const leafletRef = useRef<import("leaflet").Map | null>(null);
  const baseRef = useRef<import("leaflet").LayerGroup | null>(null);
  // State, not a ref: data often arrives before Leaflet, and markers must wait for both.
  const [L, setL] = useState<typeof import("leaflet") | null>(null);
  const [close, setClose] = useState(false);

  useEffect(() => {
    let mounted = true;
    let cleanupDrag: (() => void) | null = null;

    import("leaflet").then((mod) => {
      const container = containerRef.current;
      if (!mounted || !container) return;
      const leaflet = mod.default ?? mod;

      const map = leaflet.map(container, {
        center: [2, 22],
        zoom: 4,
        zoomControl: false,
        minZoom: 2,
        maxZoom: 17,
        worldCopyJump: true,
      });
      map.fitBounds([[-36, 0], [12, 44]]);
      map.on("zoomend", () => setClose(map.getZoom() >= SOUNDING_ZOOM));

      const host = document.createElement("div");
      host.className = "zoom-host";
      const panel = document.createElement("div");
      panel.className = "zoom-panel";
      const button = (label: string, icon: string, onClick?: () => void) => {
        const el = document.createElement("button");
        el.type = "button";
        el.className = "zoom-btn";
        el.title = label;
        el.setAttribute("aria-label", label);
        el.innerHTML = icon;
        if (onClick) el.addEventListener("click", onClick);
        panel.appendChild(el);
        return el;
      };
      button("Zoom in", ICONS.plus, () => map.zoomIn());
      const grip = button("Drag to move zoom control", ICONS.grip);
      grip.classList.add("zoom-grip");
      grip.tabIndex = -1;
      button("Zoom out", ICONS.minus, () => map.zoomOut());
      host.appendChild(panel);
      container.appendChild(host);
      leaflet.DomEvent.disableClickPropagation(host);
      leaflet.DomEvent.disableScrollPropagation(host);
      cleanupDrag = makeDraggable(host, grip, "african_msdi_zoom_control_pos");

      leafletRef.current = map;
      setL(leaflet);
    });

    const container = containerRef.current;
    return () => {
      mounted = false;
      cleanupDrag?.();
      leafletRef.current?.remove();
      leafletRef.current = null;
      baseRef.current = null;
      container?.replaceChildren();
      setL(null);
    };
  }, []);

  useEffect(() => {
    const map = leafletRef.current;
    if (L && map) setBaseLayer(L, map, mapTheme, baseRef, containerRef);
  }, [L, mapTheme]);

  // Choosing an office flies to its survey; clearing it goes back out.
  const previousCountry = useRef(country);
  useEffect(() => {
    const map = leafletRef.current;
    if (!L || !map || previousCountry.current === country) return;
    previousCountry.current = country;
    const points = datasets.filter((d) => d.node_code === country);
    if (points.length) flyToSurvey(L, map, points);
    else map.flyToBounds([[-36, 0], [12, 44]], { duration: 1.4 });
  }, [L, country, datasets]);

  useEffect(() => {
    const map = leafletRef.current;
    if (!L || !map) return;
    const layer = L.layerGroup().addTo(map);

    const add = (lat: number, lon: number, size: number, html: string, title: string, z: number, onClick: () => void) => {
      const icon = L.divIcon({ html, className: "", iconSize: [size, size], iconAnchor: [size / 2, size / 2] });
      const marker = L.marker([lat, lon], { icon, title, alt: title, zIndexOffset: z });
      marker.on("click", onClick);
      marker.addTo(layer);
    };

    submissions.forEach((sub) => {
      if (sub.validation_status === "rejected") return;
      const picked = selected?.type === "csb" && selected.item.id === sub.id;
      add(Number(sub.lat), Number(sub.lon), 24,
        `<div class="voo-dot${picked ? " is-picked" : ""}" style="--tone:${CSB_COLORS[sub.validation_status]}"></div>`,
        `Vessel reading, ${Number(sub.depth_m).toFixed(1)} m, ${sub.validation_status}`, 0,
        () => onPick({ type: "csb", item: sub }));
    });

    NODES.forEach((node) => {
      const points = datasets.filter((d) => d.node_code === node.code);
      if (!points.length) return;

      if (!close) {
        const lat = points.reduce((t, p) => t + Number(p.lat), 0) / points.length;
        const lon = points.reduce((t, p) => t + Number(p.lon), 0) / points.length;
        add(lat, lon, 46, `<div class="buoy" style="--tone:${node.color}">${points.length}<b>${node.place}</b></div>`,
          `${node.place}: ${points.length} soundings. Zoom in.`, 1000, () => flyToSurvey(L, map, points));
        return;
      }

      const shown = navyView ? points : points.filter((_, i) => i % 3 === 0);
      shown.forEach((point) => {
        const picked = selected?.type === "dataset" && selected.item.id === point.id;
        add(Number(point.lat), Number(point.lon), 40,
          `<div class="sounding${picked ? " is-picked" : ""}" style="--tone:${node.color}">${soundingHtml(Number(point.depth_m), navyView)}</div>`,
          `${node.country}, ${Number(point.depth_m).toFixed(1)} m`, 500,
          () => onPick({ type: "dataset", item: point }));
      });
    });

    return () => { layer.remove(); };
  }, [L, datasets, submissions, navyView, close, selected, onPick]);

  return <div ref={containerRef} className="z-0 h-full w-full" />;
}

function flyToSurvey(L: typeof import("leaflet"), map: import("leaflet").Map, points: DataPoint[]) {
  const bounds = L.latLngBounds(points.map((p) => [Number(p.lat), Number(p.lon)]));
  // Keep the survey clear of the filter panel on wide screens.
  const left = map.getSize().x > 768 ? 330 : 40;
  map.flyToBounds(bounds, { paddingTopLeft: [left, 60], paddingBottomRight: [60, 60], maxZoom: 13, duration: 1.8 });
}

function setBaseLayer(
  L: typeof import("leaflet"),
  map: import("leaflet").Map,
  themeId: MapThemeId,
  baseRef: { current: import("leaflet").LayerGroup | null },
  containerRef: { current: HTMLDivElement | null },
) {
  const theme = MAP_THEMES[themeId] ?? MAP_THEMES.ocean;
  baseRef.current?.remove();

  const attribution = `${theme.attribution} | African MSDI`;
  const layers = [L.tileLayer(theme.url, { attribution, maxZoom: theme.maxZoom })];
  if (theme.labelsUrl) layers.push(L.tileLayer(theme.labelsUrl, { maxZoom: theme.maxZoom, pane: "overlayPane" }));
  if (theme.closeUp) {
    layers.push(L.tileLayer(MAP_THEMES[theme.closeUp].url, { minZoom: theme.maxZoom + 1, maxZoom: 17 }));
  }
  baseRef.current = L.layerGroup(layers).addTo(map);
  containerRef.current?.style.setProperty("--map-bg", theme.background);
}

function clamp(v: number, max: number) {
  return Math.max(0, Math.min(v, Math.max(0, max)));
}

function makeDraggable(el: HTMLDivElement, handle: HTMLElement, storageKey: string) {
  const existing = safeParsePos(localStorage.getItem(storageKey));
  if (existing) {
    // A position saved on a bigger screen must not strand the control off this one.
    el.style.left = `${clamp(existing.x, el.parentElement!.clientWidth - el.offsetWidth)}px`;
    el.style.top = `${clamp(existing.y, el.parentElement!.clientHeight - el.offsetHeight)}px`;
  } else {
    el.style.right = "12px";
    el.style.top = "24px";
  }

  let dragging = false;
  let startX = 0;
  let startY = 0;
  let startLeft = 0;
  let startTop = 0;

  const onPointerDown = (e: PointerEvent) => {
    dragging = true;
    handle.setPointerCapture(e.pointerId);
    const rect = el.getBoundingClientRect();
    startX = e.clientX;
    startY = e.clientY;
    const host = el.parentElement!.getBoundingClientRect();
    startLeft = rect.left - host.left;
    startTop = rect.top - host.top;

    el.style.right = "unset";
    el.style.left = `${startLeft}px`;
    el.style.top = `${startTop}px`;
    e.stopPropagation();
    e.preventDefault();
  };

  const onPointerMove = (e: PointerEvent) => {
    if (!dragging) return;
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;
    const x = clamp(startLeft + dx, el.parentElement!.clientWidth - el.offsetWidth);
    const y = clamp(startTop + dy, el.parentElement!.clientHeight - el.offsetHeight);
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    e.stopPropagation();
    e.preventDefault();
  };

  const onPointerUp = (e: PointerEvent) => {
    if (!dragging) return;
    dragging = false;

    try {
      const x = Math.round(parseFloat(el.style.left || "0"));
      const y = Math.round(parseFloat(el.style.top || "0"));
      localStorage.setItem(storageKey, JSON.stringify({ x, y }));
    } catch {
      // ignore
    }

    e.stopPropagation();
    e.preventDefault();
  };

  handle.addEventListener("pointerdown", onPointerDown, { passive: false });
  window.addEventListener("pointermove", onPointerMove, { passive: false });
  window.addEventListener("pointerup", onPointerUp, { passive: false });

  return () => {
    handle.removeEventListener("pointerdown", onPointerDown);
    window.removeEventListener("pointermove", onPointerMove);
    window.removeEventListener("pointerup", onPointerUp);
  };
}

function safeParsePos(raw: string | null): { x: number; y: number } | null {
  if (!raw) return null;
  try {
    const v = JSON.parse(raw) as { x?: unknown; y?: unknown };
    if (typeof v.x === "number" && typeof v.y === "number" && Number.isFinite(v.x) && Number.isFinite(v.y)) {
      return { x: v.x, y: v.y };
    }
    return null;
  } catch {
    return null;
  }
}
