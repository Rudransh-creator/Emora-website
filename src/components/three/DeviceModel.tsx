"use client";

import { Html } from "@react-three/drei";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type RefObject } from "react";
import * as THREE from "three";
import { BUTTONS, type StickerKey } from "@/lib/content";

/*
 * Emora Feelings Board, modelled in millimetres from the real build photos:
 * a printed cream shell (84 × 63 mm), the 76 × 43 mm PCB carrying a Seeed
 * XIAO ESP32-S3, six 6 × 6 mm tactile switches (SW1–SW6), a KLJ-1230 piezo
 * buzzer, a JST (CN1) battery connector, a 2.4 GHz FPC antenna on a u.FL
 * lead, and a 500 mAh Li-Po pouch cell below. Caps carry the sticker art.
 */

export type CapSpec = { t: string; sticker?: StickerKey; c?: string };
export type DeviceMode = "assembled" | "exploded" | "wiring";

export const CASE = { w: 84, d: 63, h: 20, wall: 2.4, r: 6 };
export const PCB = { w: 76, d: 43, t: 1.6, y: 8, z: -7 };
const PCB_TOP = PCB.y + PCB.t / 2;
const LID_Y = CASE.h;
const CAP_Y = LID_Y + 5;

// Switch / cap positions (x, z) on the PCB: three columns, two rows.
export const CAP_POS: [number, number][] = [
  [3, -21], [17, -21], [31, -21],
  [3, -8], [17, -8], [31, -8],
];

// XIAO pin rows (castellated edge pads), 2.54 mm pitch.
const XIAO = { x: -26, z: -17, w: 21, d: 17.5 };
const pinX = (k: number) => XIAO.x - XIAO.w / 2 + 2.2 + k * 2.54;
const PIN_Z_SIGNAL = XIAO.z + XIAO.d / 2 - 0.6; // D0–D6 side
const PIN_Z_POWER = XIAO.z - XIAO.d / 2 + 0.6; // 5V, GND, 3V3, D10–D7 side

export const WIRE_COLORS = { signal: "#e5484d", gnd: "#111111", bat: "#dd2222", buzzer: "#f97316" };

/* ---------------- textures ---------------- */
const texCache = new Map<string, THREE.Texture>();

function stickerTexture(spec: CapSpec): THREE.Texture {
  const key = spec.sticker ? `s:${spec.sticker}` : `t:${spec.t}:${spec.c}`;
  const hit = texCache.get(key);
  if (hit) return hit;
  let tex: THREE.Texture;
  if (spec.sticker) {
    tex = new THREE.TextureLoader().load(`/stickers/${spec.sticker}.png`);
  } else {
    // Plain-text button: a blank pastel sticker with a speech mark.
    const c = document.createElement("canvas");
    c.width = c.height = 256;
    const x = c.getContext("2d")!;
    x.fillStyle = "#fff";
    x.beginPath();
    x.arc(128, 128, 125, 0, Math.PI * 2);
    x.fill();
    x.fillStyle = "#e8e0f5";
    x.beginPath();
    x.arc(128, 128, 112, 0, Math.PI * 2);
    x.fill();
    x.fillStyle = "#231c2b";
    x.font = "600 96px sans-serif";
    x.textAlign = "center";
    x.textBaseline = "middle";
    x.fillText((spec.t.trim()[0] ?? "?").toUpperCase(), 128, 136);
    tex = new THREE.CanvasTexture(c);
  }
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.center.set(0.5, 0.5);
  tex.rotation = Math.PI / 2;
  texCache.set(key, tex);
  return tex;
}

