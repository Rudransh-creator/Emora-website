"use client";

import { useRef } from "react";
import { JOURNEY } from "@/lib/content";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { Section, Tile } from "@/components/ui/Section";

/**
 * The four steps really are a sequence, so they are numbered. A message
 * "packet" travels a line drawn between the markers as you scroll, lighting
 * each step it reaches. The line is measured from the real marker positions,
 * so it runs horizontally on desktop and vertically on mobile.
 */
export function JourneySection() {
  const track = useRef<HTMLDivElement>(null);
  const line = useRef<HTMLDivElement>(null);
  const fill = useRef<HTMLDivElement>(null);
  const packet = useRef<HTMLSpanElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(
        {
          desktop: "(min-width: 1024px) and (prefers-reduced-motion: no-preference)",
          mobile: "(max-width: 1023px) and (prefers-reduced-motion: no-preference)",
        },
        (ctx) => {
          const horizontal = Boolean(ctx.conditions?.desktop);
          const accent = getComputedStyle(document.documentElement).getPropertyValue("--color-accent").trim();
          const markers = gsap.utils.toArray<HTMLElement>("[data-marker]");
          const el = line.current!;

          const measure = () => {
            const tr = track.current!.getBoundingClientRect();
            const pts = markers.map((m) => {
              const r = m.getBoundingClientRect();
              return { x: r.left + r.width / 2 - tr.left, y: r.top + r.height / 2 - tr.top };
            });
            const first = pts[0];
            const last = pts[pts.length - 1];
            const len = horizontal ? last.x - first.x : last.y - first.y;
            gsap.set(el, {
              left: first.x,
              top: first.y,
              width: horizontal ? len : 1,
              height: horizontal ? 1 : len,
            });
            return { pts, len };
          };

          const { pts, len } = measure();
          const onRefresh = () => measure();
          ScrollTrigger.addEventListener("refreshInit", onRefresh);

          gsap.set(fill.current, { transformOrigin: horizontal ? "left center" : "center top" });
          gsap.set(packet.current, { xPercent: -50, yPercent: -50 });

          const tl = gsap.timeline({
            defaults: { ease: "none" },
            scrollTrigger: { trigger: track.current, start: "top 72%", end: "bottom 62%", scrub: true },
          });
          tl.fromTo(fill.current, horizontal ? { scaleX: 0 } : { scaleY: 0 }, horizontal ? { scaleX: 1, duration: 1 } : { scaleY: 1, duration: 1 }, 0);
          tl.fromTo(
            packet.current,
            { x: 0, y: 0, autoAlpha: 1 },
            { x: () => (horizontal ? line.current!.offsetWidth : 0), y: () => (horizontal ? 0 : line.current!.offsetHeight), duration: 1 },
            0,
          );
          markers.forEach((m, i) => {
            const at = len > 0 ? (horizontal ? pts[i].x - pts[0].x : pts[i].y - pts[0].y) / len : 0;
            tl.to(m, { color: "#070709", backgroundColor: accent, borderColor: accent, duration: 0.02 }, Math.max(0, Math.min(0.98, at - 0.01)));
          });

          return () => ScrollTrigger.removeEventListener("refreshInit", onRefresh);
        },
      );
    },
    { scope: track },
  );

  return (
    <Section id="how-it-works" kicker={JOURNEY.kicker} title={JOURNEY.lead}>
      <div ref={track} className="relative">
        <ol className="grid gap-4 lg:grid-cols-4">
          {JOURNEY.steps.map((s, i) => (
            <li key={s.title} className="relative">
              <Tile size="minor" className="h-full p-6 pl-20 lg:p-7 lg:pt-24">
                <h3 data-reveal className="mb-2 font-display text-xl font-semibold tracking-tight">
                  {s.title}
                </h3>
                <p data-reveal data-reveal-delay="0.08" className="text-[0.95rem] leading-relaxed text-ash">
                  {s.text}
                </p>
              </Tile>
              <span
                data-marker
                aria-hidden="true"
                className="absolute left-5 top-6 z-20 grid size-9 place-items-center rounded-full border border-white/20 bg-obsidian font-display text-base font-semibold tabular-nums text-bone lg:left-7"
              >
                {i + 1}
              </span>
            </li>
          ))}
        </ol>

        {/* Drawn above the tiles, below the markers. */}
        <div ref={line} aria-hidden="true" className="pointer-events-none absolute z-10 bg-white/10" style={{ left: 0, top: 0, width: 0, height: 0 }}>
          <div ref={fill} className="absolute inset-0 bg-accent/70" />
          <span
            ref={packet}
            className="invisible absolute left-0 top-0 size-3 rounded-full bg-accent shadow-[0_0_18px_4px_var(--color-accent)]"
          />
        </div>
      </div>

      <Tile className="mt-4 flex flex-col gap-4 p-7 md:flex-row md:items-center md:gap-10 md:p-10">
        <span className="relative flex size-3 shrink-0" aria-hidden="true">
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-accent/60" />
          <span className="relative inline-flex size-3 rounded-full bg-accent" />
        </span>
        <h3 data-reveal className="font-display text-2xl font-semibold tracking-tight md:min-w-[18ch]">
          {JOURNEY.note.title}
        </h3>
        <p data-reveal data-reveal-delay="0.1" className="max-w-2xl text-ash">
          {JOURNEY.note.text}
        </p>
      </Tile>
    </Section>
  );
}
