"use client";

import Image from "next/image";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { BellRing, Volume2, VolumeX } from "lucide-react";
import { APP, BUTTONS, HERO, STICKERS, stickerSrc, type StickerKey } from "@/lib/content";
import { HOTSPOTS, PRODUCT_IMAGE } from "@/lib/product";
import { playChime } from "@/lib/chime";
import { gsap, useGSAP, finePointer, prefersReducedMotion } from "@/lib/gsap";
import { MagneticButton } from "@/components/ui/MagneticButton";
import { TransitionLink } from "@/components/providers/PageTransition";

const VIDEO_SRC = "/hero-loop.mp4";
const MILESTONES = [0.15, 0.5, 0.85];

type Note = { key: number; sticker: StickerKey; t: string; pin: string };

const subscribeNoop = () => () => {};
function useHydrated() {
  return useSyncExternalStore(subscribeNoop, () => true, () => false);
}

function KineticHeadline({ text, index }: { text: string; index: number }) {
  return (
    <h2
      data-headline={index}
      className="invisible absolute inset-x-0 bottom-0 max-w-[12ch] font-display text-5xl font-bold leading-[0.9] tracking-tighter font-stretch-[96%] text-bone md:text-8xl"
    >
      {text.split(" ").map((word, i) => (
        <span key={i} className="inline-block overflow-hidden pb-[0.08em] align-bottom">
          <span data-word className="inline-block will-change-transform">
            {word}
            {" "}
          </span>
        </span>
      ))}
    </h2>
  );
}

