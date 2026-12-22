"use client";

import { useState, useEffect, useRef, type ReactNode } from "react";
import Link from "next/link";
import { dropAt } from "@/components/Water";

// ── Open-water boxes off the African coast, checked against the basemap: no land inside ──
const VOO_ZONES = [
  { name: "Gulf of Guinea (Lagos Approach)",    latMin: 6.301, latMax: 6.388, lonMin: 3.201, lonMax: 3.649, vessels: ["TUG-LAGOS-ATLANTIC-07", "FERRY-BAR BEACH-11", "FERRY-LAGOS-BADAGRY-06"] },
  { name: "Niger Delta Offshore",               latMin: 5.202, latMax: 5.777, lonMin: 4.801, lonMax: 5.076, vessels: ["TUG-APAPA-DELTA-03", "TUG-PORT-HARCOURT-01"] },
  { name: "Mombasa Harbour Approach",           latMin: -4.149, latMax: -4.000, lonMin: 39.736, lonMax: 39.799, vessels: ["VOO-MOMBASA-KIUNGA-02"] },
  { name: "Dar es Salaam Channel",              latMin: -6.811, latMax: -6.701, lonMin: 39.303, lonMax: 39.449, vessels: ["VOO-MOMBASA-KIUNGA-02"] },
  { name: "Cape Town Table Bay",                latMin: -33.862, latMax: -33.824, lonMin: 18.331, lonMax: 18.471, vessels: ["VOO-CT-ROBBEN-14"] },
  { name: "Durban Harbour Approach",            latMin: -29.949, latMax: -29.801, lonMin: 31.068, lonMax: 31.149, vessels: ["TUG-DURBAN-BLUFF-09"] },
];

const AUTO_PING_INTERVAL_MS = 4000;
const AUTO_PING_DURATION_MS = 15000;

function randBetween(min: number, max: number, decimals = 6) {
  return parseFloat((Math.random() * (max - min) + min).toFixed(decimals));
}

type PingStatus = "validated" | "flagged" | "rejected" | "pending" | "failed";

type PingLog = {
  id: number;
  vesselId: string;
  zone: string;
  lat: number;
  lon: number;
  depth_m: number;
  status: PingStatus;
  reason: string;
  confidence: number;
  timestamp: string;
};

// color: on the log's light background. glow: inside the echo sounder.
const STATUS: Record<PingStatus, { label: string; color: string; glow: string }> = {
  validated: { label: "Validated", color: "#1c7a40", glow: "#8fe3a0" },
  flagged: { label: "Flagged", color: "#96490a", glow: "#ffc978" },
  rejected: { label: "Rejected", color: "#a82020", glow: "#ffb3a6" },
  pending: { label: "Checking", color: "#35605a", glow: "#d6eee7" },
  failed: { label: "Not sent", color: "#a82020", glow: "#ffb3a6" },
};

const TABS = [
  { key: "voo", label: "Vessel sonar" },
  { key: "ioc", label: "Oil company lodgment" },
] as const;

export default function DataIngestionPage() {
  const [tab, setTab] = useState<"voo" | "ioc">("voo");

  return (
    <>
      <header className="mx-auto max-w-6xl px-5 pb-12 pt-28 sm:px-10">
        <h1 className="text-[clamp(3rem,8vw,6.5rem)] font-black italic leading-[0.9] [word-spacing:0.06em]">
          How depths get in
        </h1>
        <p className="mt-5 max-w-xl text-xl font-medium leading-snug">
          Two ways to feed the chart: working vessels that measure as they sail, and oil companies that
          hand over surveys before they drill. Try both.
        </p>
      </header>

      <div className="wave-edge text-foam" aria-hidden="true" />
      <div className="sheet min-h-[60vh] pb-24 pt-8">
        <div className="mx-auto max-w-6xl px-5 sm:px-10">
          <div role="group" aria-label="Ingestion route" className="mb-10 inline-flex flex-wrap rounded-3xl bg-shallow p-1">
            {TABS.map((t) => (
              <button key={t.key} type="button" onClick={() => setTab(t.key)} aria-pressed={tab === t.key}
                className={`rounded-full px-3 py-2 font-bold sm:px-5 ${tab === t.key ? "bg-ink text-foam" : "hover:bg-lagoon"}`}>
                {t.label}
              </button>
            ))}
          </div>
          {tab === "voo" ? <VooTab /> : <IocTab />}
        </div>
      </div>
    </>
  );
}

// ── Vessel sonar ──────────────────────────────────────────────────────────────

