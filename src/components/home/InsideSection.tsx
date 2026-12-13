"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { useRef, useState } from "react";
import { Antenna, BatteryMedium, Cpu, ScanSearch, SquareDot, Volume2 } from "lucide-react";
import { INSIDE } from "@/lib/content";
import { ScrollTrigger, useGSAP } from "@/lib/gsap";
import { Section, Tile } from "@/components/ui/Section";
import type { Preset } from "@/components/three/HardwareExplorer";

const HardwareExplorer = dynamic(() => import("@/components/three/HardwareExplorer"), { ssr: false });

const ICONS = { cpu: Cpu, battery: BatteryMedium, toggle: SquareDot, speaker: Volume2, antenna: Antenna } as const;

function Chip({ on, onClick, children, icon }: { on: boolean; onClick: () => void; children: string; icon?: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={`inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-sm font-medium transition-[background-color,color,box-shadow,border-color] duration-300 active:scale-95 ${
        on ? "bg-accent text-accent-ink shadow-[0_0_28px_-6px_var(--color-accent)]" : "border border-white/15 bg-zinc-950/70 text-bone backdrop-blur-md hover:border-accent/60"
      }`}
    >
      {icon}
      {children}
    </button>
  );
}

export function InsideSection() {
  const stage = useRef<HTMLDivElement>(null);
  const touched = useRef(false);
  const [preset, setPreset] = useState<Preset>("reset");
  const [inspect, setInspect] = useState(false);

  // The first time the stage is in view, open it up once; buttons take over after.
  useGSAP(() => {
    const st = ScrollTrigger.create({
      trigger: stage.current,
      start: "top 55%",
      once: true,
      onEnter: () => {
        if (!touched.current) setPreset("exploded");
      },
    });
    return () => st.kill();
  });

  const choose = (p: Preset) => {
    touched.current = true;
    setPreset(p);
  };

  return (
    <Section id="inside" kicker={INSIDE.kicker} title={INSIDE.title}>
      <div className="grid gap-4 lg:grid-cols-12">
        <Tile size="feature" className="relative h-[460px] md:h-[620px] lg:col-span-8 lg:row-span-2">
          <div ref={stage} className="absolute inset-0">
            <HardwareExplorer preset={preset} inspect={inspect} label="Interactive exploded 3D view of the Emora hardware" />
          </div>
          <div className="absolute inset-x-0 bottom-4 flex flex-wrap justify-center gap-2 px-4">
            <Chip on={preset === "exploded"} onClick={() => choose("exploded")}>
              {INSIDE.presets.exploded}
            </Chip>
            <Chip on={preset === "wiring"} onClick={() => choose("wiring")}>
              {INSIDE.presets.wiring}
            </Chip>
            <Chip on={preset === "reset"} onClick={() => choose("reset")}>
              {INSIDE.presets.reset}
            </Chip>
            <Chip on={inspect} onClick={() => setInspect((v) => !v)} icon={<ScanSearch size={15} aria-hidden="true" />}>
              {INSIDE.inspect}
            </Chip>
          </div>
          <p className="pointer-events-none absolute left-5 top-5 max-w-[22ch] text-sm text-ash">
            {inspect ? "Scroll or pinch to zoom. Drag to orbit." : "Drag to orbit. Turn on Inspect to zoom."}
          </p>
        </Tile>

        <Tile className="flex flex-col justify-between gap-10 p-7 md:p-9 lg:col-span-4">
          <div>
            <h3 data-reveal className="font-display text-2xl font-semibold tracking-tight">
              {INSIDE.dims.title}
            </h3>
            <p className="mt-1 text-ash">{INSIDE.dims.sub}</p>
          </div>
          <div>
            <p className="font-display text-7xl font-bold leading-none tracking-[-0.035em] font-stretch-[90%] text-accent md:text-8xl">{INSIDE.dims.value}</p>
            <p className="mt-2 text-sm text-ash">{INSIDE.dims.label}</p>
          </div>
        </Tile>

        <Tile className="p-7 md:p-9 lg:col-span-4">
          <h3 data-reveal className="mb-5 font-display text-2xl font-semibold tracking-tight">
            {INSIDE.wireTitle}
          </h3>
          <ul className="space-y-3">
            {INSIDE.wires.map((w) => (
              <li key={w.label} className="flex items-center gap-4">
                <span className="h-1 w-8 shrink-0 rounded-full ring-1 ring-white/20" style={{ background: w.swatch }} aria-hidden="true" />
                <span className="text-bone/90">{w.label}</span>
              </li>
            ))}
          </ul>
          <p data-reveal className="mt-6 text-sm leading-relaxed text-ash">
            {INSIDE.wireNote}
          </p>
        </Tile>

        <Tile size="feature" className="relative min-h-[360px] lg:col-span-5">
          <Image
            src="/images/emora-photo-pcb.jpg"
            alt="The Emora PCB inside its printed shell"
            fill
            sizes="(min-width: 1024px) 40vw, 100vw"
            className="object-cover"
          />
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-obsidian via-obsidian/80 to-transparent p-6 pt-20">
            <p className="max-w-md text-sm text-bone/90">{INSIDE.photoCaption}</p>
          </div>
        </Tile>

        <Tile className="p-7 md:p-9 lg:col-span-7">
          <h3 data-reveal className="mb-6 font-display text-2xl font-semibold tracking-tight">
            {INSIDE.componentsTitle}
          </h3>
          <ul className="grid gap-x-6 gap-y-6 sm:grid-cols-2">
            {INSIDE.components.map((c) => {
              const Icon = ICONS[c.icon as keyof typeof ICONS];
              return (
                <li key={c.name} className="flex items-start gap-4">
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-white/10 text-accent">
                    <Icon size={18} strokeWidth={1.75} />
                  </span>
                  <div>
                    <p className="font-medium text-bone">{c.name}</p>
                    <p className="text-sm text-ash">{c.text}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        </Tile>
      </div>
    </Section>
  );
}