/** The caregiver's phone: newest alert on top, three at most. */
function PhonePreview({ notes }: { notes: Note[] }) {
  const list = useRef<HTMLUListElement>(null);
  useGSAP(
    () => {
      if (!notes.length || prefersReducedMotion()) return;
      gsap.fromTo("li:first-child", { y: -28, opacity: 0, scale: 0.96 }, { y: 0, opacity: 1, scale: 1, duration: 0.7, ease: "back.out(1.6)" });
    },
    { scope: list, dependencies: [notes[0]?.key] },
  );
  return (
    <aside
      aria-label="Caregiver phone preview"
      className="glass-tile pointer-events-auto w-[300px] rounded-[2rem] !bg-zinc-950/75 p-3 shadow-[0_40px_80px_-30px_rgba(0,0,0,0.9)]"
    >
      <div className="rounded-[1.6rem] border border-white/10 bg-black/40 p-4">
        <div className="mb-4 flex items-center justify-between text-xs text-ash">
          <span>{APP.phone.home}</span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-1.5 rounded-full bg-emerald-400" />
            {APP.phone.online}
          </span>
        </div>
        <ul ref={list} className="space-y-2" aria-live="polite">
          {notes.length === 0 && (
            <li className="rounded-2xl border border-dashed border-white/15 p-4 text-sm text-ash">{HERO.tapHint}. The alert lands here.</li>
          )}
          {notes.map((n, i) => (
            <li
              key={n.key}
              className={`flex items-center gap-3 rounded-2xl border p-3 transition-opacity ${
                i === 0 ? "border-accent/40 bg-white/[0.06]" : "border-white/10 bg-white/[0.02] opacity-60"
              }`}
            >
              <Image src={stickerSrc(n.sticker)} alt="" width={40} height={40} className="size-10 shrink-0" />
              <div className="min-w-0 flex-1">
                <p className="flex items-center justify-between gap-2 text-[0.7rem] text-ash">
                  <span>
                    {APP.device}, Button {n.pin}
                  </span>
                  <span>now</span>
                </p>
                <p className="truncate font-voice text-[0.95rem] font-medium text-bone">“{n.t}”</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </aside>
  );
}

export function HeroStage() {
  const stage = useRef<HTMLDivElement>(null);
  const tiltRef = useRef<HTMLDivElement>(null);
  const auraRef = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const progress = useRef(0);
  const duration = useRef(0);
  const noteKey = useRef(0);
  const hydrated = useHydrated();
  const [hasVideo, setHasVideo] = useState<boolean | null>(null);
  const [notes, setNotes] = useState<Note[]>([]);
  const [muted, setMuted] = useState(false);
  const [pressed, setPressed] = useState<{ i: number; n: number }>({ i: -1, n: 0 });

  /* ---------- scroll choreography: one scrubbed timeline ---------- */
  useGSAP(
    () => {
      const reduce = prefersReducedMotion();
      const proxy = { p: 0 };
      const heads = gsap.utils.toArray<HTMLElement>("[data-headline]");
      const ticks = gsap.utils.toArray<HTMLElement>("[data-tick]");
      const accent = getComputedStyle(document.documentElement).getPropertyValue("--color-accent").trim() || "#e5484d";

      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: { trigger: stage.current, start: "top top", end: "bottom bottom", scrub: 0.5 },
      });

      tl.to(
        proxy,
        {
          p: 1,
          duration: 1,
          onUpdate: () => {
            progress.current = proxy.p;
            const v = video.current;
            const d = duration.current;
            if (v && d > 0) {
              const t = proxy.p * (d - 0.04);
              if (Math.abs(v.currentTime - t) > 0.001) v.currentTime = t;
            }
          },
        },
        0,
      );

      // Product: tilted and small at first, square-on and larger by the end.
      if (!reduce) {
        tl.fromTo(
          "[data-product]",
          { scale: 0.86, rotationX: 24, rotationZ: -7, yPercent: 6 },
          { scale: 1.02, rotationX: 8, rotationZ: 3, yPercent: 0, duration: 0.5, ease: "power1.inOut" },
          0,
        ).to("[data-product]", { scale: 1.16, rotationX: 0, rotationZ: 0, yPercent: -4, duration: 0.5, ease: "power1.inOut" }, 0.5);
        // Aura drifts through coral, lilac and mint across the three milestones.
        tl.fromTo("[data-aura='coral']", { opacity: 0.7, scale: 1 }, { opacity: 0.22, scale: 1.3, duration: 0.5 }, 0)
          .fromTo("[data-aura='lilac']", { opacity: 0.12 }, { opacity: 0.6, duration: 0.35 }, 0.25)
          .to("[data-aura='lilac']", { opacity: 0.2, duration: 0.3 }, 0.62)
          .fromTo("[data-aura='mint']", { opacity: 0.08 }, { opacity: 0.5, duration: 0.3 }, 0.62);
      }

      tl.to("[data-intro]", { autoAlpha: 0, y: reduce ? 0 : -32, duration: 0.06, ease: "power2.in" }, 0.03);
      tl.fromTo("[data-progress-fill]", { scaleX: 0 }, { scaleX: 1, duration: 1 }, 0);

      heads.forEach((head, i) => {
        const words = head.querySelectorAll("[data-word]");
        const peak = MILESTONES[i];
        const isLast = i === heads.length - 1;
        if (reduce) {
          gsap.set(words, { yPercent: 0, y: 0 });
          tl.fromTo(head, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.05 }, peak - 0.07);
          if (!isLast) tl.to(head, { autoAlpha: 0, duration: 0.05 }, peak + 0.1);
        } else {
          tl.fromTo(words, { yPercent: 110, y: 0 }, { yPercent: 0, y: 0, duration: 0.065, ease: "power4.out", stagger: { amount: 0.025 } }, peak - 0.09);
          tl.fromTo(head, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.01 }, peak - 0.09);
          if (!isLast) {
            tl.to(words, { yPercent: -110, duration: 0.05, ease: "power3.in", stagger: { amount: 0.02 } }, peak + 0.09);
            tl.set(head, { autoAlpha: 0 }, peak + 0.16);
          }
        }
        if (ticks[i]) tl.to(ticks[i], { backgroundColor: accent, borderColor: accent, duration: 0.01 }, peak - 0.02);
      });
    },
    { scope: stage },
  );

  /* ---------- pointer: 3D tilt on the product, aura follows ---------- */
  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      const rx = gsap.quickTo(tiltRef.current, "rotationX", { duration: 0.9, ease: "power3.out" });
      const ry = gsap.quickTo(tiltRef.current, "rotationY", { duration: 0.9, ease: "power3.out" });
      const ax = gsap.quickTo(auraRef.current, "x", { duration: 1.6, ease: "power3.out" });
      const ay = gsap.quickTo(auraRef.current, "y", { duration: 1.6, ease: "power3.out" });
      const onMove = (e: PointerEvent) => {
        if (!finePointer()) return;
        const nx = e.clientX / window.innerWidth - 0.5;
        const ny = e.clientY / window.innerHeight - 0.5;
        ry(nx * 14);
        rx(-ny * 10);
        ax(nx * 80);
        ay(ny * 60);
      };
      window.addEventListener("pointermove", onMove, { passive: true });
      return () => window.removeEventListener("pointermove", onMove);
    },
    { scope: stage },
  );

  /* ---------- a press: chime, cap dip, ripple, aura pulse ---------- */
  useGSAP(
    () => {
      if (pressed.i < 0) return;
      const sel = `[data-hotspot="${pressed.i}"]`;
      gsap.fromTo(`${sel} [data-ripple]`, { scale: 0.6, opacity: 0.9 }, { scale: 2.4, opacity: 0, duration: 0.9, ease: "power2.out" });
      gsap.fromTo(`${sel} [data-dip]`, { opacity: 0.55 }, { opacity: 0, duration: 0.5, ease: "power2.out" });
      gsap.fromTo("[data-aura-pulse]", { opacity: 0.55, scale: 0.8 }, { opacity: 0, scale: 1.5, duration: 1.4, ease: "power2.out" });
    },
    { scope: stage, dependencies: [pressed.n] },
  );

  // Probe once for the optional scrub video; no request is made for it otherwise.
  useEffect(() => {
    let alive = true;
    fetch(VIDEO_SRC, { method: "HEAD" })
      .then((r) => alive && setHasVideo(r.ok && (r.headers.get("content-type") ?? "").startsWith("video")))
      .catch(() => alive && setHasVideo(false));
    return () => {
      alive = false;
    };
  }, []);

  const press = (i: number) => {
    const hs = HOTSPOTS[i];
    const btn = BUTTONS[i];
    if (!muted) playChime(i);
    setPressed((p) => ({ i, n: p.n + 1 }));
    noteKey.current += 1;
    const next: Note = { key: noteKey.current, sticker: hs.sticker, t: btn.t, pin: hs.id };
    setNotes((prev) => [next, ...prev].slice(0, 3));
  };

  const onMeta = () => {
    const v = video.current;
    if (!v) return;
    duration.current = v.duration || 0;
    v.play()
      .then(() => v.pause())
      .catch(() => {});
    v.currentTime = progress.current * Math.max(0, duration.current - 0.04);
  };

  const pressedTint = pressed.i >= 0 ? STICKERS[HOTSPOTS[pressed.i].sticker].tint : "#e5484d";

  return (
    <section ref={stage} aria-label="Introduction" className="relative h-[300vh]">
      <div className="sticky top-0 h-svh w-full overflow-hidden">
        {/* Optional scrubbed video backdrop (public/hero-loop.mp4). */}
        {hydrated && hasVideo && (
          <video
            ref={video}
            src={VIDEO_SRC}
            muted
            playsInline
            preload="auto"
            aria-hidden="true"
            onLoadedMetadata={onMeta}
            onError={() => setHasVideo(false)}
            className="absolute inset-0 h-full w-full object-cover opacity-40"
          />
        )}

        {/* Aura */}
        <div ref={auraRef} aria-hidden="true" className="pointer-events-none absolute inset-0">
          <div data-aura="coral" className="absolute left-[40%] top-[20%] size-[40vw] max-w-[640px] rounded-full bg-accent/30 blur-[140px] max-md:left-[5%] max-md:size-[90vw]" />
          <div data-aura="lilac" className="absolute left-[52%] top-[30%] size-[38vw] max-w-[620px] rounded-full bg-lilac/40 opacity-15 blur-[110px] max-md:left-[20%]" />
          <div data-aura="mint" className="absolute left-[44%] top-[10%] size-[34vw] max-w-[560px] rounded-full bg-mint/35 opacity-10 blur-[110px]" />
          <div
            data-aura-pulse
            className="absolute left-1/2 top-[42%] size-[38vw] max-w-[560px] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-0 blur-[90px] md:left-[54%]"
            style={{ background: pressedTint }}
          />
        </div>

        {/* Product */}
        <div className="absolute inset-x-0 top-[19%] flex justify-center md:top-[12%] md:justify-start md:pl-[30%]" style={{ perspective: 1400 }}>
          {/* Flat 3D contexts (perspective, no preserve-3d) keep hit-testing on the hotspots reliable. */}
          <div data-product className="relative w-[88vw] max-w-[620px] md:w-[42vw]" style={{ perspective: 1100 }}>
            <div ref={tiltRef} className="relative">
              {/* contact shadow */}
              <div aria-hidden="true" className="absolute inset-x-[8%] -bottom-[6%] h-[16%] rounded-[50%] bg-black/80 blur-2xl" />
              <Image
                src={PRODUCT_IMAGE.src}
                alt="The Emora Feelings Board with six sticker buttons"
                width={PRODUCT_IMAGE.width}
                height={PRODUCT_IMAGE.height}
                priority
                sizes="(min-width: 768px) 42vw, 88vw"
                className="relative h-auto w-full select-none drop-shadow-[0_30px_60px_rgba(0,0,0,0.6)]"
                draggable={false}
              />
              {HOTSPOTS.map((h, i) => (
                <button
                  key={h.id}
                  type="button"
                  data-hotspot={i}
                  onClick={() => press(i)}
                  aria-label={`Press button ${h.id}: ${BUTTONS[i].t}`}
                  className="group absolute z-10 -translate-x-1/2 -translate-y-1/2 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-accent"
                  style={{ left: `${h.x * 100}%`, top: `${h.y * 100}%`, width: `${h.rx * 200}%`, height: `${h.ry * 200}%` }}
                >
                  <span data-ripple className="pointer-events-none absolute inset-0 rounded-full border-2 border-accent opacity-0" />
                  <span data-dip className="pointer-events-none absolute inset-0 rounded-full bg-black opacity-0" />
                  <span className="pointer-events-none absolute inset-[-14%] rounded-full border border-white/0 transition-colors duration-300 group-hover:border-white/60" />
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Phone preview (desktop) */}
        <div className="pointer-events-none absolute right-8 top-1/2 hidden -translate-y-1/2 xl:block">
          <PhonePreview notes={notes} />
        </div>
        {/* Latest alert (mobile/tablet) */}
        {notes[0] && (
          <div className="glass-tile absolute left-4 right-16 top-[5.25rem] flex items-center gap-3 rounded-2xl !bg-zinc-950/80 p-3 md:left-10 md:right-auto md:top-28 md:max-w-sm xl:hidden" aria-live="polite">
            <BellRing size={16} className="shrink-0 text-accent" aria-hidden="true" />
            <span className="truncate text-sm">
              <span className="text-ash">
                {APP.device}, Button {notes[0].pin}:
              </span>{" "}
              <span className="font-voice font-medium">“{notes[0].t}”</span>
            </span>
          </div>
        )}

        {/* Copy layer */}
        <div className="pointer-events-none relative mx-auto flex h-full max-w-[1400px] flex-col justify-end px-5 pb-28 md:px-10 md:pb-32">
          <div data-intro className="pointer-events-auto max-w-lg">
            <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1.5 text-sm text-bone/80 backdrop-blur-md">
              <span className="size-1.5 rounded-full bg-accent shadow-[0_0_12px_2px_var(--color-accent)]" />
              {HERO.eyebrow}
            </p>
            <h1 className="mb-4 font-display text-3xl font-semibold leading-[1.02] tracking-[-0.03em] md:text-5xl">{HERO.title}</h1>
            <p className="mb-8 text-base leading-relaxed text-ash md:text-lg">{HERO.intro}</p>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
              <MagneticButton href="/order" size="lg">
                Order Now
              </MagneticButton>
              <TransitionLink
                href="/#buttons"
                className="text-base text-bone/80 underline decoration-white/25 underline-offset-[6px] transition-colors hover:text-bone hover:decoration-accent"
              >
                {HERO.secondaryLink}
              </TransitionLink>
            </div>
          </div>

          <div className="pointer-events-none absolute inset-x-5 bottom-28 md:inset-x-10 md:bottom-32">
            <div className="relative">
              {HERO.headlines.map((h, i) => (
                <KineticHeadline key={h} text={h} index={i} />
              ))}
            </div>
          </div>

          <div className="absolute inset-x-5 bottom-10 flex items-center gap-4 md:inset-x-10" aria-hidden="true">
            <span className="hidden text-sm text-ash sm:inline">{HERO.scrollHint}</span>
            <div className="relative h-px flex-1 bg-white/10">
              <div data-progress-fill className="absolute inset-0 origin-left scale-x-0 bg-accent" />
              {MILESTONES.map((m) => (
                <span
                  key={m}
                  data-tick
                  className="absolute top-1/2 size-2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/30 bg-obsidian"
                  style={{ left: `${m * 100}%` }}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Sound toggle */}
        <button
          type="button"
          onClick={() => setMuted((m) => !m)}
          aria-pressed={muted}
          aria-label={muted ? "Turn button sounds on" : "Mute button sounds"}
          className="glass-tile absolute right-4 top-[5.5rem] z-10 grid size-10 place-items-center rounded-full !bg-zinc-950/60 text-bone/80 hover:text-bone md:right-8 md:top-28"
        >
          {muted ? <VolumeX size={17} /> : <Volume2 size={17} />}
        </button>
      </div>
    </section>
  );
}
