"use client";

import Lenis from "lenis";
import { createContext, useContext, useEffect, useRef, type ReactNode, type RefObject } from "react";
import { gsap, ScrollTrigger, prefersReducedMotion } from "@/lib/gsap";

const LenisContext = createContext<RefObject<Lenis | null> | null>(null);

/** Returns a stable ref to the live Lenis instance (null until mounted). */
export function useLenisRef() {
  const ctx = useContext(LenisContext);
  if (!ctx) throw new Error("useLenisRef must be used inside <SmoothScrollProvider>");
  return ctx;
}

export const NAV_OFFSET = 104;

/** Smoothly scroll to an element id, clearing the floating nav. */
export function scrollToTarget(
  lenis: Lenis | null,
  target: string | number,
  opts: { immediate?: boolean } = {},
) {
  if (typeof target === "string") {
    const el = document.getElementById(target.replace(/^#/, ""));
    if (!el) return;
    if (lenis) lenis.scrollTo(el, { offset: -NAV_OFFSET, immediate: opts.immediate, duration: 1.4, force: true });
    else window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - NAV_OFFSET, behavior: opts.immediate ? "instant" : "smooth" });
    return;
  }
  if (lenis) lenis.scrollTo(target, { immediate: opts.immediate, duration: 1.2, force: true });
  else window.scrollTo({ top: target, behavior: opts.immediate ? "instant" : "smooth" });
}

export function SmoothScrollProvider({ children }: { children: ReactNode }) {
  const lenisRef = useRef<Lenis | null>(null);

  useEffect(() => {
    const lenis = new Lenis({
      lerp: 0.08,
      smoothWheel: !prefersReducedMotion(),
      autoRaf: false, // GSAP's ticker drives Lenis so both share one RAF loop.
    });
    lenisRef.current = lenis;

    // Every Lenis frame updates ScrollTrigger in the same tick: no jitter.
    lenis.on("scroll", ScrollTrigger.update);

    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    // Fonts and media can change layout after first paint.
    const refresh = () => ScrollTrigger.refresh();
    document.fonts?.ready.then(refresh).catch(() => {});
    window.addEventListener("load", refresh);

    return () => {
      window.removeEventListener("load", refresh);
      gsap.ticker.remove(tick);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  return <LenisContext.Provider value={lenisRef}>{children}</LenisContext.Provider>;
}
