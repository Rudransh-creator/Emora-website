"use client";

import { OrbitControls } from "@react-three/drei";
import { Canvas, useThree } from "@react-three/fiber";
import { useEffect, useRef, useState, type RefObject } from "react";
import * as THREE from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { gsap } from "@/lib/gsap";
import { DeviceModel, type DeviceMode } from "./DeviceModel";
import { Studio } from "./EmoraBoard";

export type Preset = "reset" | "exploded" | "wiring";

const PRESETS: Record<Preset, { pos: [number, number, number]; target: [number, number, number]; mode: DeviceMode }> = {
  reset: { pos: [118, 96, 150], target: [0, 12, 0], mode: "assembled" },
  exploded: { pos: [150, 128, 178], target: [0, 38, 0], mode: "exploded" },
  wiring: { pos: [18, 150, 82], target: [0, 10, -4], mode: "wiring" },
};

/** Glides the camera and orbit target to a preset without fighting damping. */
function CameraRig({ preset, controls }: { preset: Preset; controls: RefObject<OrbitControlsImpl | null> }) {
  const { camera } = useThree();
  useEffect(() => {
    const c = controls.current;
    if (!c) return;
    const p = PRESETS[preset];
    const tl = gsap.timeline({ defaults: { duration: 1.4, ease: "power3.inOut" }, onUpdate: () => c.update() });
    tl.to(camera.position, { x: p.pos[0], y: p.pos[1], z: p.pos[2] }, 0);
    tl.to(c.target, { x: p.target[0], y: p.target[1], z: p.target[2] }, 0);
    return () => {
      tl.kill();
    };
  }, [preset, camera, controls]);
  return null;
}

type Props = { preset: Preset; inspect: boolean; label: string };

export default function HardwareExplorer({ preset, inspect, label }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const controls = useRef<OrbitControlsImpl | null>(null);
  const [visible, setVisible] = useState(false);
  const [coarse] = useState(() => typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches);
  // On touch screens, one-finger drags scroll the page unless Inspect is on.
  const canRotate = !coarse || inspect;

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { rootMargin: "120px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div
      ref={host}
      role="img"
      aria-label={label}
      // While zoom is on, keep Lenis from also scrolling the page on wheel.
      {...(inspect ? { "data-lenis-prevent": "" } : {})}
      className={`relative h-full w-full ${canRotate ? "cursor-grab active:cursor-grabbing" : ""}`}
      style={{ touchAction: canRotate ? "none" : "pan-y" }}
    >
      <Canvas
        frameloop={visible ? "always" : "never"}
        dpr={[1, 2]}
        shadows
        camera={{ fov: 30, near: 1, far: 3000, position: PRESETS.reset.pos }}
        gl={{ antialias: true, alpha: true, toneMapping: THREE.ACESFilmicToneMapping }}
      >
        <Studio />
        <DeviceModel mode={PRESETS[preset].mode} labels />
        <OrbitControls
          ref={controls}
          makeDefault
          target={PRESETS.reset.target}
          enableDamping
          dampingFactor={0.06}
          enableZoom={inspect}
          zoomSpeed={0.6}
          enablePan={false}
          enableRotate={canRotate}
          rotateSpeed={0.7}
          minPolarAngle={0.12}
          maxPolarAngle={Math.PI / 2 - 0.08}
          minDistance={80}
          maxDistance={340}
        />
        <CameraRig preset={preset} controls={controls} />
      </Canvas>
    </div>
  );
}
