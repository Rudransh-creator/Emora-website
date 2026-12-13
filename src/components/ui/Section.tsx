"use client";

import { useRef, type ReactNode } from "react";
import { useLineReveal } from "./useLineReveal";

type Props = {
  id?: string;
  kicker?: string;
  title?: ReactNode;
  lead?: ReactNode;
  /** Visually hide the header but keep it for screen readers. */
  srOnlyHeader?: boolean;
  aside?: ReactNode;
  children: ReactNode;
  className?: string;
};

/**
 * Section shell: left-aligned editorial header on a 12-column grid, then the
 * bento content. All `[data-reveal]` text inside gets the line reveal.
 */
export function Section({ id, kicker, title, lead, srOnlyHeader, aside, children, className = "" }: Props) {
  const ref = useRef<HTMLElement>(null);
  useLineReveal(ref);

  return (
    <section id={id} ref={ref} className={`relative mx-auto w-full max-w-[1400px] px-5 py-24 md:px-10 md:py-36 ${className}`}>
      {(title || kicker) && (
        <header
          className={
            srOnlyHeader
              ? "sr-only"
              : "mb-12 grid grid-cols-1 gap-6 md:mb-16 lg:grid-cols-12 lg:items-end"
          }
        >
          <div className="lg:col-span-7">
            {kicker && (
              <p data-reveal className="mb-5 text-base text-ash">
                {kicker}
              </p>
            )}
            {title && (
              <h2
                data-reveal
                className="font-display text-4xl font-semibold leading-[0.95] tracking-[-0.035em] font-stretch-[90%] md:text-6xl lg:text-7xl"
              >
                {title}
              </h2>
            )}
          </div>
          {(lead || aside) && (
            <div className="lg:col-span-4 lg:col-start-9">
              {lead && (
                <p data-reveal data-reveal-delay="0.15" className="max-w-md text-lg leading-relaxed text-ash">
                  {lead}
                </p>
              )}
              {aside}
            </div>
          )}
        </header>
      )}
      {children}
    </section>
  );
}

type TileProps = {
  children: ReactNode;
  className?: string;
  /** Larger tiles get larger radii: hierarchy, not a one-size kit. */
  size?: "feature" | "standard" | "minor";
  as?: "div" | "article" | "li";
};

const radius = { feature: "rounded-[2rem]", standard: "rounded-3xl", minor: "rounded-2xl" };

export function Tile({ children, className = "", size = "standard", as: Tag = "div" }: TileProps) {
  return <Tag className={`glass-tile overflow-hidden ${radius[size]} ${className}`}>{children}</Tag>;
}
