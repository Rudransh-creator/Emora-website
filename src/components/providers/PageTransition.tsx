"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  type ComponentProps,
  type ReactNode,
} from "react";
import { gsap, ScrollTrigger, prefersReducedMotion } from "@/lib/gsap";
import { scrollToTarget, useLenisRef } from "./SmoothScrollProvider";

type TransitionApi = { navigate: (href: string) => void };
const TransitionContext = createContext<TransitionApi | null>(null);

export function usePageTransition() {
  const ctx = useContext(TransitionContext);
  if (!ctx) throw new Error("usePageTransition must be used inside <PageTransitionProvider>");
  return ctx;
}

/**
 * A curtain wipe between routes (ported from the reference's sessionStorage
 * curtain). The curtain covers the page, the route changes underneath, then
 * the curtain lifts off the top.
 */
export function PageTransitionProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const lenisRef = useLenisRef();
  const curtainRef = useRef<HTMLDivElement>(null);
  const covering = useRef(false);
  const pendingHash = useRef<string | null>(null);

  const navigate = useCallback(
    (href: string) => {
      const url = new URL(href, window.location.href);
      const hash = url.hash ? url.hash.slice(1) : null;

      // Same page: just glide to the anchor (or the top).
      if (url.pathname === window.location.pathname) {
        scrollToTarget(lenisRef.current, hash ?? 0);
        return;
      }

      pendingHash.current = hash;
      const destination = url.pathname + url.search;
      const curtain = curtainRef.current;

      if (!curtain || prefersReducedMotion()) {
        router.push(destination, { scroll: !hash });
        return;
      }

      covering.current = true;
      lenisRef.current?.stop();
      gsap
        .timeline()
        .set(curtain, { display: "flex", yPercent: 100 })
        .to(curtain, { yPercent: 0, duration: 0.6, ease: "power4.inOut" })
        .add(() => router.push(destination, { scroll: !hash }));
    },
    [router, lenisRef],
  );

  // When the new route has rendered: position the scroll, then lift the curtain.
  useEffect(() => {
    const lenis = lenisRef.current;
    const hash = pendingHash.current;
    pendingHash.current = null;

    const frame = requestAnimationFrame(() => {
      lenis?.start();
      lenis?.resize();
      ScrollTrigger.refresh();
      if (hash) scrollToTarget(lenis, hash, { immediate: true });
      else if (covering.current) scrollToTarget(lenis, 0, { immediate: true });

      const curtain = curtainRef.current;
      if (covering.current && curtain) {
        covering.current = false;
        gsap.to(curtain, {
          yPercent: -100,
          duration: 0.8,
          delay: 0.08,
          ease: "power4.inOut",
          onComplete: () => {
            gsap.set(curtain, { display: "none" });
          },
        });
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [pathname, lenisRef]);

  return (
    <TransitionContext.Provider value={{ navigate }}>
      {children}
      <div
        ref={curtainRef}
        aria-hidden="true"
        className="fixed inset-0 z-[120] hidden items-center justify-center bg-obsidian"
        style={{ transform: "translateY(100%)" }}
      >
        <div className="absolute inset-x-0 top-0 h-px bg-accent shadow-[0_0_40px_6px_var(--color-accent)]" />
        <Image src="/brand/emora-wordmark.png" alt="" width={613} height={147} className="h-10 w-auto opacity-90" priority={false} />
      </div>
    </TransitionContext.Provider>
  );
}

type TransitionLinkProps = ComponentProps<typeof Link> & { href: string };

/** next/link with the curtain transition and Lenis-aware anchor scrolling. */
export function TransitionLink({ href, onClick, target, ...rest }: TransitionLinkProps) {
  const { navigate } = usePageTransition();
  return (
    <Link
      href={href}
      target={target}
      {...rest}
      onClick={(e) => {
        onClick?.(e);
        if (e.defaultPrevented || target || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
        e.preventDefault();
        navigate(href);
      }}
    />
  );
}
