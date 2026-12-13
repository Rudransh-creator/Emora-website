"use client";

import Image from "next/image";
import { usePathname } from "next/navigation";
import { useRef, useState } from "react";
import { Menu, X } from "lucide-react";
import { NAV_LINKS } from "@/lib/content";
import { gsap, useGSAP } from "@/lib/gsap";
import { TransitionLink } from "@/components/providers/PageTransition";
import { MagneticButton } from "@/components/ui/MagneticButton";

export function Navbar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const pill = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);

  // One entrance: the pill drops in once on first load.
  useGSAP(() => {
    gsap.from(pill.current, { y: -40, opacity: 0, duration: 1.1, ease: "power4.out", delay: 0.2 });
  });

  useGSAP(
    () => {
      if (!panel.current) return;
      if (open) gsap.fromTo(panel.current, { y: -12, opacity: 0 }, { y: 0, opacity: 1, duration: 0.45, ease: "power4.out" });
    },
    { dependencies: [open] },
  );

  const onOrder = pathname === "/order";

  return (
    <nav aria-label="Main" className="pointer-events-none fixed inset-x-0 top-4 z-[100] flex justify-center px-3 md:top-5">
      <div ref={pill} className="pointer-events-auto w-full max-w-[920px]">
        <div className="glass-tile flex h-14 items-center justify-between gap-2 rounded-full !bg-zinc-950/70 py-2 pl-5 pr-2 shadow-[0_20px_60px_-20px_rgba(0,0,0,0.8)]">
          <TransitionLink href="/" aria-label="Emora home" className="flex shrink-0 items-center rounded-full" onClick={() => setOpen(false)}>
            <Image src="/brand/emora-wordmark.png" alt="Emora" width={613} height={147} priority className="h-6 w-auto md:h-7" />
          </TransitionLink>

          <ul className="hidden items-center gap-0.5 lg:flex">
            {NAV_LINKS.map((l) => (
              <li key={l.id}>
                <TransitionLink
                  href={`/#${l.id}`}
                  className="rounded-full px-3.5 py-2 text-[0.95rem] text-ash transition-colors duration-300 hover:bg-white/[0.06] hover:text-bone"
                >
                  {l.label}
                </TransitionLink>
              </li>
            ))}
          </ul>

          <div className="flex items-center gap-1.5">
            <MagneticButton href="/order" size="sm" strength={0.4} className={onOrder ? "pointer-events-none" : ""}>
              {onOrder ? "Ordering" : "Order Now"}
            </MagneticButton>
            <button
              type="button"
              className="grid size-10 place-items-center rounded-full text-bone hover:bg-white/[0.06] lg:hidden"
              aria-label={open ? "Close menu" : "Open menu"}
              aria-expanded={open}
              aria-controls="mobile-menu"
              onClick={() => setOpen((v) => !v)}
            >
              {open ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        {open && (
          <div
            id="mobile-menu"
            ref={panel}
            className="glass-tile mt-2 rounded-3xl !bg-zinc-950/90 p-2 lg:hidden"
          >
            <ul className="flex flex-col">
              <li>
                <TransitionLink href="/" onClick={() => setOpen(false)} className="block rounded-2xl px-4 py-3 text-lg hover:bg-white/[0.06]">
                  Home
                </TransitionLink>
              </li>
              {NAV_LINKS.map((l) => (
                <li key={l.id}>
                  <TransitionLink
                    href={`/#${l.id}`}
                    onClick={() => setOpen(false)}
                    className="block rounded-2xl px-4 py-3 text-lg hover:bg-white/[0.06]"
                  >
                    {l.label}
                  </TransitionLink>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </nav>
  );
}