function canvasTex(w: number, h: number, draw: (x: CanvasRenderingContext2D) => void) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** PCB top: solder mask, copper traces, silkscreen labels (SW1–SW6, CN1, BUZZER). */
function pcbTexture() {
  const S = 14; // px per mm
  return canvasTex(PCB.w * S, PCB.d * S, (x) => {
    const toPx = (mx: number, mz: number): [number, number] => [(mx + PCB.w / 2) * S, (mz - PCB.z + PCB.d / 2) * S];
    x.fillStyle = "#0c6a35";
    x.fillRect(0, 0, PCB.w * S, PCB.d * S);
    // copper traces under the mask
    x.strokeStyle = "#1f8a4c";
    x.lineWidth = 0.55 * S;
    x.lineCap = "round";
    CAP_POS.forEach(([sx, sz], i) => {
      const [ax, ay] = toPx(pinX(i + 1), PIN_Z_SIGNAL);
      const [bx, by] = toPx(sx - 3, sz + 2);
      x.beginPath();
      x.moveTo(ax, ay);
      x.lineTo(ax, ay + (0.6 + i * 0.35) * S);
      x.lineTo(bx - 1.5 * S, ay + (0.6 + i * 0.35) * S);
      x.lineTo(bx, by);
      x.stroke();
    });
    // silkscreen
    x.strokeStyle = "rgba(255,255,255,.85)";
    x.fillStyle = "rgba(255,255,255,.9)";
    x.lineWidth = 0.18 * S;
    x.font = `${1.5 * S}px sans-serif`;
    CAP_POS.forEach(([sx, sz], i) => {
      const [cx, cy] = toPx(sx, sz);
      x.strokeRect(cx - 3.6 * S, cy - 3.6 * S, 7.2 * S, 7.2 * S);
      x.fillText(`SW${i + 1}`, cx - 3.6 * S, cy + 5.6 * S);
    });
    const [jx, jy] = toPx(-31, 9);
    x.fillText("CN1", jx - 4 * S, jy + 5 * S);
    const [bzx, bzy] = toPx(-6, 5);
    x.fillText("BUZZER", bzx - 4 * S, bzy + 8.2 * S);
    const [ex, ey] = toPx(-36, 13.6);
    x.font = `600 ${1.8 * S}px sans-serif`;
    x.fillText("emora v1", ex, ey);
    // mounting holes
    x.fillStyle = "#c9a227";
    for (const [hx, hz] of [[-35, -25.5], [35, -25.5], [-35, 11.5], [35, 11.5]] as const) {
      const [cx, cy] = toPx(hx, hz);
      x.beginPath();
      x.arc(cx, cy, 1.2 * S, 0, 7);
      x.fill();
    }
  });
}

function labelTexture(text: string, sub: string, w: number, h: number, bg: string, fg = "#fff") {
  const S = 20;
  return canvasTex(w * S, h * S, (x) => {
    x.fillStyle = bg;
    x.fillRect(0, 0, w * S, h * S);
    x.fillStyle = fg;
    x.textBaseline = "middle";
    x.font = `600 ${Math.min(h * 0.32, 3.2) * S}px sans-serif`;
    x.fillText(text, 0.08 * w * S, h * 0.38 * S);
    x.globalAlpha = 0.75;
    x.font = `${Math.min(h * 0.2, 2) * S}px sans-serif`;
    x.fillText(sub, 0.08 * w * S, h * 0.72 * S);
  });
}

/* ---------------- geometry helpers ---------------- */
function roundedRect(w: number, h: number, r: number) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2 + r, -h / 2);
  s.lineTo(w / 2 - r, -h / 2);
  s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
  s.lineTo(w / 2, h / 2 - r);
  s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2);
  s.lineTo(-w / 2 + r, h / 2);
  s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r);
  s.lineTo(-w / 2, -h / 2 + r);
  s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
  return s;
}

function slab(w: number, d: number, r: number, depth: number, opts: { tray?: number; holes?: [number, number, number][] } = {}) {
  const s = roundedRect(w, d, r);
  if (opts.tray) s.holes.push(new THREE.Path(roundedRect(w - opts.tray * 2, d - opts.tray * 2, Math.max(1, r - opts.tray)).getPoints(16)));
  (opts.holes ?? []).forEach(([x, z, rad]) => {
    const p = new THREE.Path();
    p.absarc(x, -z, rad, 0, Math.PI * 2, true);
    s.holes.push(p);
  });
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: 0.6, bevelThickness: 0.6, bevelSegments: 3, curveSegments: 20 });
  g.rotateX(-Math.PI / 2);
  return g;
}

