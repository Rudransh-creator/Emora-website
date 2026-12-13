"use client";

import Image from "next/image";
import { useRef } from "react";
import { BellRing, Wifi, Zap } from "lucide-react";
import { BUTTONS, PROBLEM, stickerSrc } from "@/lib/content";
import { gsap, useGSAP } from "@/lib/gsap";
import { Section, Tile } from "@/components/ui/Section";

const ICONS = { zap: Zap, wifi: Wifi, bell: BellRing } as const;

export function ProblemSection() {
  const chips = useRef<HTMLUListElement>(null);

  // The six feelings pop in once, like the reference's floating bubbles.
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.from("li", {
          scale: 0.6,
          opacity: 0,
          duration: 0.7,
          ease: "back.out(1.7)",
          stagger: 0.09,
          scrollTrigger: { trigger: chips.current, start: "top 90%", once: true },
        });
      });
    },
    { scope: chips },
  );

  return (
    <Section id="problem" title={PROBLEM.title} srOnlyHeader className="!pt-10 md:!pt-16">
      <div className="grid gap-4 lg:grid-cols-12 lg:grid-rows-3">
        <Tile size="feature" className="flex min-h-[460px] flex-col justify-between p-7 md:p-12 lg:col-span-7 lg:row-span-3">
          <p
            data-reveal
            className="max-w-[24ch] font-display text-[1.9rem] font-medium leading-[1.1] tracking-tight md:text-[2.6rem]"
          >
            {PROBLEM.body}
          </p>
          <ul ref={chips} className="mt-14 flex flex-wrap gap-2" aria-label="The six feelings on the board">
            {BUTTONS.map((b) => (
              <li
                key={b.id}
                className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] py-1.5 pl-1.5 pr-4 font-voice text-[0.95rem] text-bone/90"
              >
                <Image src={stickerSrc(b.sticker)} alt="" width={28} height={28} className="size-7" />
                {b.t}
              </li>
            ))}
          </ul>
        </Tile>

        {PROBLEM.features.map((f, i) => {
          const Icon = ICONS[f.icon];
          return (
            <Tile key={f.title} size="minor" className="flex items-start gap-5 p-6 md:p-8 lg:col-span-5">
              <span className="grid size-11 shrink-0 place-items-center rounded-xl border border-white/10 text-accent">
                <Icon size={20} strokeWidth={1.75} />
              </span>
              <div>
                <h3 data-reveal data-reveal-delay={0.1 * i} className="mb-1.5 font-display text-xl font-semibold tracking-tight">
                  {f.title}
                </h3>
                <p data-reveal data-reveal-delay={0.1 * i + 0.08} className="text-ash">
                  {f.text}
                </p>
              </div>
            </Tile>
          );
        })}
      </div>
    </Section>
  );
}
