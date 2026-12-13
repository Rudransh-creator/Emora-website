"use client";

import type { RefObject } from "react";
import { gsap, ScrollTrigger, SplitText, useGSAP } from "@/lib/gsap";

/**
 * Staggered line-by-line reveal for every `[data-reveal]` element inside
 * `scope`. Lines rise 40px out of a mask while fading in (power4.out).
 * Optional `data-reveal-delay="0.2"` offsets an element within its group.
 */
export function useLineReveal(scope: RefObject<HTMLElement | null>, start = "top 88%") {
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const targets = gsap.utils.toArray<HTMLElement>("[data-reveal]", scope.current);
        targets.forEach((el) => {
          SplitText.create(el, {
            type: "lines",
            mask: "lines",
            linesClass: "split-line",
            autoSplit: true,
            onSplit(self) {
              return gsap.from(self.lines, {
                y: 40,
                opacity: 0,
                duration: 1.1,
                ease: "power4.out",
                stagger: 0.08,
                delay: Number(el.dataset.revealDelay ?? 0),
                scrollTrigger: { trigger: el, start, once: true },
              });
            },
          });
        });
        ScrollTrigger.refresh();
      });
      return () => mm.revert();
    },
    { scope },
  );
}
