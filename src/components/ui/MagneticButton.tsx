"use client";

import { useRef, type ReactNode, type MouseEventHandler } from "react";
import { gsap, useGSAP, finePointer, prefersReducedMotion } from "@/lib/gsap";
import { TransitionLink } from "@/components/providers/PageTransition";

type Variant = "accent" | "ghost";
type Size = "sm" | "md" | "lg";

type Props = {
  children: ReactNode;
  /** Internal route (uses next/link + curtain) or external URL when `external`. */
  href?: string;
  external?: boolean;
  variant?: Variant;
  size?: Size;
  /** How far the button follows the pointer (0–1). */
  strength?: number;
  className?: string;
  type?: "button" | "submit";
  disabled?: boolean;
  onClick?: MouseEventHandler<HTMLElement>;
  ariaLabel?: string;
  /** Stretch to the container width (form submit buttons). */
  fullWidth?: boolean;
  /** External links open in a new tab unless this is false (e.g. mailto:). */
  newTab?: boolean;
};

const base =
  "relative inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-full font-medium tracking-tight outline-none transition-[background-color,border-color,box-shadow,color,opacity] duration-300 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent disabled:opacity-40";

const variants: Record<Variant, string> = {
  accent:
    "bg-accent text-accent-ink hover:shadow-[0_0_0_1px_color-mix(in_srgb,var(--color-accent)_40%,transparent),0_12px_48px_-8px_color-mix(in_srgb,var(--color-accent)_60%,transparent)]",
  ghost:
    "border border-white/15 bg-white/[0.04] text-bone backdrop-blur-md hover:border-accent/60 hover:bg-white/[0.07]",
};

const sizes: Record<Size, string> = {
  sm: "h-10 px-4 text-sm",
  md: "h-12 px-6 text-[0.95rem]",
  lg: "h-14 px-8 text-lg",
};

/**
 * Magnetic call-to-action. The outer shell drifts toward the pointer via
 * gsap.quickTo; the label drifts a little further for a parallax feel.
 */
export function MagneticButton({
  children,
  href,
  external,
  variant = "accent",
  size = "md",
  strength = 0.35,
  className = "",
  type = "button",
  disabled,
  onClick,
  ariaLabel,
  fullWidth,
  newTab = true,
}: Props) {
  const shell = useRef<HTMLSpanElement>(null);
  const label = useRef<HTMLSpanElement>(null);

  useGSAP(
    () => {
      const el = shell.current;
      const inner = label.current;
      if (!el || !inner || prefersReducedMotion()) return;

      const xTo = gsap.quickTo(el, "x", { duration: 0.7, ease: "power3.out" });
      const yTo = gsap.quickTo(el, "y", { duration: 0.7, ease: "power3.out" });
      const ixTo = gsap.quickTo(inner, "x", { duration: 0.7, ease: "power3.out" });
      const iyTo = gsap.quickTo(inner, "y", { duration: 0.7, ease: "power3.out" });

      const move = (e: PointerEvent) => {
        if (e.pointerType === "touch" || !finePointer()) return;
        const r = el.getBoundingClientRect();
        const dx = e.clientX - (r.left + r.width / 2);
        const dy = e.clientY - (r.top + r.height / 2);
        xTo(dx * strength);
        yTo(dy * strength);
        ixTo(dx * strength * 0.35);
        iyTo(dy * strength * 0.35);
      };
      const leave = () => {
        xTo(0);
        yTo(0);
        ixTo(0);
        iyTo(0);
        gsap.to(el, { scale: 1, duration: 0.6, ease: "elastic.out(1.1, 0.4)", overwrite: "auto" });
      };
      const down = () => gsap.to(el, { scale: 0.94, duration: 0.12, ease: "power2.out", overwrite: "auto" });
      const up = () => gsap.to(el, { scale: 1, duration: 0.7, ease: "elastic.out(1.1, 0.4)", overwrite: "auto" });

      el.addEventListener("pointermove", move);
      el.addEventListener("pointerleave", leave);
      el.addEventListener("pointerdown", down);
      el.addEventListener("pointerup", up);
      return () => {
        el.removeEventListener("pointermove", move);
        el.removeEventListener("pointerleave", leave);
        el.removeEventListener("pointerdown", down);
        el.removeEventListener("pointerup", up);
      };
    },
    { dependencies: [strength] },
  );

  const cls = `${base} ${variants[variant]} ${sizes[size]} ${fullWidth ? "w-full" : ""} ${className}`;
  const content = (
    <span ref={label} className="relative inline-flex items-center gap-2">
      {children}
    </span>
  );

  let control: ReactNode;
  if (href && external) {
    control = (
      <a
        href={href}
        target={newTab ? "_blank" : undefined}
        rel={newTab ? "noopener" : undefined}
        className={cls}
        onClick={onClick}
        aria-label={ariaLabel}
      >
        {content}
      </a>
    );
  } else if (href) {
    control = (
      <TransitionLink href={href} className={cls} onClick={onClick} aria-label={ariaLabel}>
        {content}
      </TransitionLink>
    );
  } else {
    control = (
      <button type={type} className={cls} disabled={disabled} onClick={onClick} aria-label={ariaLabel}>
        {content}
      </button>
    );
  }

  return (
    <span ref={shell} className={`${fullWidth ? "flex w-full" : "inline-flex"} will-change-transform`}>
      {control}
    </span>
  );
}
