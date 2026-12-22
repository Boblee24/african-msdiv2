"use client";

import { useState } from "react";
import { MAP_THEME_OPTIONS, type MapThemeId } from "@/lib/mapThemes";
import { CSB_COLORS, NODES, type NodeCode } from "@/lib/nodes";

export type Filters = { country: "all" | NodeCode; source: "all" | "survey" | "voo" };

type Props = {
  filters: Filters;
  onChange: (f: Filters) => void;
  counts: Record<NodeCode, number>;
  csb: { validated: number; flagged: number };
  navyView: boolean;
  onNavyView: (v: boolean) => void;
  mapTheme: MapThemeId;
  onMapTheme: (theme: MapThemeId) => void;
};

export default function FilterPanel({ filters, onChange, counts, csb, navyView, onNavyView, mapTheme, onMapTheme }: Props) {
  const [open, setOpen] = useState(false); // small screens only

  return (
    <section aria-label="Chart controls" className="absolute left-3 top-6 z-[450] w-[17.5rem] max-w-[calc(100vw-5rem)] rounded-2xl bg-foam shadow-[0_6px_24px_rgb(3_34_43/0.22)]">
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open}
        className="flex w-full items-center justify-between px-4 py-2.5 font-bold md:hidden">
        Filters and key <span aria-hidden="true">{open ? "−" : "+"}</span>
      </button>

      <div className={`${open ? "block" : "hidden"} scroll-inset max-h-[calc(100dvh-9rem)] overflow-y-auto rounded-2xl p-4 pt-1 md:block md:pt-4`}>
        <h2 className="text-xl font-black italic">Survey offices</h2>
        <ul className="-mx-2 mt-1">
          {NODES.map((n) => {
            const on = filters.country === n.code;
            return (
              <li key={n.code}>
                <button type="button" aria-pressed={on}
                  onClick={() => onChange({ ...filters, country: on ? "all" : n.code })}
                  className={`flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left ${on ? "bg-ink text-foam" : "hover:bg-shallow"}`}>
                  <span className="size-3.5 shrink-0 rounded-full border-2 border-white" style={{ background: n.color }} />
                  <span className="flex-1 leading-tight">{n.country} <span className="opacity-75">{n.office}</span></span>
                  <span className="font-bold tabular-nums">{counts[n.code]}</span>
                </button>
              </li>
            );
          })}
        </ul>

        <h2 className="mt-4 text-xl font-black italic">Vessel readings</h2>
        <ul className="mt-1">
          <VesselKey color={CSB_COLORS.validated} label="Validated" count={csb.validated} />
          <VesselKey color={CSB_COLORS.flagged} label="Flagged" count={csb.flagged} />
        </ul>

        <fieldset className="mt-4">
          <legend className="text-xl font-black italic">Resolution</legend>
          <div className="mt-1.5 grid grid-cols-2 rounded-full bg-shallow p-1">
            {[{ v: false, label: "Public" }, { v: true, label: "Navy" }].map((o) => (
              <label key={o.label} className="cursor-pointer rounded-full py-1 text-center font-bold has-checked:bg-ink has-checked:text-foam has-focus-visible:outline-3 has-focus-visible:outline-magenta">
                <input type="radio" name="resolution" className="sr-only" checked={navyView === o.v} onChange={() => onNavyView(o.v)} />
                {o.label}
              </label>
            ))}
          </div>
          <p className="mt-2 text-base leading-snug text-ink-soft">
            {navyView
              ? "Every sounding at full precision. In service this would need a naval login; here it is open for the demo."
              : "One sounding in three, with depths and positions rounded."}
          </p>
        </fieldset>

        <div className="mt-4 grid gap-3">
          <label className="block text-base font-medium">
            Show
            <select className="field mt-1" value={filters.source}
              onChange={(e) => onChange({ ...filters, source: e.target.value as Filters["source"] })}>
              <option value="all">Surveys and vessels</option>
              <option value="survey">Official surveys only</option>
              <option value="voo">Vessel readings only</option>
            </select>
          </label>
          <label className="block text-base font-medium">
            Base map
            <select className="field mt-1" value={mapTheme} onChange={(e) => onMapTheme(e.target.value as MapThemeId)}>
              {MAP_THEME_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </label>
        </div>
      </div>
    </section>
  );
}

function VesselKey({ color, label, count }: { color: string; label: string; count: number }) {
  return (
    <li className="flex items-center gap-2.5 py-0.5">
      <span className="mx-0.5 size-2.5 shrink-0 rotate-45" style={{ background: color }} />
      <span className="flex-1">{label}</span>
      <span className="font-bold tabular-nums">{count}</span>
    </li>
  );
}
