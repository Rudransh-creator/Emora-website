"use client";

import { useRef } from "react";
import { useLineReveal } from "@/components/ui/useLineReveal";

export function OrderHeader() {
  const ref = useRef<HTMLElement>(null);
  useLineReveal(ref, "top bottom");
  return (
    <header ref={ref} className="mb-10 grid gap-6 lg:grid-cols-12 lg:items-end">
      <div className="lg:col-span-8">
        <p data-reveal className="mb-4 text-base text-ash">
          Get your Emora
        </p>
        <h1
          data-reveal
          className="font-display text-5xl font-bold leading-[0.92] tracking-[-0.035em] font-stretch-[90%] md:text-8xl"
        >
          Order the Feelings Board
        </h1>
      </div>
      <p data-reveal data-reveal-delay="0.15" className="max-w-sm text-lg text-ash lg:col-span-4">
        Collect it at GIIS Smart Campus, then pay with PayNow.
      </p>
    </header>
  );
}
