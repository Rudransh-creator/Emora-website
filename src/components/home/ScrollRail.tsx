"use client";

import { useEffect, useRef } from "react";
import { useLenisRef } from "@/components/providers/SmoothScrollProvider";

/**
 * A slim, draggable scroll rail (desktop only): the dark successor to the
 * reference's storybook bookmark that could be dragged to move through the page.
 */
export function ScrollRail() {
  const lenisRef = useLenisRef();
  const rail = useRef<HTMLDivElement>(null);
  const thumb = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const r = rail.current;
    const t = thumb.current;
    if (!r || !t) return;
    let dragging = false;

    const maxScroll = () => document.documentElement.scrollHeight - window.innerHeight;
    const travel = () => r.clientHeight - t.offsetHeight;
    const place = () => {
      if (dragging) return;
      const m = maxScroll();
      const p = m > 0 ? Math.min(1, Math.max(0, window.scrollY / m)) : 0;
      t.style.transform = `translateY(${p * travel()}px)`;
    };
    const jumpTo = (clientY: number) => {
      const rect = r.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, (clientY - rect.top - t.offsetHeight / 2) / travel()));
      t.style.transform = `translateY(${p * travel()}px)`;
      const top = p * maxScroll();
      const lenis = lenisRef.current;
      if (lenis) lenis.scrollTo(top, { immediate: true, force: true });
      else window.scrollTo(0, top);
    };
    const down = (e: PointerEvent) => {
      dragging = true;
      t.setPointerCapture?.(e.pointerId);
      document.body.style.userSelect = "none";
      jumpTo(e.clientY);
      e.preventDefault();
    };
    const move = (e: PointerEvent) => dragging && jumpTo(e.clientY);
    const up = () => {
      dragging = false;
      document.body.style.userSelect = "";
    };

    place();
    window.addEventListener("scroll", place, { passive: true });
    window.addEventListener("resize", place);
    r.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    return () => {
      window.removeEventListener("scroll", place);
      window.removeEventListener("resize", place);
      r.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
  }, [lenisRef]);

  return (
    <div
      ref={rail}
      aria-hidden="true"
      className="group fixed right-3 top-[22vh] z-[80] hidden h-[52vh] w-4 cursor-grab touch-none justify-center active:cursor-grabbing lg:flex"
    >
      <div className="absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-white/10" />
      <button
        ref={thumb}
        type="button"
        tabIndex={-1}
        className="relative h-14 w-1 rounded-full bg-bone/40 transition-[background-color,width] duration-300 group-hover:w-1.5 group-hover:bg-accent"
      />
    </div>
  );
}
