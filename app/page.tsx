import Link from "next/link";
import { ALL_SEED_POINTS } from "@/lib/seedData";
import { NODES } from "@/lib/nodes";

const SCALE_MAX = 60;
const TICKS = [0, 20, 40, 60];

export default function LandingPage() {
  return (
    <>
      <section className="flex min-h-svh flex-col justify-center px-5 pb-28 pt-24 sm:px-10 lg:px-16">
        <h1 className="font-black italic leading-[0.86] tracking-[-0.02em] [word-spacing:0.08em] text-[clamp(3.6rem,15vw,14.5rem)]">
          <span data-water-line className="block w-fit whitespace-nowrap">One chart</span>{" "}
          <span data-water-line className="block w-fit whitespace-nowrap">of Africa’s</span>{" "}
          <span data-water-line className="block w-fit whitespace-nowrap">seabed</span>
        </h1>
        <div className="mt-10 flex max-w-5xl flex-col gap-6 sm:flex-row sm:items-center sm:gap-12">
          <p className="max-w-[34rem] text-xl font-medium leading-snug sm:text-2xl">
            Nigeria, Kenya and South Africa each keep their own depth surveys.
            This prototype searches all three from one place, and the data never changes hands.
          </p>
          <Link href="/map" className="btn shrink-0 text-lg">Open the chart</Link>
        </div>
      </section>

      <section className="px-5 pb-24 pt-[38vh] text-foam sm:px-10 lg:px-16">
        <h2 className="max-w-3xl text-[clamp(2.5rem,6vw,5rem)] font-black italic leading-[0.98] [word-spacing:0.06em]">
          Sixty soundings, three coasts
        </h2>
        <p className="mt-5 max-w-xl text-xl text-lagoon">
          Every line is a reading from the prototype’s sample data, lowered to its depth in metres and
          ordered west to east.
        </p>

        <div className="mt-16 grid gap-16 lg:grid-cols-3 lg:gap-10">
          {NODES.map((node) => {
            const points = ALL_SEED_POINTS.filter((p) => p.node_code === node.code).sort((a, b) => a.lon - b.lon);
            const depths = points.map((p) => p.depth_m);
            return (
              <figure key={node.code}>
                <figcaption className="mb-5">
                  <span className="block text-3xl font-black italic" style={{ color: node.glow }}>{node.place}</span>
                  <span className="text-lagoon">
                    {node.country}, {node.office}. {Math.min(...depths)} to {Math.max(...depths)} m
                  </span>
                </figcaption>
                <div className="relative h-80 pl-8" role="img"
                  aria-label={`${points.length} depth readings off ${node.place}: ${depths.join(", ")} metres`}>
                  {TICKS.map((t) => (
                    <div key={t} className="absolute inset-x-0 flex items-center gap-2 text-sm text-lagoon"
                      style={{ top: `${(t / SCALE_MAX) * 100}%`, transform: "translateY(-50%)" }}>
                      <span className="w-6 text-right tabular-nums">{t}</span>
                      <span className={`h-px flex-1 ${t === 0 ? "bg-lagoon" : "bg-lagoon/20"}`} />
                    </div>
                  ))}
                  <div className="flex h-full justify-between">
                    {points.map((p) => (
                      <div key={p.dataset_id} className="lead relative w-px"
                        style={{ height: `${(p.depth_m / SCALE_MAX) * 100}%`, background: `linear-gradient(transparent, ${node.glow})` }}>
                        <span className="absolute left-1/2 top-full -translate-x-1/2 text-[13px] font-bold italic leading-tight tabular-nums"
                          style={{ color: node.glow }}>
                          {Math.round(p.depth_m)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </figure>
            );
          })}
        </div>
      </section>

      <section className="px-5 pb-32 pt-28 text-foam sm:px-10 lg:px-16">
        <h2 className="max-w-4xl text-[clamp(2.5rem,6vw,5rem)] font-black italic leading-[0.98] [word-spacing:0.06em]">
          Most of the seabed still needs measuring
        </h2>
        <p className="mt-5 max-w-xl text-xl text-lagoon">
          Tugs and ferries already cross these waters every day. Fitted with a small recorder, they can send
          depth readings as they go. Each one is checked against nearby surveys before it reaches the chart.
        </p>
        <div className="mt-10 flex flex-wrap gap-4">
          <Link href="/submit" className="btn bg-foam text-ink">Send a test ping</Link>
          <Link href="/architecture" className="btn btn-line">See how it connects</Link>
        </div>
        <p className="mt-28 max-w-xl text-base text-lagoon">
          Research prototype with simulated survey data. Not for navigation.
        </p>
      </section>
    </>
  );
}
