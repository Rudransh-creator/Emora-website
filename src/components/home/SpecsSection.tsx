"use client";

import { SPECS } from "@/lib/content";
import { Section, Tile } from "@/components/ui/Section";

export function SpecsSection() {
  const [lead, ...rest] = SPECS.items;
  const last = rest.pop()!;

  return (
    <Section id="specs" kicker={SPECS.kicker} title={SPECS.title}>
      <dl className="grid grid-cols-2 gap-4 lg:grid-cols-12">
        <Tile size="feature" className="col-span-2 flex flex-col justify-between gap-16 p-8 md:p-12 lg:col-span-6 lg:row-span-2">
          <dt className="order-2 text-lg text-ash">{lead.label}</dt>
          <dd className="order-1 font-display text-6xl font-bold leading-[0.9] tracking-[-0.03em] font-stretch-[88%] md:text-8xl xl:text-9xl">
            {lead.value}
          </dd>
        </Tile>
        {rest.map((s) => (
          <Tile key={s.value} size="minor" className="flex flex-col justify-between gap-10 p-6 md:p-7 lg:col-span-3">
            <dt className="order-2 text-sm text-ash">{s.label}</dt>
            <dd className="order-1 font-display text-3xl font-semibold tracking-[-0.02em] font-stretch-[92%] md:text-4xl">{s.value}</dd>
          </Tile>
        ))}
        <Tile className="col-span-2 flex flex-wrap items-center justify-between gap-4 p-7 md:p-9 lg:col-span-12">
          <dd className="flex items-center gap-4 font-display text-3xl font-semibold tracking-tight md:text-4xl">
            <span className="relative flex size-3" aria-hidden="true">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-accent/60" />
              <span className="relative inline-flex size-3 rounded-full bg-accent" />
            </span>
            {last.value}
          </dd>
          <dt className="text-ash">{last.label}</dt>
        </Tile>
      </dl>
    </Section>
  );
}