function VooTab() {
  const [log, setLog] = useState<PingLog[]>([]);
  const [pinging, setPinging] = useState(false);
  const [autoMode, setAutoMode] = useState(false);
  const busy = useRef(false);
  const idRef = useRef(1);

  useEffect(() => {
    if (!autoMode) return;
    firePing();
    const every = setInterval(firePing, AUTO_PING_INTERVAL_MS);
    const stop = setTimeout(() => setAutoMode(false), AUTO_PING_DURATION_MS);
    return () => { clearInterval(every); clearTimeout(stop); };
  // firePing only touches refs and setters
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoMode]);

  async function firePing() {
    if (busy.current) return;
    busy.current = true;
    setPinging(true);
    dropAt(window.innerWidth * 0.72, 210, 1.4);

    const zone = VOO_ZONES[Math.floor(Math.random() * VOO_ZONES.length)];
    const vesselId = zone.vessels[Math.floor(Math.random() * zone.vessels.length)];
    const lat = randBetween(zone.latMin, zone.latMax);
    const lon = randBetween(zone.lonMin, zone.lonMax);
    const depth_m = randBetween(5, 80, 2);
    const now = new Date().toISOString();
    const id = idRef.current++;
    const settle = (patch: Partial<PingLog>) =>
      setLog((prev) => prev.map((e) => (e.id === id ? { ...e, ...patch } : e)));

    setLog((prev) => [{
      id, vesselId, zone: zone.name, lat, lon, depth_m,
      status: "pending", reason: "", confidence: 0, timestamp: now,
    }, ...prev.slice(0, 49)]);

    try {
      const res = await fetch("/api/submissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ vessel_id: vesselId, lat, lon, depth_m, reading_datetime: now }),
      });
      const data = await res.json();
      if (!res.ok) settle({ status: "failed", reason: data.error ?? "The gateway refused this reading." });
      else settle(data.validation);
    } catch {
      settle({ status: "failed", reason: "Couldn’t reach the gateway. Check your connection and ping again." });
    } finally {
      busy.current = false;
      setPinging(false);
    }
  }

  const count = (s: PingStatus) => log.filter((e) => e.status === s).length;

  return (
    <div className="grid gap-10 lg:grid-cols-[1.25fr_1fr]">
      <div>
        <EchoSounder log={log} />
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <button type="button" onClick={firePing} disabled={pinging} className="btn">
            {pinging ? "Checking reading…" : "Send a sonar ping"}
          </button>
          <button type="button" onClick={() => setAutoMode((v) => !v)} aria-pressed={autoMode} className="btn btn-line">
            {autoMode ? "Stop" : "Ping for 15 seconds"}
          </button>
        </div>
        <p className="mt-6 max-w-xl leading-snug text-ink-soft">
          A recorder on board reads the vessel’s echo sounder over NMEA 0183 and sends each depth by 4G or
          satellite. Nobody types anything in. The gateway compares it with surveys within 10 km, then
          validates, flags or rejects it. Vessels and positions here are made up.
        </p>
      </div>

      <section aria-label="Readings received">
        <dl className="mb-4 flex gap-8">
          {([["Sent", log.length], ["Validated", count("validated")], ["Flagged", count("flagged")], ["Rejected", count("rejected")]] as const).map(([k, v]) => (
            <div key={k} className="flex flex-col-reverse">
              <dt className="text-base text-ink-soft">{k}</dt>
              <dd className="text-4xl font-black italic leading-none tabular-nums">{v}</dd>
            </div>
          ))}
        </dl>
        <ol className="max-h-[26rem] divide-y divide-lagoon overflow-y-auto border-y border-lagoon" aria-live="polite">
          {log.length === 0 && <li className="py-10 text-ink-soft">No readings yet. Send a ping to see one checked.</li>}
          {log.map((e) => (
            <li key={e.id} className="py-3">
              <div className="flex items-baseline justify-between gap-3">
                <span className="font-bold">{e.vesselId}</span>
                <span className="font-bold" style={{ color: STATUS[e.status].color }}>{STATUS[e.status].label}</span>
              </div>
              <p className="text-base leading-snug tabular-nums text-ink-soft">
                {e.depth_m.toFixed(2)} m, {e.zone}, {new Date(e.timestamp).toLocaleTimeString()}
                {e.confidence > 0 && `, ${e.confidence}% confidence`}
              </p>
              {e.reason && <p className="mt-1 text-base leading-snug">{e.reason}</p>}
            </li>
          ))}
        </ol>
        <Link href="/map" className="link mt-4 inline-block">See vessel readings on the chart</Link>
      </section>
    </div>
  );
}

