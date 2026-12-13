"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { useRef, useState } from "react";
import { BUTTONS, BUTTONS_SECTION, STICKERS, stickerSrc } from "@/lib/content";
import { gsap, useGSAP } from "@/lib/gsap";
import { Section, Tile } from "@/components/ui/Section";
import type { BoardApi } from "@/components/three/EmoraBoard";

const EmoraBoard = dynamic(() => import("@/components/three/EmoraBoard"), { ssr: false });

export function ButtonsSection() {
  const [selected, setSelected] = useState(-1);
  const [pulse, setPulse] = useState(0);
  const board = useRef<BoardApi | null>(null);
  const scope = useRef<HTMLDivElement>(null);

  const select = (i: number, fromBoard = false) => {
    setSelected(i);
    setPulse((p) => p + 1);
    if (!fromBoard) board.current?.press(i);
  };

  // Tactile feedback: the speech bubble pops, the chosen emoji bounces.
  useGSAP(
    () => {
      if (pulse === 0) return;
      gsap.fromTo("[data-bubble]", { scale: 0.82, opacity: 0.4 }, { scale: 1, opacity: 1, duration: 0.5, ease: "back.out(2)" });
      gsap.fromTo(
        `[data-cap="${selected}"] [data-emoji]`,
        { scale: 0.8 },
        { scale: 1.18, duration: 0.18, ease: "back.out(1.7)", yoyo: true, repeat: 1 },
      );
    },
    { scope, dependencies: [pulse] },
  );

  const current = selected >= 0 ? BUTTONS[selected] : null;

  return (
    <Section id="buttons" kicker={BUTTONS_SECTION.kicker} title={BUTTONS_SECTION.title} lead={BUTTONS_SECTION.lead}>
      <div ref={scope} className="grid gap-4 lg:grid-cols-12">
        {/* 3D board: tap a cap, or tap a tile; both stay in sync. */}
        <Tile size="feature" className="relative h-[400px] md:h-[540px] lg:col-span-7 lg:h-auto lg:min-h-[600px]">
          <div className="pointer-events-none absolute inset-x-0 top-5 z-10 flex justify-center px-4">
            <div
              data-bubble
              aria-live="polite"
              className="inline-flex items-center gap-3 rounded-full border-2 bg-obsidian/80 px-6 py-3 font-voice text-lg font-medium backdrop-blur-xl md:text-xl"
              style={{ borderColor: current ? STICKERS[current.sticker].tint : "rgb(255 255 255 / 0.15)" }}
            >
              {current ? (
                <>
                  <Image src={stickerSrc(current.sticker)} alt="" width={36} height={36} className="size-9" />
                  {current.t}
                </>
              ) : (
                <span className="text-ash">{BUTTONS_SECTION.hint}</span>
              )}
            </div>
          </div>
          <div className="absolute inset-0">
          <EmoraBoard
            label="3D Emora board: tap a button cap"
            highlight={selected}
            theta={0.35}
            phi={0.85}
            distance={235}
            apiRef={board}
            onPress={(i) => select(i, true)}
          />
          </div>
          <p className="pointer-events-none absolute inset-x-0 bottom-4 text-center text-sm text-ash">
            Drag to spin. Tap a cap to press it.
          </p>
        </Tile>

        <div className="grid grid-cols-2 gap-4 lg:col-span-5">
          {BUTTONS.map((b, i) => (
            <button
              key={b.id}
              type="button"
              data-cap={i}
              data-active={selected === i}
              aria-pressed={selected === i}
              onClick={() => select(i)}
              className="glass-tile glow-ring group flex flex-col justify-between gap-6 rounded-2xl p-5 text-left transition-transform duration-200 active:scale-[0.97] md:p-6"
            >
              <span className="flex w-full items-start justify-between">
                <Image data-emoji src={stickerSrc(b.sticker)} alt="" width={64} height={64} className="size-16 drop-shadow-[0_6px_16px_rgba(0,0,0,0.45)]" />
                <span className="text-sm text-ash">Button {b.id}</span>
              </span>
              <span>
                <span className="block font-voice text-xl font-medium leading-tight text-bone">{b.t}</span>
                <span className="mt-2 block text-sm text-ash">{STICKERS[b.sticker].face} sticker</span>
              </span>
            </button>
          ))}
        </div>

        <Tile className="grid gap-6 p-7 md:p-10 lg:col-span-12 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-7">
            <h3 data-reveal className="mb-3 font-display text-2xl font-semibold tracking-tight md:text-3xl">
              {BUTTONS_SECTION.customTitle}
            </h3>
            <p data-reveal data-reveal-delay="0.1" className="max-w-2xl text-ash">
              {BUTTONS_SECTION.customBody}
            </p>
          </div>
          <ul className="flex flex-wrap gap-2 lg:col-span-5 lg:justify-end">
            {BUTTONS_SECTION.chips.map((c) => (
              <li key={c} className="rounded-full border border-white/10 px-4 py-2 text-sm text-bone/85">
                {c}
              </li>
            ))}
          </ul>
        </Tile>
      </div>
    </Section>
  );
}
