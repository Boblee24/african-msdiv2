"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import dynamic from "next/dynamic";
import FilterPanel, { type Filters } from "@/components/FilterPanel";
import ReadingPanel, { type Selected } from "@/components/ReadingPanel";
import type { DataPoint, CsbSubmission } from "@/lib/db";
import { useMapTheme } from "@/hooks/useMapTheme";

const MapClient = dynamic(() => import("@/components/MapClient"), { ssr: false });

type CsbStats = { total: number; validated: number; flagged: number; rejected: number };

export default function DiscoveryPortal() {
  const { mapTheme, setMapTheme } = useMapTheme();
  const [all, setAll] = useState<DataPoint[]>([]);
  const [subs, setSubs] = useState<CsbSubmission[]>([]);
  const [csbStats, setCsbStats] = useState<CsbStats>({ total: 0, validated: 0, flagged: 0, rejected: 0 });
  const [filters, setFilters] = useState<Filters>({ country: "all", source: "all" });
  const [selected, setSelected] = useState<Selected | null>(null);
  const [navyView, setNavyView] = useState(false);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");

  const load = useCallback(async () => {
    setStatus("loading");
    try {
      const res = await fetch("/api/datasets");
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const d = await res.json();
      setAll(d.datasets);
      setSubs(d.submissions);
      setCsbStats(d.csbStats);
      setStatus("ready");
    } catch {
      setStatus("error");
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const datasets = useMemo(
    () => (filters.source === "voo" ? [] : all.filter((d) => filters.country === "all" || d.node_code === filters.country)),
    [all, filters],
  );
  const submissions = useMemo(() => (filters.source === "survey" ? [] : subs), [subs, filters.source]);
  const maxDepth = useMemo(() => Math.max(60, ...all.map((d) => Number(d.depth_m))), [all]);
  const onPick = useCallback((s: Selected) => setSelected(s), []);

  return (
    <div className="fixed inset-x-0 bottom-0 top-14 overflow-hidden">
      <h1 className="sr-only">Chart of survey soundings</h1>

      <MapClient
        datasets={datasets}
        submissions={submissions}
        onPick={onPick}
        selected={selected}
        country={filters.country}
        navyView={navyView}
        mapTheme={mapTheme}
      />

      <FilterPanel
        filters={filters}
        onChange={setFilters}
        counts={{
          NG: all.filter((d) => d.node_code === "NG").length,
          KE: all.filter((d) => d.node_code === "KE").length,
          ZA: all.filter((d) => d.node_code === "ZA").length,
        }}
        csb={csbStats}
        navyView={navyView}
        onNavyView={setNavyView}
        mapTheme={mapTheme}
        onMapTheme={setMapTheme}
      />

      {status !== "ready" && (
        <div role="status" className="absolute bottom-8 left-1/2 z-[460] flex w-max max-w-[90vw] -translate-x-1/2 items-center gap-4 rounded-full bg-ink px-6 py-3 text-foam">
          {status === "loading" ? "Loading soundings…" : (
            <>
              The survey database didn’t respond.
              <button type="button" onClick={load} className="font-bold underline underline-offset-4">Try again</button>
            </>
          )}
        </div>
      )}

      {selected && (
        <ReadingPanel selected={selected} navyView={navyView} maxDepth={maxDepth} onClose={() => setSelected(null)} />
      )}
    </div>
  );
}
