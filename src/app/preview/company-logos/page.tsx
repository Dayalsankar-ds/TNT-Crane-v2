import type { Metadata } from "next";
import { COMPANIES } from "@/components/site/services";

/**
 * /preview/company-logos — three layouts for the homepage's Family of
 * Companies section, for the client to pick from (call 2026-12-23: the
 * current one "felt uneven … the logos felt a little small and big", "maybe
 * a different layout, maybe long ways"). Not linked from the site and not
 * indexed. Delete this route once one is chosen and moved into
 * FamilyOfCompanies.tsx.
 */

export const metadata: Metadata = {
  title: "Company logo layouts | TNT Crane & Rigging",
  robots: { index: false, follow: false },
};

/** Width ÷ height of each mark's viewBox. */
const RATIO: Record<string, number> = {
  "/brand/tnt.svg": 323.45 / 112.65,
  "/brand/southway.svg": 360.03 / 67.24,
  "/brand/rms-cranes.svg": 356.86 / 62.13,
  "/brand/jms.svg": 207.39 / 66.07,
  "/brand/eagle-west.svg": 354.59 / 66.1,
};

/** Same AREA for every logo rather than the same height, so the wide marks
 *  don't look bigger than the compact ones. */
function Logo({ src, area }: { src: string; area: number }) {
  const ratio = RATIO[src];
  const height = Math.sqrt(area / ratio);
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt="" style={{ width: height * ratio, height }} className="max-w-full object-contain" />
  );
}

const ITEMS = COMPANIES.map((c) => ({ ...c, logo: c.logo ?? "/brand/tnt.svg" }));

function Option({ letter, name, note, children }: { letter: string; name: string; note: string; children: React.ReactNode }) {
  return (
    <section id={`option-${letter.toLowerCase()}`} className="scroll-mt-32 border-t border-black/10">
      <p className="bg-black px-4 py-3 font-body text-sm text-white sm:px-6 lg:px-[4.45vw]">
        <strong className="text-tnt-amber">Option {letter}: {name}.</strong> {note}
      </p>
      <div className="px-4 py-14 sm:px-6 lg:px-[4.45vw] lg:py-20">{children}</div>
    </section>
  );
}

function Heading({ center = false }: { center?: boolean }) {
  return (
    <div className={center ? "mx-auto max-w-3xl text-center" : "max-w-3xl"}>
      <p className="font-body text-[13px] font-bold tracking-[0.18em] text-tnt-amber uppercase">The TNT Family of Companies</p>
      <h2 className="mt-4 font-display text-5xl leading-[1.02] text-black uppercase sm:text-6xl">
        Different names. <span className="text-tnt-amber">One TNT.</span>
      </h2>
      <p className="mt-5 font-body text-base leading-relaxed text-black/70 sm:text-lg">
        Regional operating companies with deep local roots, backed by the fleet, engineering and
        iCARE safety program of TNT Crane &amp; Rigging.
      </p>
    </div>
  );
}

export default function CompanyLogoOptions() {
  return (
    <div className="bg-white">
      <Option letter="A" name="One row" note="All six logos in a single line, at matched sizes.">
        <Heading center />
        <ul className="mt-12 grid grid-cols-2 border-y border-black/15 md:grid-cols-3 xl:grid-cols-6">
          {ITEMS.map((c) => (
            <li key={c.id} className="flex flex-col items-center px-3 py-9 text-center xl:border-l xl:border-black/10 xl:first:border-l-0">
              <span className="grid h-16 w-full place-items-center"><Logo src={c.logo} area={6200} /></span>
              <h3 className="mt-5 font-display text-lg leading-tight text-black uppercase">{c.short}</h3>
              <p className="mt-1.5 font-body text-[13px] leading-snug text-black/60">{c.territory}</p>
            </li>
          ))}
        </ul>
      </Option>

      <Option letter="B" name="Long rows" note="One full-width line per company, read left to right.">
        <Heading />
        <ul className="mt-10 border-t border-black/70">
          {ITEMS.map((c) => (
            <li key={c.id} className="grid items-center gap-x-10 gap-y-3 border-b border-black/15 py-5 md:grid-cols-[16rem_minmax(0,1fr)_minmax(0,1fr)]">
              <span className="flex h-14 items-center"><Logo src={c.logo} area={7400} /></span>
              <h3 className="font-display text-2xl leading-tight text-black uppercase">{c.name}</h3>
              <p className="font-body text-base text-black/65 md:text-right">{c.territory}</p>
            </li>
          ))}
        </ul>
      </Option>

      <Option letter="C" name="Equal cards" note="Six cards of the same size, three across.">
        <Heading center />
        <ul className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {ITEMS.map((c) => (
            <li key={c.id} className="overflow-hidden rounded-xl border border-black/10">
              <span className="grid h-36 place-items-center bg-[#f5f4f0] px-6"><Logo src={c.logo} area={10500} /></span>
              <div className="border-t-2 border-tnt-amber p-5 text-center">
                <h3 className="font-display text-xl leading-tight text-black uppercase">{c.name}</h3>
                <p className="mt-1.5 font-body text-sm text-black/65">{c.territory}</p>
              </div>
            </li>
          ))}
        </ul>
      </Option>
    </div>
  );
}
