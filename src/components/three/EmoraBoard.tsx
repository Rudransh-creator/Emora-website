"use client";

import { ContactShadows, Environment, Lightformer } from "@react-three/drei";
import { Canvas, useFrame } from "@react-three/fiber";
import { useEffect, useRef, useState, type RefObject } from "react";
import * as THREE from "three";
import { DeviceModel, type CapSpec } from "./DeviceModel";

export type { CapSpec } from "./DeviceModel";

export type BoardApi = {
  press: (i: number) => void;
  celebrate: () => void;
};

type Props = {
  buttons?: CapSpec[];
  highlight?: number;
  explode?: number;
  spin?: boolean;
  drag?: boolean;
  tilt?: boolean;
  theta?: number;
  phi?: number;
  distance?: number;
  onPress?: (i: number) => void;
  apiRef?: RefObject<BoardApi | null>;
  className?: string;
  label: string;
};

/** Shared studio lighting: soft key, cool rim, and light cards for reflections. */
export function Studio() {
  return (
    <>
      <hemisphereLight args={["#ffffff", "#2a2430", 1.6]} />
      <directionalLight position={[80, 160, 120]} intensity={2.4} castShadow />
      <directionalLight position={[-140, 60, -120]} intensity={0.9} color="#dcd0f5" />
      <Environment resolution={128}>
        <Lightformer form="rect" intensity={2.2} position={[0, 120, 40]} scale={[160, 60, 1]} />
        <Lightformer form="rect" intensity={1.2} color="#f7c9c9" position={[-160, 40, 0]} rotation-y={Math.PI / 2} scale={[100, 40, 1]} />
        <Lightformer form="rect" intensity={0.8} color="#cbddf7" position={[160, 30, -40]} rotation-y={-Math.PI / 2} scale={[100, 40, 1]} />
      </Environment>
      <ContactShadows position={[0, -0.05, 0]} opacity={0.55} scale={220} blur={2.6} far={60} resolution={256} color="#000000" />
    </>
  );
}

type Orbit = { th: number; ph: number; down: boolean; mx: number };

function Rig({ orbitRef, spin, tilt, distance, explodeRef }: { orbitRef: RefObject<Orbit>; spin?: boolean; tilt?: boolean; distance: number; explodeRef: RefObject<number> }) {
  useFrame(({ camera, size }, delta) => {
    const o = orbitRef.current;
    const k = Math.min(delta * 60, 3);
    if (spin && !o.down) o.th += 0.005 * k;
    const e = explodeRef.current ?? 0;
    const asp = size.width / Math.max(size.height, 1);
    const d = distance * (1 + e * 0.45) * Math.max(1, 0.95 / asp);
    const y = 12 + e * 32;
    const t = o.th + (tilt ? o.mx * 0.5 : 0);
    camera.position.set(d * Math.sin(o.ph) * Math.sin(t), y + d * Math.cos(o.ph), d * Math.sin(o.ph) * Math.cos(t));
    camera.lookAt(0, y, 0);
  });
  return null;
}

/** Drop-in canvas: pauses rendering while off-screen; drag to orbit; tap a cap. */
export default function EmoraBoard({ className = "", label, drag = true, buttons, highlight, explode = 0, spin, tilt, theta, phi, distance = 190, onPress, apiRef }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const orbit = useRef<Orbit>({ th: theta ?? 0.6, ph: phi ?? 0.95, down: false, mx: 0 });
  const explodeRef = useRef(explode);
  const press = useRef<number[]>([0, 0, 0, 0, 0, 0]);

  useEffect(() => {
    explodeRef.current = explode;
  }, [explode]);

  useEffect(() => {
    if (!apiRef) return;
    apiRef.current = {
      press: (i) => {
        if (i >= 0 && i < 6) press.current[i] = 1;
      },
      celebrate: () => {
        for (let i = 0; i < 6; i++) setTimeout(() => (press.current[i] = 1), i * 130);
      },
    };
    return () => {
      apiRef.current = null;
    };
  }, [apiRef]);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { rootMargin: "120px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!tilt) return;
    const onMove = (e: PointerEvent) => (orbit.current.mx = e.clientX / window.innerWidth - 0.5);
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [tilt]);

  useEffect(() => {
    const el = host.current;
    if (!el || !drag) return;
    let last: { x: number; y: number } | null = null;
    const down = (e: PointerEvent) => {
      last = { x: e.clientX, y: e.clientY };
      orbit.current.down = true;
    };
    const move = (e: PointerEvent) => {
      if (!last) return;
      const o = orbit.current;
      o.th -= (e.clientX - last.x) * 0.008;
      o.ph = Math.max(0.3, Math.min(1.45, o.ph - (e.clientY - last.y) * 0.005));
      last = { x: e.clientX, y: e.clientY };
    };
    const up = () => {
      last = null;
      orbit.current.down = false;
    };
    el.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      el.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }, [drag]);

  return (
    <div
      ref={host}
      role="img"
      aria-label={label}
      className={`relative h-full w-full ${drag ? "cursor-grab active:cursor-grabbing" : ""} ${className}`}
      style={{ touchAction: drag ? "pan-y" : "auto" }}
    >
      <Canvas
        frameloop={visible ? "always" : "never"}
        dpr={[1, 2]}
        shadows
        camera={{ fov: 30, near: 1, far: 2000, position: [0, 120, 180] }}
        gl={{ antialias: true, alpha: true, toneMapping: THREE.ACESFilmicToneMapping }}
      >
        <Studio />
        <DeviceModel caps={buttons} highlight={highlight} onPress={onPress} pressRef={press} explodeRef={explodeRef} />
        <Rig orbitRef={orbit} spin={spin} tilt={tilt} distance={distance} explodeRef={explodeRef} />
      </Canvas>
    </div>
  );
}