function wire(points: [number, number, number][], radius = 0.38) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), false, "catmullrom", 0.35);
  return new THREE.TubeGeometry(curve, 64, radius, 8, false);
}

/** Jumper-style lead that arcs up off the board between two pads. */
function arc(a: [number, number], b: [number, number], y: number, lift: number, bend = 0): [number, number, number][] {
  const [ax, az] = a;
  const [bx, bz] = b;
  return [
    [ax, y, az],
    [ax + (bx - ax) * 0.2, y + lift * 0.7, az + (bz - az) * 0.2 + bend],
    [(ax + bx) / 2, y + lift, (az + bz) / 2 + bend],
    [ax + (bx - ax) * 0.8, y + lift * 0.7, az + (bz - az) * 0.8 + bend],
    [bx, y, bz],
  ];
}

/* ---------------- model ---------------- */
type Props = {
  caps?: CapSpec[];
  mode?: DeviceMode;
  /** 0 = assembled, 1 = fully exploded; overrides `mode` when given. */
  explodeRef?: RefObject<number>;
  highlight?: number;
  onPress?: (i: number) => void;
  pressRef?: RefObject<number[]>;
  labels?: boolean;
};

const TARGETS: Record<DeviceMode, { pcb: number; lid: number; caps: number; lidOpacity: number; wireGlow: number }> = {
  assembled: { pcb: 0, lid: 0, caps: 0, lidOpacity: 1, wireGlow: 0 },
  exploded: { pcb: 20, lid: 46, caps: 64, lidOpacity: 1, wireGlow: 0.15 },
  wiring: { pcb: 6, lid: 92, caps: 108, lidOpacity: 0.12, wireGlow: 0.9 },
};

function Label({ position, children, visible }: { position: [number, number, number]; children: string; visible: boolean }) {
  return (
    <Html position={position} center zIndexRange={[10, 0]} style={{ pointerEvents: "none" }}>
      <span
        className="whitespace-nowrap rounded-full border border-white/15 bg-zinc-950/85 px-2.5 py-1 text-[11px] font-medium text-bone shadow-lg backdrop-blur-md transition-opacity duration-500"
        style={{ opacity: visible ? 1 : 0 }}
      >
        {children}
      </span>
    </Html>
  );
}

