"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { Check } from "lucide-react";
import { APP, stickerSrc } from "@/lib/content";
import { gsap, useGSAP } from "@/lib/gsap";
import { Section, Tile } from "@/components/ui/Section";

type FeedItem = (typeof APP.feed)[number] & { id: number };

const seed: FeedItem[] = APP.feed.slice(0, 3).map((m, i) => ({ ...m, id: -i - 1 }));

/** Phone mockup with the reference's simulated live feed (new alert every 4 s). */
function Phone() {
  const [items, setItems] = useState<FeedItem[]>(seed);
  const list = useRef<HTMLDivElement>(null);
  const nextId = useRef(1);

  useEffect(() => {
    const t = window.setInterval(() => {
      const m = APP.feed[Math.floor(Math.random() * APP.feed.length)];
      const id = nextId.current++;
      setItems((prev) => [{ ...m, id }, ...prev].slice(0, 4));
    }, 4000);
    return () => window.clearInterval(t);
  }, []);

  useGSAP(
    () => {
      if (items[0]?.id > 0) {
        gsap.from("[data-feed]:first-child", { x: 28, opacity: 0, duration: 0.6, ease: "power4.out" });
      }
    },
    { scope: list, dependencies: [items[0]?.id] },
  );

  return (
    <figure className="mx-auto w-full max-w-[340px]">
      <div className="rounded-[2.75rem] border border-white/15 bg-black p-3 shadow-[0_40px_80px_-30px_rgba(0,0,0,0.9)]">
        <div className="relative flex h-[600px] flex-col overflow-hidden rounded-[2.1rem] bg-zinc-950 p-5">
          <div className="mx-auto mb-5 h-6 w-24 rounded-full bg-black" aria-hidden="true" />
          <div className="mb-6 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="grid size-10 place-items-center rounded-2xl bg-bone font-voice text-lg font-semibold text-obsidian">E</div>
              <div>
                <p className="text-sm font-semibold">{APP.phone.home}</p>
                <p className="text-xs text-ash">{APP.phone.online}</p>
              </div>
            </div>
            <span className="relative flex size-2.5" aria-label="Online">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400/60" />
              <span className="relative inline-flex size-2.5 rounded-full bg-emerald-400" />
            </span>
          </div>
          <div className="mb-5 grid grid-cols-2 gap-2">
            {APP.phone.stats.map((s) => (
              <div key={s.label} className="rounded-xl border border-white/10 p-3 text-center">
                <p className="text-[0.7rem] text-ash">{s.label}</p>
                <p className="font-display text-xl font-semibold tabular-nums">{s.value}</p>
              </div>
            ))}
          </div>
          <div ref={list} className="flex-1 space-y-2 overflow-hidden" aria-live="polite">
            {items.map((m) => (
              <div key={m.id} data-feed className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-3">
                <Image src={stickerSrc(m.sticker)} alt="" width={40} height={40} className="size-10 shrink-0" />
                <div className="min-w-0">
                  <p className="truncate font-voice text-sm font-medium">“{m.t}”</p>
                  <p className="text-xs text-ash">
                    {APP.device}, {m.time}
                  </p>
                </div>
              </div>
            ))}
          </div>
          <p className="mt-4 rounded-xl border border-accent/30 bg-accent/[0.06] p-3 text-sm text-bone/90">{APP.phone.note}</p>
        </div>
      </div>
      <figcaption className="mt-4 text-center text-sm text-ash">{APP.phone.caption}</figcaption>
    </figure>
  );
}

export function AppSection() {
  const [acked, setAcked] = useState<Record<number, boolean>>({});

  return (
    <Section id="app" kicker={APP.kicker} title={APP.title}>
      <div className="grid gap-4 lg:grid-cols-12">
        <Tile size="feature" className="p-6 md:p-10 lg:col-span-5">
          <Phone />
        </Tile>

        <Tile size="feature" className="flex flex-col justify-center p-7 md:p-12 lg:col-span-7">
          <h3 data-reveal className="mb-10 max-w-[16ch] font-display text-4xl font-semibold leading-[1] tracking-[-0.035em] font-stretch-[90%] md:text-6xl">
            {APP.listTitle}
          </h3>
          <ul className="space-y-3">
            {APP.list.map((a, i) => (
              <li key={a.t} className="flex flex-wrap items-center gap-4 rounded-2xl border border-white/10 bg-white/[0.02] p-4 sm:flex-nowrap">
                <Image src={stickerSrc(a.sticker)} alt="" width={48} height={48} className="size-12 shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="font-voice text-lg font-medium">“{a.t}”</p>
                  <p className="text-sm text-ash">
                    {APP.device}, Button {a.button}, {a.time}
                  </p>
                </div>
                <button
                  type="button"
                  aria-pressed={!!acked[i]}
                  onClick={() => setAcked((s) => ({ ...s, [i]: !s[i] }))}
                  className={`inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-sm font-medium transition-[background-color,color,border-color] duration-300 active:scale-95 ${
                    acked[i] ? "border border-white/15 text-ash" : "bg-accent text-accent-ink"
                  }`}
                >
                  {acked[i] ? (
                    <>
                      <Check size={15} /> Acknowledged
                    </>
                  ) : (
                    APP.acknowledge
                  )}
                </button>
              </li>
            ))}
          </ul>
        </Tile>
      </div>
    </Section>
  );
}
