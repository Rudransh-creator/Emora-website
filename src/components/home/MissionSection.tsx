"use client";

import { MISSION } from "@/lib/content";

const STICKS = ["var(--color-blush)", "var(--color-butter)", "var(--color-mint)", "var(--color-sky)", "var(--color-lilac)"];
import { Section, Tile } from "@/components/ui/Section";

export function MissionSection() {
  return (
    <Section id="mission" kicker={MISSION.kicker} title={MISSION.title} lead={MISSION.body}>
      <h3 data-reveal className="mb-6 font-display text-2xl font-medium tracking-tight text-bone/90 md:text-3xl">
        {MISSION.valuesTitle}
      </h3>
      <ul className="grid grid-cols-2 gap-4 md:grid-cols-5">
        {MISSION.values.map((v, i) => (
          <li key={v.letter} className={i === MISSION.values.length - 1 ? "col-span-2 md:col-span-1" : ""}>
            <Tile size="minor" className="flex h-full flex-col p-6">
              {/* The reference drew each value as a lollipop: a letter on a stick. */}
              <span
                aria-hidden="true"
                className="font-display text-[6.5rem] font-bold leading-[0.8] tracking-tighter font-stretch-[75%] text-bone"
              >
                {v.letter}
              </span>
              <span aria-hidden="true" className="ml-[0.9rem] mt-3 h-14 w-[3px] rounded-full" style={{ background: `linear-gradient(${STICKS[i]}, transparent)` }} />
              <h4 data-reveal className="mt-3 font-display text-lg font-semibold">
                {v.name}
              </h4>
              <p data-reveal data-reveal-delay="0.06" className="text-sm leading-relaxed text-ash">
                {v.text}
              </p>
            </Tile>
          </li>
        ))}
      </ul>
    </Section>
  );
}