export function DeviceModel({ caps, mode = "assembled", explodeRef, highlight = -1, onPress, pressRef, labels = false }: Props) {
  const specs = useMemo<CapSpec[]>(() => (caps ?? BUTTONS).map((b) => ({ t: b.t, sticker: b.sticker, c: b.c })), [caps]);

  const pcbGroup = useRef<THREE.Group>(null);
  const lidGroup = useRef<THREE.Group>(null);
  const capGroup = useRef<THREE.Group>(null);
  const capRefs = useRef<(THREE.Mesh | null)[]>([]);
  const lidMat = useRef<THREE.MeshPhysicalMaterial>(null);
  const wireMats = useRef<THREE.MeshStandardMaterial[]>([]);
  const state = useRef({ pcb: 0, lid: 0, caps: 0, op: 1, glow: 0 });
  const localPress = useRef<number[]>([0, 0, 0, 0, 0, 0]);

  const tex = useMemo(
    () => ({
      pcb: pcbTexture(),
      xiao: labelTexture("seeed studio", "XIAO ESP32-S3", 12, 12, "#d7dbe0", "#1a1d22"),
      buzzer: labelTexture("KLJ-1230", "", 12, 12, "#16171a"),
      antenna: labelTexture("seeed studio", "2.4G  A-02", 36, 11, "#0d0d0f"),
      battery: labelTexture("Li-Po 3.7 V", "500 mAh", 34, 24, "#a9b6c6", "#1a2230"),
    }),
    [],
  );

  const geo = useMemo(() => {
    const holes = CAP_POS.map(([x, z]) => [x, z, 6.0] as [number, number, number]);
    const signalWires = CAP_POS.map(([sx, sz], i) => wire(arc([pinX(i + 1), PIN_Z_SIGNAL], [sx - 2.6, sz + 2.6], PCB_TOP + 0.4, 3 + i * 0.6, 1.5 + i * 0.4)));
    const gndPath: [number, number, number][] = [
      [pinX(1), PCB_TOP + 0.4, PIN_Z_POWER],
      [pinX(1) - 2, PCB_TOP + 4, PIN_Z_POWER - 4],
      [-14, PCB_TOP + 3, -26.5],
      ...CAP_POS.slice(0, 3).map(([sx, sz]) => [sx + 2.6, PCB_TOP + 0.6, sz - 2.6] as [number, number, number]),
      [36, PCB_TOP + 3, -14.5],
      ...CAP_POS.slice(3).reverse().map(([sx, sz]) => [sx + 2.6, PCB_TOP + 0.6, sz - 2.6] as [number, number, number]),
      [-6, PCB_TOP + 3, 0],
      [-1.5, PCB_TOP + 0.6, 1.5],
    ];
    return {
      shell: slab(CASE.w, CASE.d, CASE.r, CASE.h - 1.2, { tray: CASE.wall }),
      floor: new THREE.BoxGeometry(CASE.w - 1.5, 1.6, CASE.d - 1.5),
      lid: slab(CASE.w, CASE.d, CASE.r, 2.4, { holes }),
      cap: new THREE.CylinderGeometry(5.8, 5.8, 3.6, 48),
      stem: new THREE.CylinderGeometry(1.9, 1.9, 9, 16),
      switchBody: new THREE.BoxGeometry(6, 3.2, 6),
      switchPlate: new THREE.BoxGeometry(5.6, 0.35, 5.6),
      actuator: new THREE.CylinderGeometry(1.75, 1.75, 1.2, 24),
      pin: new THREE.BoxGeometry(1.4, 0.25, 1.6),
      ear: new THREE.TorusGeometry(3.4, 1.4, 12, 32),
      signal: signalWires,
      gnd: wire(gndPath, 0.36),
      d7: wire(arc([pinX(6), PIN_Z_POWER], [-6, -1], PCB_TOP + 0.4, 9, -2), 0.38),
      bat: wire([[-31, PCB_TOP + 3, 9], [-31, PCB_TOP + 7, 2], [-29, PCB_TOP + 6, -8], [-26, PCB_TOP + 1.2, -14]], 0.42),
      batLeadR: wire([[-6, 6.2, 6], [-14, 7.5, 10], [-27, PCB_TOP + 2, 10.5], [-30.5, PCB_TOP + 2.2, 9.2]], 0.45),
      batLeadB: wire([[-6, 6.2, 4], [-14, 7, 8], [-27, PCB_TOP + 1.6, 8.5], [-31.5, PCB_TOP + 2, 8.8]], 0.45),
      ufl: wire([[-17.4, PCB_TOP + 1.4, -11], [-12, PCB_TOP + 6, -4], [-4, PCB_TOP + 5, 6], [2, PCB_TOP + 1, 8.5]], 0.5),
    };
  }, []);

  const mats = useMemo(() => {
    const m = (c: THREE.ColorRepresentation, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) =>
      new THREE.MeshStandardMaterial({ color: c, roughness: 0.55, metalness: 0.05, ...extra });
    return {
      shell: new THREE.MeshPhysicalMaterial({ color: "#f2e6dc", roughness: 0.78, sheen: 0.4, sheenColor: new THREE.Color("#fff3ea") }),
      pcbSide: m("#0a5a2d", { roughness: 0.6 }),
      pcbTop: new THREE.MeshStandardMaterial({ map: tex.pcb, roughness: 0.42, metalness: 0.08 }),
      xiaoBoard: m("#15171c", { roughness: 0.5 }),
      shield: new THREE.MeshStandardMaterial({ map: tex.xiao, roughness: 0.32, metalness: 0.75 }),
      steel: m("#c7ccd3", { metalness: 0.9, roughness: 0.28 }),
      gold: m("#d4a72c", { metalness: 0.9, roughness: 0.3 }),
      black: m("#16171a", { roughness: 0.6 }),
      buzzerTop: new THREE.MeshStandardMaterial({ map: tex.buzzer, roughness: 0.6 }),
      jst: m("#f3f1ea", { roughness: 0.5 }),
      antenna: new THREE.MeshStandardMaterial({ map: tex.antenna, roughness: 0.35 }),
      battery: new THREE.MeshStandardMaterial({ map: tex.battery, roughness: 0.32, metalness: 0.55 }),
      batSide: m("#9aa7b8", { metalness: 0.6, roughness: 0.3 }),
      stem: m("#efe6dc"),
      dark: m("#0b0b0d", { roughness: 0.9 }),
    };
  }, [tex]);

  const capTops = useMemo(() => specs.map((s) => new THREE.MeshStandardMaterial({ map: stickerTexture(s), roughness: 0.35 })), [specs]);
  const capBodies = useMemo(
    () => CAP_POS.map(() => new THREE.MeshPhysicalMaterial({ color: "#f2e6dc", roughness: 0.7, sheen: 0.4, sheenColor: new THREE.Color("#fff3ea") })),
    [],
  );

  useEffect(
    () => () => {
      Object.values(geo).forEach((g) => (Array.isArray(g) ? g.forEach((x) => x.dispose()) : g.dispose()));
      Object.values(mats).forEach((x) => x.dispose());
      Object.values(tex).forEach((t) => t.dispose());
    },
    [geo, mats, tex],
  );
  useEffect(() => () => capTops.forEach((m) => m.dispose()), [capTops]);
  useEffect(() => () => capBodies.forEach((m) => m.dispose()), [capBodies]);

  useFrame((_, delta) => {
    const k = Math.min(delta * 60, 3);
    const s = state.current;
    let t = TARGETS[mode];
    if (explodeRef) {
      const e = explodeRef.current ?? 0;
      const a = TARGETS.assembled;
      const b = TARGETS.exploded;
      t = { pcb: a.pcb + (b.pcb - a.pcb) * e, lid: a.lid + (b.lid - a.lid) * e, caps: a.caps + (b.caps - a.caps) * e, lidOpacity: 1, wireGlow: b.wireGlow * e };
    }
    const f = Math.min(0.085 * k, 1);
    s.pcb += (t.pcb - s.pcb) * f;
    s.lid += (t.lid - s.lid) * f;
    s.caps += (t.caps - s.caps) * f;
    s.op += (t.lidOpacity - s.op) * f;
    s.glow += (t.wireGlow - s.glow) * f;

    if (pcbGroup.current) pcbGroup.current.position.y = s.pcb;
    if (lidGroup.current) lidGroup.current.position.y = s.lid;
    if (capGroup.current) capGroup.current.position.y = s.caps;
    if (lidMat.current) {
      lidMat.current.opacity = s.op;
      lidMat.current.transparent = s.op < 0.999;
      lidMat.current.depthWrite = s.op > 0.5;
    }
    wireMats.current.forEach((wm) => {
      if (wm) wm.emissiveIntensity = s.glow;
    });

    const press = pressRef?.current ?? localPress.current;
    capRefs.current.forEach((cap, i) => {
      if (!cap) return;
      press[i] = (press[i] ?? 0) * Math.pow(0.86, k);
      cap.position.y = CAP_Y - press[i] * 1.6;
      const body = (cap.material as THREE.Material[])[0] as THREE.MeshPhysicalMaterial;
      const top = (cap.material as THREE.Material[])[1] as THREE.MeshStandardMaterial;
      const on = i === highlight ? 0.35 : 0;
      top.emissive.set("#ffffff").multiplyScalar(on * 0.35);
      body.emissive.set("#e5484d").multiplyScalar(on);
    });
  });

  const onCap = (i: number) => (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (e.delta > 6) return;
    (pressRef?.current ?? localPress.current)[i] = 1;
    onPress?.(i);
  };

  const wireMat = (color: string, i: number) => (
    <meshStandardMaterial
      ref={(el) => {
        if (el) wireMats.current[i] = el;
      }}
      color={color}
      emissive={color}
      emissiveIntensity={0}
      roughness={0.45}
    />
  );

  const showLabels = labels && mode !== "assembled";

  return (
    <group>
      {/* Shell (tray) */}
      <mesh geometry={geo.shell} material={mats.shell} position={[0, 0.6, 0]} castShadow receiveShadow />
      <mesh geometry={geo.floor} material={mats.shell} position={[0, 0.8, 0]} receiveShadow />
      {/* USB-C window on the end wall, and the lanyard ear */}
      <mesh material={mats.dark} position={[-CASE.w / 2 - 0.05, PCB_TOP + 1.6, XIAO.z]}>
        <boxGeometry args={[0.4, 4.6, 10.5]} />
      </mesh>
      <mesh geometry={geo.ear} material={mats.shell} position={[24, 10, CASE.d / 2 + 3]} />

      {/* Battery (Li-Po pouch) on the floor, with its JST leads */}
      <group>
        <mesh material={[mats.batSide, mats.batSide, mats.battery, mats.batSide, mats.batSide, mats.batSide]} position={[-6, 4.3, 5]}>
          <boxGeometry args={[34, 5, 24]} />
        </mesh>
      </group>

      {/* PCB assembly */}
      <group ref={pcbGroup}>
        <mesh material={[mats.pcbSide, mats.pcbSide, mats.pcbTop, mats.pcbSide, mats.pcbSide, mats.pcbSide]} position={[0, PCB.y, PCB.z]} castShadow receiveShadow>
          <boxGeometry args={[PCB.w, PCB.t, PCB.d]} />
        </mesh>

        {/* Seeed XIAO ESP32-S3 */}
        <mesh material={mats.xiaoBoard} position={[XIAO.x, PCB_TOP + 0.5, XIAO.z]} castShadow>
          <boxGeometry args={[XIAO.w, 1, XIAO.d]} />
        </mesh>
        <mesh material={[mats.steel, mats.steel, mats.shield, mats.steel, mats.steel, mats.steel]} position={[XIAO.x + 2.5, PCB_TOP + 1.85, XIAO.z]} castShadow>
          <boxGeometry args={[12, 1.7, 12.5]} />
        </mesh>
        <mesh material={mats.steel} position={[XIAO.x - XIAO.w / 2 - 0.8, PCB_TOP + 2.1, XIAO.z]} castShadow>
          <boxGeometry args={[7.6, 3.2, 8.9]} />
        </mesh>
        {Array.from({ length: 7 }, (_, k) => (
          <group key={k}>
            <mesh geometry={geo.pin} material={mats.gold} position={[pinX(k), PCB_TOP + 1.05, PIN_Z_SIGNAL]} />
            <mesh geometry={geo.pin} material={mats.gold} position={[pinX(k), PCB_TOP + 1.05, PIN_Z_POWER]} />
          </group>
        ))}
        <mesh material={mats.gold} position={[XIAO.x + 8, PCB_TOP + 1.3, XIAO.z + 6]}>
          <cylinderGeometry args={[1, 1, 0.8, 16]} />
        </mesh>

        {/* Tactile switches SW1–SW6 */}
        {CAP_POS.map(([x, z], i) => (
          <group key={i} position={[x, PCB_TOP, z]}>
            <mesh geometry={geo.switchBody} material={mats.black} position={[0, 1.6, 0]} castShadow />
            <mesh geometry={geo.switchPlate} material={mats.steel} position={[0, 3.3, 0]} />
            <mesh geometry={geo.actuator} material={mats.gold} position={[0, 3.9, 0]} />
          </group>
        ))}

        {/* KLJ-1230 piezo buzzer */}
        <mesh material={[mats.black, mats.black, mats.buzzerTop, mats.black, mats.black, mats.black]} position={[-6, PCB_TOP + 4.75, 5]} castShadow>
          <boxGeometry args={[12, 9.5, 12]} />
        </mesh>

        {/* CN1 JST battery connector */}
        <mesh material={mats.jst} position={[-31, PCB_TOP + 2.9, 9]} castShadow>
          <boxGeometry args={[7.5, 5.8, 6]} />
        </mesh>

        {/* 2.4 GHz FPC antenna + u.FL lead */}
        <mesh material={[mats.black, mats.black, mats.antenna, mats.black, mats.black, mats.black]} position={[18, PCB_TOP + 0.35, 8]}>
          <boxGeometry args={[36, 0.3, 11]} />
        </mesh>
        <mesh geometry={geo.ufl} material={mats.black} />

        {/* Colour-coded leads: D1–D6, GND, D7 (buzzer), BAT+ */}
        {geo.signal.map((g, i) => (
          <mesh key={i} geometry={g}>
            {wireMat(WIRE_COLORS.signal, i)}
          </mesh>
        ))}
        <mesh geometry={geo.gnd}>{wireMat("#2a2a2e", 6)}</mesh>
        <mesh geometry={geo.d7}>{wireMat(WIRE_COLORS.buzzer, 7)}</mesh>
        <mesh geometry={geo.bat}>{wireMat(WIRE_COLORS.bat, 8)}</mesh>
      </group>

      {/* Battery leads stay with the cell */}
      <mesh geometry={geo.batLeadR}>{wireMat(WIRE_COLORS.bat, 9)}</mesh>
      <mesh geometry={geo.batLeadB}>{wireMat("#2a2a2e", 10)}</mesh>

      {/* Lid */}
      <group ref={lidGroup}>
        <mesh geometry={geo.lid} position={[0, LID_Y, 0]} castShadow receiveShadow>
          <meshPhysicalMaterial ref={lidMat} color="#f2e6dc" roughness={0.78} sheen={0.4} sheenColor="#fff3ea" />
        </mesh>
      </group>

      {/* Caps with sticker tops */}
      <group ref={capGroup}>
        {CAP_POS.map(([x, z], i) => (
          <mesh
            key={i}
            ref={(el) => {
              capRefs.current[i] = el;
            }}
            geometry={geo.cap}
            material={[capBodies[i], capTops[i], capBodies[i]]}
            position={[x, CAP_Y, z]}
            onClick={onCap(i)}
            onPointerOver={() => (document.body.style.cursor = "pointer")}
            onPointerOut={() => (document.body.style.cursor = "")}
            castShadow
          >
            <mesh geometry={geo.stem} material={mats.stem} position={[0, -6, 0]} />
          </mesh>
        ))}
      </group>

      {labels && (
        <group>
          <Label position={[38, 26, 16]} visible={showLabels}>76 × 43 mm PCB</Label>
          <Label position={[-40, 32, -26]} visible={showLabels}>Seeed XIAO ESP32-S3</Label>
          <Label position={[24, 38, -30]} visible={showLabels}>Tactile switches ×6</Label>
          <Label position={[-12, 34, 20]} visible={showLabels}>Piezo buzzer (D7)</Label>
          <Label position={[20, 24, 26]} visible={showLabels}>2.4 GHz antenna</Label>
          <Label position={[-18, 4, 26]} visible={showLabels}>Li-Po 3.7 V, 500 mAh</Label>
        </group>
      )}
    </group>
  );
}
