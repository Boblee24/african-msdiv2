import type { Metadata } from "next";
import { NODES } from "@/lib/nodes";

export const metadata: Metadata = { title: "Architecture" };

const PRINCIPLES = [
  {
    title: "Each country keeps its data",
    text: "There is no central server. National offices hold their own surveys and answer queries through an API, the way EMODnet connects European member states.",
  },
  {
    title: "The public sees a thinned-out layer",
    text: "Public soundings are sparse and rounded to one decimal place. Full-density data stays on air-gapped servers at Rack Centre Lagos and Teraco Johannesburg, with no route to the public internet.",
  },
  {
    title: "Africa owns the servers",
    text: "Lodgment fees pay for hardware in African Tier-IV data centres up front, in place of a permanent bill to AWS or Azure. Owning the machines is also what makes the air gap possible.",
  },
  {
    title: "Oil companies fund it, working vessels feed it",
    text: "Vessels of opportunity carry recorders that need no crew input. International oil companies pay a $10,000 digital lodgment fee for each survey block.",
  },
  {
    title: "Ships can read it directly",
    text: "Data is served in the IHO S-102 format over REST, so any ECDIS navigation system can use it without a proprietary converter.",
  },
];

const PRECEDENTS = [
  { name: "OCIMS", place: "South Africa", role: "A national ocean data portal already works in Africa" },
  { name: "MEDIN", place: "United Kingdom", role: "Federated governance can coexist with military-grade data thinning" },
  { name: "EMODnet", place: "European Union", role: "Federated discovery works at continental scale" },
  { name: "Rack Centre", place: "Lagos", role: "Tier-IV data centre, proposed host for the Nigerian marine cloud" },
  { name: "Teraco", place: "Johannesburg", role: "Africa’s largest carrier-neutral data centre, proposed backup and home of SANHO’s air-gapped vault" },
];

const STREAMS = [
  { ...NODES[0], y: 70, system: "Teledyne CARIS", waters: "Lagos coast, Gulf of Guinea" },
  { ...NODES[1], y: 200, system: "Kenya Navy MBES", waters: "Mombasa harbour, East Africa" },
  { ...NODES[2], y: 330, system: "OCIMS, Esri ArcGIS", waters: "Cape Town, Durban approaches" },
];