/** The last dozen readings drawn as an echo sounder trace, newest on the right. */
function EchoSounder({ log }: { log: PingLog[] }) {
  const SLOTS = 12;
  const recent = log.slice(0, SLOTS).reverse();
  const x = (i: number) => 60 + (i + SLOTS - recent.length) * 48;
  const y = (depth: number) => 70 + depth * 3.1;
  const newest = recent[recent.length - 1];
  const bed = recent.map((e, i) => `${x(i)},${y(e.depth_m)}`).join(" L");

  return (
    <svg viewBox="0 0 640 360" role="img" className="w-full rounded-2xl bg-abyss"
      aria-label={newest ? `Echo sounder. Latest depth ${newest.depth_m} metres.` : "Echo sounder, waiting for a ping"}>
      <defs>
        <linearGradient id="water" x2="0" y2="1">
          <stop stopColor="#14737c" /><stop offset="1" stopColor="#03222b" />
        </linearGradient>
      </defs>
      <rect y="66" width="640" height="294" fill="url(#water)" />
      <rect width="640" height="68" fill="#d6eee7" />
      {[20, 40, 60, 80].map((d) => (
        <g key={d}>
          <path d={`M44 ${y(d)}H640`} stroke="#8fdccf" strokeOpacity="0.2" />
          <text x="36" y={y(d) + 5} textAnchor="end" fontSize="15" fill="#8fdccf">{d}</text>
        </g>
      ))}

      {recent.length > 1 && (
        <path d={`M${x(0)},360 L${bed} L${x(recent.length - 1)},360Z`} fill="#8fdccf" fillOpacity="0.14" stroke="#8fdccf" strokeOpacity="0.5" />
      )}
      {recent.map((e, i) => {
        const latest = e === newest;
        const tone = STATUS[e.status].glow;
        return (
          <g key={e.id} fill={tone}>
            <path d={`M${x(i)} 74V${y(e.depth_m)}`} pathLength={1} strokeDasharray="1" stroke={tone}
              strokeWidth={latest ? 3 : 1.2} strokeOpacity={latest ? 1 : 0.45}
              style={latest ? { animation: "ping 0.7s cubic-bezier(0.2,0.8,0.3,1)" } : undefined} />
            <circle cx={x(i)} cy={y(e.depth_m)} r={latest ? 6 : 3.5} />
            <text x={x(i)} y={y(e.depth_m) + 22} textAnchor="middle" fontSize={latest ? 20 : 14} fontWeight="700" fontStyle="italic">
              {Math.round(e.depth_m)}
            </text>
          </g>
        );
      })}

      <g style={{ animation: "bob 4s ease-in-out infinite", transformOrigin: "588px 60px" }}>
        <path d="M552 52h78l-9 21h-58z" fill="#06303a" />
        <path d="M572 34h26v18h-26z" fill="#f1faf6" stroke="#06303a" strokeWidth="2" />
        <path d="M602 24h8v28h-8z" fill="#b3206f" />
      </g>
      <path d="M0 68q20-7 40 0t40 0 40 0 40 0 40 0 40 0 40 0 40 0 40 0 40 0 40 0 40 0 40 0 40 0 40 0 40 0" fill="none" stroke="#f1faf6" strokeWidth="3" />
      {!newest && <text x="320" y="215" textAnchor="middle" fontSize="20" fill="#d6eee7">Waiting for a ping</text>}
    </svg>
  );
}

// ── Oil company lodgment ──────────────────────────────────────────────────────

const IOC_COMPANIES = [
  "Shell Petroleum Development Company (SPDC)",
  "Chevron Nigeria Limited (CNL)",
  "TotalEnergies EP Nigeria",
  "ExxonMobil Exploration & Production Nigeria",
  "ENI Nigeria / NAOC",
];

const OIL_BLOCKS = [
  "OML-118 (Bonga Deep-water, Nigeria)",
  "OML-130 (Akpo Field, Nigeria)",
  "OML-133 (Erha Field, Nigeria)",
  "Block 5C (Rovuma Basin, Mozambique)",
  "Block 15/06 (Angola Ultra-deepwater)",
  "OML-85 (Mombasa Offshore, Kenya)",
  "OML-140 (Agbami Field, Nigeria)",
];

type IocForm = { company: string; block: string; filename: string; fee: boolean; terms: boolean };
const EMPTY: IocForm = { company: "", block: "", filename: "", fee: false, terms: false };

