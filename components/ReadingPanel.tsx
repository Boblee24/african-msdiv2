"use client";

import { useState, useEffect } from "react";
import type { DataPoint, CsbSubmission } from "@/lib/db";
import { CSB_COLORS, NODES } from "@/lib/nodes";

export type Selected =
  | { type: "dataset"; item: DataPoint }
  | { type: "csb"; item: CsbSubmission };

type Props = { selected: Selected; navyView: boolean; maxDepth: number; onClose: () => void };

const day = (value: string | null) =>
  value
    ? new Date(value).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })
    : "Unknown";

export default function ReadingPanel({ selected, navyView, maxDepth, onClose }: Props) {
  const [body, setBody] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [copied, setCopied] = useState(false);

  const id = selected.type === "dataset" ? selected.item.dataset_id : String(selected.item.id);

  useEffect(() => {
    const abort = new AbortController();
    setBody(null);
    setFailed(false);
    setCopied(false);
    fetch(`/api/datasets/${encodeURIComponent(id)}`, { signal: abort.signal })
      .then((r) => { if (!r.ok) throw new Error(); return r.json(); })
      .then((d) => setBody(JSON.stringify(d, null, 2)))
      .catch(() => { if (!abort.signal.aborted) setFailed(true); });
    return () => abort.abort();
  }, [id]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function copy() {
    if (!body) return;
    try {
      await navigator.clipboard.writeText(body);
      setCopied(true);
    } catch {
      // Clipboard blocked: the text is still there to select by hand.
    }
  }

  const { item } = selected;
  const depth = Number(item.depth_m);
  const precise = navyView || selected.type === "csb";
  const places = precise ? 5 : 2;
  const fill = Math.min(100, Math.max(6, (depth / Math.max(maxDepth, depth)) * 100));

  let title: string, color: string, rows: [string, string][];
  if (selected.type === "dataset") {
    const p = selected.item;
    title = p.custodian;
    color = NODES.find((n) => n.code === p.node_code)?.color ?? CSB_COLORS.flagged;
    rows = [["Dataset", p.dataset_id], ["Surveyed", day(p.survey_date)], ["Datum", p.vertical_datum]];
  } else {
    const s = selected.item;
    title = s.vessel_id;
    color = CSB_COLORS[s.validation_status];
    rows = [["Vessel reading", `CSB-${s.id}`], ["Taken", day(s.reading_datetime)], ["Check result", s.validation_status]];
  }
  rows.push(["Position", `${Number(item.lat).toFixed(places)}, ${Number(item.lon).toFixed(places)}`]);

  return (
    <aside aria-label="Selected reading"
      className="absolute inset-x-0 bottom-0 z-[470] flex max-h-[72%] flex-col overflow-y-auto rounded-t-2xl bg-foam shadow-[0_0_30px_rgb(3_34_43/0.3)] sm:inset-x-auto sm:inset-y-0 sm:right-0 sm:max-h-none sm:w-[25rem] sm:animate-[panel-in_0.35s_cubic-bezier(0.2,0.8,0.2,1)] sm:rounded-none">
      <div className="relative shrink-0 overflow-hidden bg-shallow px-5 pb-5 pt-7">
        <div aria-hidden="true" className="absolute inset-x-0 bottom-0 transition-[height] duration-700" style={{ height: `${fill}%` }}>
          <div className="water-fill h-3.5 bg-lagoon" />
          <div className="-mt-px h-full bg-lagoon" />
        </div>
        <div className="relative">
          <button type="button" onClick={onClose} aria-label="Close reading"
            className="absolute -right-1 -top-2 grid size-10 place-items-center rounded-full bg-foam text-xl font-bold hover:bg-ink hover:text-foam">
            <span aria-hidden="true">×</span>
          </button>
          <p className="text-7xl font-black italic leading-none tabular-nums">
            {depth.toFixed(precise ? 2 : 1)}<span className="ml-1 text-3xl">m</span>
          </p>
          <h2 className="mt-3 flex items-baseline gap-2 pr-6 text-xl font-bold leading-tight">
            <span className="size-3 shrink-0 rounded-full border-2 border-white" style={{ background: color }} />
            {title}
          </h2>
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-5 p-5">
        <dl className="grid grid-cols-[auto_1fr] gap-x-5 gap-y-1">
          {rows.map(([k, v]) => (
            <div key={k} className="contents">
              <dt className="text-ink-soft">{k}</dt>
              <dd className="text-right font-medium tabular-nums">{v}</dd>
            </div>
          ))}
        </dl>
        {selected.type === "csb" && selected.item.validation_reason && (
          <p className="leading-snug text-ink-soft">{selected.item.validation_reason}</p>
        )}

        <div className="flex min-h-56 flex-1 flex-col">
          <div className="mb-2 flex items-center justify-between gap-3">
            <h3 className="font-bold">{selected.type === "dataset" ? "S-102 API response" : "API response"}</h3>
            <button type="button" onClick={copy} disabled={!body} className="link text-base disabled:opacity-50">
              {copied ? "Copied" : "Copy JSON"}
            </button>
          </div>
          <pre tabIndex={0} className="min-h-0 flex-1 overflow-auto whitespace-pre-wrap break-words rounded-lg bg-abyss p-4 font-mono text-xs leading-relaxed text-shallow">
            <span className="text-lagoon">GET /api/datasets/{id}</span>{"\n\n"}
            {body ?? (failed ? "This record didn’t load. Close the panel and pick it again." : "Loading…")}
          </pre>
        </div>
      </div>
    </aside>
  );
}