export default function ArchitecturePage() {
  return (
    <>
      <header className="mx-auto max-w-6xl px-5 pb-12 pt-28 sm:px-10">
        <h1 className="text-[clamp(3rem,8vw,6.5rem)] font-black italic leading-[0.9] [word-spacing:0.06em]">
          Many sources, one basin
        </h1>
        <p className="mt-5 max-w-xl text-xl font-medium leading-snug">
          National offices and passing vessels feed a shared portal through IHO S-100 APIs. Each country
          decides what flows out.
        </p>
      </header>

      <div className="wave-edge text-foam" aria-hidden="true" />
      <div className="sheet pb-28 pt-12">
        <div className="mx-auto max-w-6xl px-5 sm:px-10">
          <div tabIndex={0} role="region" aria-label="System diagram" className="overflow-x-auto rounded-2xl">
            <FlowDiagram />
          </div>

          <h2 className="mt-24 text-5xl font-black italic leading-none">What holds it together</h2>
          <dl className="mt-10">
            {PRINCIPLES.map((p) => (
              <div key={p.title} className="grid gap-x-10 gap-y-2 border-t border-lagoon py-6 md:grid-cols-[1fr_1.4fr]">
                <dt className="text-2xl font-bold leading-tight">{p.title}</dt>
                <dd className="max-w-[60ch]">{p.text}</dd>
              </div>
            ))}
          </dl>

          <div className="mt-16 rounded-2xl bg-buff p-6 sm:p-10">
            <h2 className="text-4xl font-black italic leading-none">It has been done before</h2>
            <ul className="mt-8 grid gap-x-10 gap-y-7 sm:grid-cols-2">
              {PRECEDENTS.map((p) => (
                <li key={p.name}>
                  <h3 className="text-xl font-bold">{p.name} <span className="font-normal text-ink-soft">{p.place}</span></h3>
                  <p className="leading-snug">{p.role}</p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </>
  );
}

function FlowDiagram() {
  return (
    <svg viewBox="0 0 1080 600" className="block w-full min-w-[56rem] bg-abyss" role="img"
      aria-label="Nigeria, Kenya and South Africa each send S-102 data to the discovery portal. Vessels send readings by HTTP POST, which are checked first. The portal answers institutions and ships with S-100 JSON filtered by role.">
      <defs>
        <radialGradient id="basin">
          <stop stopColor="#14737c" /><stop offset="1" stopColor="#0a4a55" />
        </radialGradient>
      </defs>

      {STREAMS.map((s) => (
        <Stream key={s.code} color={s.glow} width={26} d={`M290 ${s.y} C 440 ${s.y}, 430 ${240 + (s.y - 200) * 0.35}, 590 ${240 + (s.y - 200) * 0.35}`} />
      ))}
      <Stream color="#ffc978" width={16} d="M290 495 C 470 495, 460 350, 600 330" />
      <Stream color="#d6eee7" width={26} d="M770 250 C 850 250, 850 250, 905 250" />

      {[176, 156].map((r) => (
        <ellipse key={r} cx="660" cy="250" rx={r} ry={r * 0.92} fill="none" stroke="#8fdccf" strokeOpacity={r === 176 ? 0.2 : 0.4} />
      ))}
      <ellipse cx="660" cy="250" rx="138" ry="127" fill="url(#basin)" stroke="#8fdccf" strokeWidth="2" />
      <text textAnchor="middle" fill="#f1faf6">
        <tspan x="660" y="212" fontSize="30" fontWeight="900" fontStyle="italic">Discovery</tspan>
        <tspan x="660" dy="29" fontSize="30" fontWeight="900" fontStyle="italic">portal</tspan>
        <tspan x="660" dy="32" fontSize="17" fill="#d6eee7">S-100 API gateway</tspan>
        <tspan x="660" dy="21" fontSize="17" fill="#d6eee7">Access by role</tspan>
        <tspan x="660" dy="21" fontSize="17" fill="#d6eee7">Data thinning</tspan>
      </text>

      {STREAMS.map((s) => (
        <text key={s.code} x="40" y={s.y - 16} fill="#d6eee7" fontSize="17">
          <tspan fontSize="25" fontWeight="900" fontStyle="italic" fill={s.glow}>{s.country}, {s.office}</tspan>
          <tspan x="40" dy="24">{s.system}</tspan>
          <tspan x="40" dy="21">{s.waters}</tspan>
        </text>
      ))}
      <text x="40" y="478" fill="#d6eee7" fontSize="17">
        <tspan fontSize="25" fontWeight="900" fontStyle="italic" fill="#ffc978">Working vessels</tspan>
        <tspan x="40" dy="24">On-board recorder, NMEA</tspan>
        <tspan x="40" dy="21">Sent by 4G or VSAT</tspan>
      </text>
      <text x="915" y="226" fill="#d6eee7" fontSize="17">
        <tspan fontSize="25" fontWeight="900" fontStyle="italic" fill="#f1faf6">Users</tspan>
        <tspan x="915" dy="24">Institutions</tspan>
        <tspan x="915" dy="21">Ships (ECDIS)</tspan>
      </text>

      <g fontSize="17" fill="#8fdccf">
        <text x="395" y="52">S-102 over REST</text>
        <text x="440" y="500">HTTP POST, checked against nearby surveys</text>
        <text x="812" y="290">S-100 JSON</text>
      </g>
      <text x="40" y="570" fontSize="17" fill="#8fdccf">Shared model: IHO S-100 Universal Hydrographic Data Model</text>
    </svg>
  );
}

/** A soft channel with droplets moving along it. */
function Stream({ d, color, width }: { d: string; color: string; width: number }) {
  return (
    <g fill="none" stroke={color} strokeLinecap="round">
      <path d={d} strokeWidth={width} strokeOpacity="0.16" />
      <path d={d} strokeWidth="4" className="flow" />
    </g>
  );
}