function IocTab() {
  const [form, setForm] = useState<IocForm>(EMPTY);
  const [step, setStep] = useState<"form" | "processing" | "done">("form");
  const [licence, setLicence] = useState("");
  const update = (patch: Partial<IocForm>) => setForm((f) => ({ ...f, ...patch }));

  // Nothing leaves the browser: the wait only stands in for processing.
  useEffect(() => {
    if (step !== "processing") return;
    const t = setTimeout(() => {
      setLicence(`DEMO-DRL-${new Date().getFullYear()}-${randBetween(1000, 9999, 0)}`);
      setStep("done");
      dropAt(window.innerWidth * 0.5, 200, 1.4);
    }, 2200);
    return () => clearTimeout(t);
  }, [step]);

  if (step === "done") {
    const expires = new Date();
    expires.setFullYear(expires.getFullYear() + 3);
    const rows = [
      ["Licence number", licence],
      ["Company", form.company],
      ["Block", form.block],
      ["Survey file", form.filename || "None attached"],
      ["Lodgment fee", "₦16,500,000 (about $10,000)"],
      ["Data held at", "Rack Centre Lagos, Teraco Johannesburg"],
      ["Valid until", expires.toLocaleDateString("en-GB", { year: "numeric", month: "long", day: "numeric" })],
    ];
    return (
      <div className="grid items-start gap-10 lg:grid-cols-[1.25fr_1fr]">
        <div className="relative overflow-hidden rounded-2xl bg-buff p-6 sm:p-8">
          <span aria-hidden="true" className="absolute -right-2 bottom-4 -rotate-12 text-8xl font-black italic text-magenta/15">Specimen</span>
          <h2 className="text-3xl font-black italic">Specimen drilling licence</h2>
          <p className="mt-1">Demonstration only. No fee was charged and no licence was issued.</p>
          <dl className="relative mt-6 grid gap-x-8 gap-y-3 sm:grid-cols-2">
            {rows.map(([k, v]) => (
              <div key={k}><dt className="text-base text-ink-soft">{k}</dt><dd className="font-bold leading-snug">{v}</dd></div>
            ))}
          </dl>
        </div>
        <div>
          <h3 className="text-2xl font-black italic">Where the fee would go</h3>
          <p className="mt-2 leading-snug">
            Each fee buys servers at Rack Centre Lagos and Teraco Johannesburg. Because African institutions own
            the hardware, the full-resolution vault can stay off the public internet while a thinned-out safety
            layer goes on the chart.
          </p>
          <button type="button" className="btn mt-6" onClick={() => { setForm(EMPTY); setStep("form"); }}>Lodge another survey</button>
        </div>
      </div>
    );
  }

  const working = step === "processing";
  const canSubmit = !!(form.company && form.block && form.fee && form.terms) && !working;

  return (
    <div className="grid items-start gap-10 lg:grid-cols-[1.25fr_1fr]">
      <form className="grid gap-5" onSubmit={(e) => { e.preventDefault(); if (canSubmit) setStep("processing"); }}>
        <fieldset disabled={working} className="contents">
          <label className="block font-medium">
            Oil company
            <select required className="field mt-1" value={form.company} onChange={(e) => update({ company: e.target.value })}>
              <option value="">Select a company</option>
              {IOC_COMPANIES.map((c) => <option key={c}>{c}</option>)}
            </select>
          </label>
          <label className="block font-medium">
            Survey block
            <select required className="field mt-1" value={form.block} onChange={(e) => update({ block: e.target.value })}>
              <option value="">Select a block</option>
              {OIL_BLOCKS.map((b) => <option key={b}>{b}</option>)}
            </select>
          </label>
          <label className="block font-medium">
            Survey file <span className="font-normal text-ink-soft">(optional: .segy, .csar, .bag, .xyz or .csv)</span>
            <input type="file" accept=".segy,.bag,.csar,.xyz,.csv" className="field mt-1 file:mr-3 file:font-bold"
              onChange={(e) => update({ filename: e.target.files?.[0]?.name ?? "" })} />
            <span className="mt-1 block text-base font-normal text-ink-soft">Only the file name is used. The file stays on your computer.</span>
          </label>
          <Check checked={form.fee} onChange={(fee) => update({ fee })}>
            The company will pay the ₦16,500,000 lodgment fee (about $10,000)
          </Check>
          <Check checked={form.terms} onChange={(terms) => update({ terms })}>
            The full survey goes to the national hydrographic authority, and a thinned-out version is published on the chart
          </Check>
        </fieldset>
        <div>
          <button type="submit" disabled={!canSubmit} className="btn">
            {working ? "Lodging survey…" : "Lodge survey (demo)"}
          </button>
        </div>
      </form>

      <aside className="rounded-2xl bg-buff p-6">
        <h2 className="text-2xl font-black italic">The proposed rule</h2>
        <p className="mt-2 leading-snug">
          Under the proposed African Ocean Data Governance Framework, an oil company surveying in African
          waters lodges its full-resolution depths with the national authority before it gets a drilling
          licence. The fee is $10,000 for each survey block.
        </p>
        <p className="mt-4 font-bold leading-snug">
          This form is a simulation. It takes no payment, and the companies listed are examples, not participants.
        </p>
      </aside>
    </div>
  );
}

function Check({ checked, onChange, children }: { checked: boolean; onChange: (v: boolean) => void; children: ReactNode }) {
  return (
    <label className="flex cursor-pointer items-start gap-3 leading-snug">
      <input type="checkbox" required checked={checked} onChange={(e) => onChange(e.target.checked)} className="mt-0.5 size-5 shrink-0 accent-magenta" />
      <span>{children}</span>
    </label>
  );
}
