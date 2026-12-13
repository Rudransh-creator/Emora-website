"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import qrcode from "qrcode-generator";
import { useEffect, useId, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { ArrowLeft, Check, Copy, Download, MapPin, Minus, Plus } from "lucide-react";
import { BUTTONS, stickerSrc } from "@/lib/content";
import {
  BUTTON_OPTIONS,
  MAX_QTY,
  RULES,
  buttonList,
  clearState,
  emptyState,
  loadState,
  money,
  newRef,
  normalizeLabel,
  paynowPayload,
  resolveConfig,
  saveState,
  staticQrFits,
  summaryText,
  totals,
  type OrderForm,
  type OrderState,
} from "@/lib/order";
import { gsap, useGSAP, prefersReducedMotion } from "@/lib/gsap";
import { scrollToTarget, useLenisRef } from "@/components/providers/SmoothScrollProvider";
import { MagneticButton } from "@/components/ui/MagneticButton";
import type { BoardApi, CapSpec } from "@/components/three/EmoraBoard";

const EmoraBoard = dynamic(() => import("@/components/three/EmoraBoard"), { ssr: false });

const STEPS = ["Your details", "Pay", "Done"] as const;
const EMPTY_FORM: OrderForm = { name: "", phone: "", email: "", notes: "" };

type FieldKey = keyof typeof RULES;

/** Runs once on the client (this component is loaded with ssr:false). */
function boot() {
  const { config, configured } = resolveConfig();
  // PayNow QR expiry dates are Singapore dates.
  const todayISO = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Singapore" });
  let state = (configured ? loadState() : null) ?? emptyState();
  // As in the reference: only resume the pay/done screens with a ref and details.
  if (state.step !== 1 && !(state.ref && state.form)) state = { ...state, step: 1 };
  return { todayISO, config, configured, state };
}

function Card({ title, children, className = "" }: { title?: string; children: ReactNode; className?: string }) {
  return (
    <div data-card className={`glass-tile rounded-3xl p-6 md:p-8 ${className}`}>
      {title && <h2 className="mb-5 font-display text-2xl font-semibold tracking-tight">{title}</h2>}
      {children}
    </div>
  );
}

const inputCls =
  "w-full rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3.5 text-bone outline-none transition-[border-color,box-shadow] duration-300 placeholder:text-ash/60 focus:border-accent/70 focus:shadow-[0_0_0_4px_color-mix(in_srgb,var(--color-accent)_14%,transparent)]";

export default function OrderFlow() {
  const [{ todayISO, config, configured, state: initial }] = useState(boot);
  const [state, setState] = useState<OrderState>(initial);
  const [fields, setFields] = useState<OrderForm>(initial.form ?? EMPTY_FORM);
  const [errors, setErrors] = useState<Partial<Record<FieldKey, string>>>({});
  const [activeSlot, setActiveSlot] = useState(0);
  const [explode, setExplode] = useState(0);
  const [highlight, setHighlight] = useState(-1);
  const [copied, setCopied] = useState<"" | "ref" | "number">("");

  const lenisRef = useLenisRef();
  const root = useRef<HTMLDivElement>(null);
  const panels = useRef<HTMLDivElement>(null);
  const qrCanvas = useRef<HTMLCanvasElement>(null);
  const board = useRef<BoardApi | null>(null);
  const firstQty = useRef(true);
  const uid = useId();
  const ids = { name: `${uid}-name`, phone: `${uid}-phone`, email: `${uid}-email`, notes: `${uid}-notes`, list: `${uid}-opts` };

  const t = totals(state.qty, config, configured);

  /** Apply a change and persist it (the reference saved on every change). */
  const update = (fn: (prev: OrderState) => OrderState) =>
    setState((prev) => {
      const next = fn(prev);
      saveState(next);
      return next;
    });

  /** Animate the current panel out, switch step, glide to the top. */
  const goTo = (step: 1 | 2 | 3, patch: Partial<OrderState> = {}) => {
    const apply = () => {
      update((prev) => ({ ...prev, ...patch, step }));
      scrollToTarget(lenisRef.current, 0);
    };
    if (!panels.current || prefersReducedMotion()) return apply();
    gsap.to(panels.current, { opacity: 0, y: -24, duration: 0.3, ease: "power2.in", onComplete: apply });
  };

  /* ---------- motion ---------- */
  useGSAP(
    () => {
      if (prefersReducedMotion()) {
        gsap.set(panels.current, { opacity: 1, y: 0 });
        return;
      }
      gsap.fromTo(
        panels.current,
        { opacity: 0, y: 60, rotationX: -10, scale: 0.97, transformPerspective: 1000 },
        { opacity: 1, y: 0, rotationX: 0, scale: 1, duration: 0.9, ease: "expo.out", clearProps: "transform" },
      );
      if (state.step === 1) {
        gsap.from("[data-card]", { y: 40, opacity: 0, duration: 1, ease: "power4.out", stagger: 0.08, clearProps: "transform,opacity" });
      }
      if (state.step === 2) {
        gsap.from("[data-qr]", { rotationY: 90, scale: 0.8, transformPerspective: 800, duration: 1, ease: "back.out(1.6)", delay: 0.15, clearProps: "transform" });
      }
      if (state.step === 3) {
        gsap.from("[data-check]", { scale: 0, rotation: -120, duration: 1, ease: "back.out(2.2)", delay: 0.1 });
      }
      gsap.fromTo("[data-step-on] [data-step-num]", { scale: 0.4 }, { scale: 1, duration: 0.8, ease: "elastic.out(1.2, 0.4)" });
    },
    { scope: root, dependencies: [state.step] },
  );

  // Totals and quantity pop when they change.
  useGSAP(
    () => {
      if (firstQty.current) {
        firstQty.current = false;
        return;
      }
      gsap.fromTo("[data-num]", { scale: 1.25, y: -5 }, { scale: 1, y: 0, duration: 0.7, ease: "elastic.out(1.1, 0.4)", overwrite: "auto" });
    },
    { scope: root, dependencies: [state.qty] },
  );

  /* ---------- QR ----------
     One board = exactly the bank-issued QR's fixed S$29.99, so that image is
     shown as-is. Any other total gets a PayNow QR generated for the exact
     amount and this order's reference, paying the same PayNow number. */
  const useStaticQr = configured && staticQrFits(t.total, todayISO, config);
  useEffect(() => {
    const c = qrCanvas.current;
    if (state.step !== 2 || useStaticQr || !state.ref || !configured || !c || !config.paynowValue) return;
    const qr = qrcode(0, "H");
    qr.addData(
      paynowPayload({ type: config.paynowType, value: config.paynowValue, amount: t.total, name: config.merchantName, ref: state.ref }),
    );
    qr.make();
    const n = qr.getModuleCount();
    const quiet = 4;
    const scale = 12;
    const size = (n + quiet * 2) * scale;
    c.width = c.height = size;
    const g = c.getContext("2d")!;
    g.fillStyle = "#fff";
    g.fillRect(0, 0, size, size);
    g.fillStyle = "#7c1a78";
    for (let r = 0; r < n; r++) for (let col = 0; col < n; col++) if (qr.isDark(r, col)) g.fillRect((col + quiet) * scale, (r + quiet) * scale, scale, scale);
    // PayNow mark on a white plate (error correction H covers it).
    const logo = new window.Image();
    logo.onload = () => {
      const lw = Math.round(n * scale * 0.27);
      const lh = Math.round((lw * logo.height) / logo.width);
      const pw = lw + scale * 2;
      const ph = lh + scale * 2;
      g.fillStyle = "#fff";
      g.fillRect((size - pw) / 2, (size - ph) / 2, pw, ph);
      g.drawImage(logo, (size - lw) / 2, (size - lh) / 2, lw, lh);
    };
    logo.src = "/images/paynow-logo.png";
  }, [state.step, state.ref, t.total, configured, config, useStaticQr]);

  /* ---------- 3D preview caps follow the typed buttons ---------- */
  const slots = buttonList(state.buttons);
  const caps: CapSpec[] = useMemo(
    () =>
      buttonList(state.buttons).map((v, i) => {
        const hit = BUTTON_OPTIONS.find((o) => normalizeLabel(o.t) === normalizeLabel(v));
        if (hit) return { t: hit.t, sticker: hit.sticker };
        if (v) return { t: v };
        return { t: BUTTONS[i].t, sticker: BUTTONS[i].sticker };
      }),
    [state.buttons],
  );

  const setButton = (i: number, value: string) => {
    update((prev) => {
      const b = [...prev.buttons];
      while (b.length < 6) b.push("");
      b[i] = value;
      return { ...prev, buttons: b };
    });
    board.current?.press(i);
    setHighlight(i);
  };

  const pickOption = (label: string) => {
    const i = activeSlot;
    setButton(i, label);
    const after = [...slots];
    after[i] = label;
    const nextEmpty = [1, 2, 3, 4, 5].map((k) => (i + k) % 6).find((k) => !after[k]);
    setActiveSlot(nextEmpty ?? (i + 1) % 6);
  };

  /* ---------- handlers ---------- */
  const setQty = (q: number) => update((prev) => ({ ...prev, qty: Math.min(MAX_QTY, Math.max(1, q)) }));

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!configured) return;
    const errs: Partial<Record<FieldKey, string>> = {};
    let first: FieldKey | null = null;
    for (const k of Object.keys(RULES) as FieldKey[]) {
      const res = RULES[k](fields[k]);
      if (res !== true) {
        errs[k] = res;
        first ??= k;
      }
    }
    setErrors(errs);
    if (first) {
      document.getElementById(ids[first])?.focus();
      return;
    }
    const form = { name: fields.name.trim(), phone: fields.phone.trim(), email: fields.email.trim(), notes: fields.notes.trim() };
    goTo(2, { form, ref: state.ref ?? newRef() });
    setExplode(1);
    window.setTimeout(() => setExplode(0), 1800);
  };

  const onPaid = () => {
    goTo(3);
    board.current?.celebrate();
    setHighlight(-1);
  };

  const onNewOrder = () => {
    clearState();
    setFields(EMPTY_FORM);
    setErrors({});
    setActiveSlot(0);
    setHighlight(-1);
    goTo(1, emptyState());
    window.setTimeout(clearState, 400);
  };

  const copy = (what: "ref" | "number") => {
    const text = what === "ref" ? (state.ref ?? "") : config.paynowCopy;
    const done = () => {
      setCopied(what);
      window.setTimeout(() => setCopied(""), 1600);
    };
    if (navigator.clipboard?.writeText && text) navigator.clipboard.writeText(text).then(done, done);
    else done();
  };

  /** One-click download of exactly the QR on screen, for "upload from gallery". */
  const saveQr = () => {
    if (!state.ref) return;
    const a = document.createElement("a");
    a.download = `emora-paynow-${state.ref}.png`;
    if (useStaticQr) a.href = config.staticQr.src;
    else if (qrCanvas.current) a.href = qrCanvas.current.toDataURL("image/png");
    else return;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  const doneText = state.form && state.ref ? summaryText(state, config, configured) : "";

  return (
    <div ref={root}>
      {/* Progress */}
      <ol className="mb-8 flex flex-wrap gap-2" aria-label="Progress">
        {STEPS.map((label, i) => {
          const n = (i + 1) as 1 | 2 | 3;
          const on = state.step === n;
          const done = state.step > n;
          return (
            <li
              key={label}
              data-step-on={on || undefined}
              aria-current={on ? "step" : undefined}
              className={`flex items-center gap-2.5 rounded-full border py-1.5 pl-1.5 pr-4 text-[0.95rem] transition-colors duration-500 ${
                on ? "border-accent/60 text-bone shadow-[0_0_32px_-10px_var(--color-accent)]" : "border-white/10 text-ash"
              }`}
            >
              <span
                data-step-num
                className={`grid size-7 place-items-center rounded-full text-sm font-semibold ${
                  on ? "bg-accent text-accent-ink" : done ? "bg-bone text-obsidian" : "bg-white/[0.06] text-ash"
                }`}
              >
                {done ? <Check size={14} strokeWidth={3} /> : n}
              </span>
              {label}
            </li>
          );
        })}
      </ol>

      {configured && (
        <p role="status" className="mb-4 flex items-center gap-2 text-sm text-ash">
          <span className="size-2 rounded-full bg-emerald-400" aria-hidden="true" />
          <span>
            <b className="font-semibold text-bone">Orders are open.</b> {money(config.priceSGD ?? 0)} per board, pay by PayNow.
          </span>
        </p>
      )}

      {!configured && (
        <div role="status" className="mb-4 rounded-2xl border border-accent/30 bg-accent/[0.06] p-5 text-bone/90">
          <b className="font-semibold text-bone">Online ordering opens soon.</b> You can look around, but payment isn’t switched on yet. In the
          meantime, message us on WhatsApp at +65 9891 3309 or email emora.co.sg@gmail.com.
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
        <div ref={panels} style={{ perspective: 1200 }}>
          {/* STEP 1 */}
          {state.step === 1 && (
            <form noValidate onSubmit={onSubmit} className="space-y-4">
              <Card title="How many boards?">
                <div className="inline-flex items-center rounded-full border border-white/10 bg-white/[0.03] p-1" role="group" aria-label="Quantity">
                  <button
                    type="button"
                    onClick={() => setQty(state.qty - 1)}
                    disabled={state.qty <= 1}
                    aria-label="Fewer"
                    className="grid size-12 place-items-center rounded-full text-bone transition-[background-color,transform] hover:bg-white/[0.08] active:scale-90 disabled:opacity-30"
                  >
                    <Minus size={18} />
                  </button>
                  <output data-num className="inline-block min-w-14 text-center font-display text-2xl font-semibold tabular-nums" aria-live="polite">
                    {state.qty}
                  </output>
                  <button
                    type="button"
                    onClick={() => setQty(state.qty + 1)}
                    disabled={state.qty >= MAX_QTY}
                    aria-label="More"
                    className="grid size-12 place-items-center rounded-full bg-accent text-accent-ink transition-transform active:scale-90 disabled:opacity-30"
                  >
                    <Plus size={18} />
                  </button>
                </div>
              </Card>

              <Card title="Your buttons">
                <p className="-mt-2 mb-6 max-w-2xl text-ash">
                  Emora has 8 button designs to pick from. Your board uses <b className="font-semibold text-bone">6</b>. Type what each of your 6 buttons should
                  say (tap the box for suggestions, or write your own).
                </p>

                <ul className="mb-7 grid grid-cols-2 gap-2.5 sm:grid-cols-4" aria-label="The 8 available buttons">
                  {BUTTON_OPTIONS.map((b, i) => {
                    const used = slots.filter((v) => normalizeLabel(v) === normalizeLabel(b.t)).length;
                    return (
                      <li key={b.t}>
                        <button
                          type="button"
                          data-active={used > 0}
                          onClick={() => pickOption(b.t)}
                          aria-label={`Use “${b.t}” for button ${activeSlot + 1}`}
                          className="glow-ring group relative flex h-full w-full flex-col items-center gap-1.5 rounded-2xl border border-white/10 bg-white/[0.02] px-2 py-4 text-center transition-transform duration-200 active:scale-95"
                        >
                          {used > 0 && (
                            <span className="absolute right-2 top-2 grid min-w-5 place-items-center rounded-full bg-accent px-1.5 text-xs font-semibold text-accent-ink">
                              ×{used}
                            </span>
                          )}
                          <Image src={stickerSrc(b.sticker)} alt="" width={72} height={72} className="size-16 drop-shadow-[0_8px_18px_rgba(0,0,0,0.5)] transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-105" />
                          <span className="font-voice text-[0.92rem] font-medium leading-tight">{b.t}</span>
                          <span className="text-xs text-ash">Option {i + 1}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>

                <datalist id={ids.list}>
                  {BUTTON_OPTIONS.map((b) => (
                    <option key={b.t} value={b.t} />
                  ))}
                </datalist>
                <div className="grid gap-3 sm:grid-cols-2">
                  {slots.map((v, i) => (
                    <div key={i} data-active={activeSlot === i} className="rounded-2xl border border-transparent p-0.5 transition-colors data-[active=true]:border-accent/30">
                      <label htmlFor={`${uid}-b${i}`} className="mb-1.5 flex items-center gap-2 px-1 text-sm text-ash">
                        <Image src={stickerSrc(caps[i].sticker ?? BUTTONS[i].sticker)} alt="" width={22} height={22} className={`size-[22px] ${caps[i].sticker ? "" : "opacity-40 grayscale"}`} />
                        Button {i + 1}
                      </label>
                      <input
                        id={`${uid}-b${i}`}
                        list={ids.list}
                        maxLength={40}
                        placeholder={BUTTON_OPTIONS[i].t}
                        value={v}
                        onFocus={() => setActiveSlot(i)}
                        onChange={(e) => setButton(i, e.target.value)}
                        className={`${inputCls} font-voice`}
                      />
                    </div>
                  ))}
                </div>
                <p className="mt-4 text-sm text-ash">Every board in this order gets the same 6 buttons.</p>
              </Card>

              <Card title="Your details">
                <div className="grid gap-4 sm:grid-cols-2">
                  {(
                    [
                      { k: "name", label: "Full name", type: "text", auto: "name", ph: "" },
                      { k: "phone", label: "Mobile number", type: "tel", auto: "tel", ph: "9123 4567" },
                    ] as const
                  ).map((f) => (
                    <div key={f.k}>
                      <label htmlFor={ids[f.k]} className="mb-1.5 block text-sm text-bone/90">
                        {f.label}
                      </label>
                      <input
                        id={ids[f.k]}
                        type={f.type}
                        inputMode={f.k === "phone" ? "tel" : undefined}
                        autoComplete={f.auto}
                        placeholder={f.ph}
                        required
                        aria-invalid={!!errors[f.k]}
                        aria-describedby={errors[f.k] ? `${ids[f.k]}-err` : undefined}
                        value={fields[f.k]}
                        onChange={(e) => {
                          setFields((s) => ({ ...s, [f.k]: e.target.value }));
                          setErrors((er) => ({ ...er, [f.k]: undefined }));
                        }}
                        className={`${inputCls} ${errors[f.k] ? "!border-red-400/80" : ""}`}
                      />
                      {errors[f.k] && (
                        <p id={`${ids[f.k]}-err`} className="mt-1.5 text-sm text-red-300">
                          {errors[f.k]}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
                <div className="mt-4">
                  <label htmlFor={ids.email} className="mb-1.5 block text-sm text-bone/90">
                    Email
                  </label>
                  <input
                    id={ids.email}
                    type="email"
                    autoComplete="email"
                    required
                    aria-invalid={!!errors.email}
                    aria-describedby={errors.email ? `${ids.email}-err` : undefined}
                    value={fields.email}
                    onChange={(e) => {
                      setFields((s) => ({ ...s, email: e.target.value }));
                      setErrors((er) => ({ ...er, email: undefined }));
                    }}
                    className={`${inputCls} ${errors.email ? "!border-red-400/80" : ""}`}
                  />
                  {errors.email && (
                    <p id={`${ids.email}-err`} className="mt-1.5 text-sm text-red-300">
                      {errors.email}
                    </p>
                  )}
                </div>
                <div className="mt-4">
                  <label htmlFor={ids.notes} className="mb-1.5 block text-sm text-bone/90">
                    Notes for us <span className="text-ash">(optional)</span>
                  </label>
                  <textarea
                    id={ids.notes}
                    rows={3}
                    placeholder="e.g. your child's name or class, preferred pick-up day"
                    value={fields.notes}
                    onChange={(e) => setFields((s) => ({ ...s, notes: e.target.value }))}
                    className={`${inputCls} min-h-24 resize-y`}
                  />
                </div>
              </Card>

              <Card title="Pick-up location">
                <div className="mb-4 flex gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                  <MapPin size={20} className="mt-0.5 shrink-0 text-accent" aria-hidden="true" />
                  <p>
                    <b className="font-semibold">GIIS Smart Campus, Singapore</b>
                    <br />
                    <span className="text-sm text-ash">Collect your Emora here. We&apos;ll message you to arrange a time after payment.</span>
                  </p>
                </div>
                <p className="mb-5 text-sm text-ash">
                  Outside Singapore? We don&apos;t offer online delivery for international orders yet. Please contact us and we&apos;ll arrange it with you.
                </p>
                <MagneticButton href="/#contact" variant="ghost" size="sm">
                  Contact Us
                </MagneticButton>
              </Card>

              <Card title="Payment">
                <div className="flex items-center gap-4 rounded-2xl border border-accent/40 bg-white/[0.02] p-4">
                  <span
                    className="grid size-11 shrink-0 place-items-center rounded-xl text-sm font-bold text-white"
                    style={{ background: "#7c1a78" }}
                    aria-hidden="true"
                  >
                    PN
                  </span>
                  <span className="min-w-0">
                    <span className="block font-semibold">PayNow</span>
                    <span className="block text-sm leading-snug text-ash">
                      You&apos;ll get a QR code on the next step. Scan it with DBS, OCBC, UOB or any Singapore banking app.
                    </span>
                  </span>
                </div>
                <div className="mt-5 flex items-baseline justify-between gap-4 text-ash">
                  <span>Total to pay</span>
                  <span data-num className="inline-block font-display text-2xl font-semibold tabular-nums text-bone">
                    {configured ? money(t.total) : "—"}
                  </span>
                </div>
                <div className="mt-5">
                  <MagneticButton type="submit" size="lg" fullWidth strength={0.12} disabled={!configured}>
                    {configured ? "Continue to payment" : "Payment not available yet"}
                  </MagneticButton>
                </div>
              </Card>
            </form>
          )}

          {/* STEP 2 */}
          {state.step === 2 && (
            <section className="glass-tile rounded-[2rem] p-6 md:p-10" aria-live="polite">
              <h2 className="mb-8 font-display text-3xl font-semibold tracking-tight md:text-4xl">Pay with PayNow</h2>
              <div className="grid items-center gap-8 md:grid-cols-[auto_minmax(0,1fr)]">
                {/* Always white, so dark mode never interferes with scanning. */}
                <div data-qr className="mx-auto w-fit rounded-2xl bg-white p-4 shadow-[0_0_80px_-24px_var(--color-accent)]">
                  {useStaticQr ? (
                    <Image src={config.staticQr.src} alt="PayNow QR code for S$29.99" width={876} height={876} className="block size-[260px] max-h-[70vw] max-w-[70vw]" priority />
                  ) : (
                    <canvas ref={qrCanvas} width={300} height={300} aria-label={`PayNow QR code for ${money(t.total)}`} className="block size-[260px] max-h-[70vw] max-w-[70vw]" />
                  )}
                </div>
                <dl className="space-y-5">
                  <div>
                    <dt className="text-sm text-ash">Total to pay</dt>
                    <dd data-num className="inline-block font-display text-5xl font-bold tracking-tight tabular-nums">
                      {money(t.total)}
                    </dd>
                    <dd className="text-sm text-ash">
                      {state.qty} × {config.productName}. {useStaticQr ? "The QR is pre-filled with this amount." : "The QR is pre-filled with this amount and your reference."}
                    </dd>
                  </div>
                  <div className="flex flex-wrap items-end justify-between gap-3 border-t border-white/10 pt-5">
                    <div>
                      <dt className="text-sm text-ash">PayNow to mobile</dt>
                      <dd className="text-xl font-semibold tabular-nums">{config.paynowDisplay}</dd>
                    </div>
                    <button type="button" onClick={() => copy("number")} className="inline-flex h-9 items-center gap-1.5 rounded-full border border-white/15 px-4 text-sm font-medium hover:border-accent/60 active:scale-95">
                      {copied === "number" ? <Check size={14} /> : <Copy size={14} />}
                      {copied === "number" ? "Copied" : "Copy number"}
                    </button>
                  </div>
                  <div className="flex flex-wrap items-end justify-between gap-3 border-t border-white/10 pt-5">
                    <div>
                      <dt className="text-sm text-ash">Your order reference</dt>
                      <dd className="text-xl font-semibold tracking-wide tabular-nums">{state.ref}</dd>
                    </div>
                    <button type="button" onClick={() => copy("ref")} className="inline-flex h-9 items-center gap-1.5 rounded-full bg-bone px-4 text-sm font-medium text-obsidian active:scale-95">
                      {copied === "ref" ? <Check size={14} /> : <Copy size={14} />}
                      {copied === "ref" ? "Copied" : "Copy reference"}
                    </button>
                  </div>
                </dl>
              </div>

              <ol className="mt-10 max-w-xl list-decimal space-y-2 pl-5 text-bone/90 marker:text-ash">
                <li>
                  Open your banking app (DBS, OCBC, UOB, etc.) and choose <b>PayNow</b>, then <b>Scan QR</b>.
                </li>
                <li>Scan the QR above (or upload the saved image).</li>
                {useStaticQr ? (
                  <li>
                    Check the amount is <b>{money(t.total)}</b>, then confirm. If your app has a comments field, add <b>{state.ref}</b>.
                  </li>
                ) : (
                  <li>
                    Check the amount is <b>{money(t.total)}</b> and the reference is <b>{state.ref}</b>, then confirm.
                  </li>
                )}
                <li>
                  Come back and tap <b>I’ve made the payment</b>.
                </li>
              </ol>

              <div className="mt-8 flex flex-wrap gap-3">
                <MagneticButton variant="ghost" onClick={saveQr}>
                  <Download size={16} /> Download QR
                </MagneticButton>
                <MagneticButton onClick={onPaid}>I’ve made the payment</MagneticButton>
              </div>
              <p className="mt-6 text-sm text-ash">
                On your phone? Tap <b className="text-bone">Download QR</b>, then choose <i>Upload / scan from gallery</i> in your banking app.
              </p>
              <button type="button" onClick={() => goTo(1)} className="mt-3 inline-flex items-center gap-1.5 text-sm text-bone/80 underline decoration-white/25 underline-offset-4 hover:text-bone">
                <ArrowLeft size={14} /> Change my details
              </button>
            </section>
          )}

          {/* STEP 3 */}
          {state.step === 3 && (
            <section className="glass-tile rounded-[2rem] p-6 text-center md:p-12" aria-live="polite">
              <div data-check className="mx-auto mb-6 grid size-20 place-items-center rounded-full bg-accent text-accent-ink shadow-[0_0_60px_-8px_var(--color-accent)]">
                <Check size={36} strokeWidth={3} />
              </div>
              <h2 className="mb-3 font-display text-3xl font-semibold tracking-tight md:text-4xl">Almost done — send us your confirmation</h2>
              <p className="mx-auto mb-8 max-w-lg text-ash">
                Your order reference is <b className="text-bone">{state.ref}</b>. Send us this message with a screenshot of your payment so we can match it and start
                packing your Emora.
              </p>
              <div className="flex flex-wrap justify-center gap-3">
                <MagneticButton href={`https://wa.me/${config.whatsapp}?text=${encodeURIComponent(doneText)}`} external>
                  Send on WhatsApp
                </MagneticButton>
                <MagneticButton
                  href={`mailto:${config.email}?subject=${encodeURIComponent("Emora order " + state.ref)}&body=${encodeURIComponent(doneText)}`}
                  external
                  newTab={false}
                  variant="ghost"
                >
                  Send by email
                </MagneticButton>
              </div>
              <p className="mt-8 text-sm text-ash">Questions? WhatsApp or call +65 9891 3309, or email emora.co.sg@gmail.com.</p>
              <button type="button" onClick={onNewOrder} className="mt-3 text-sm text-bone/80 underline decoration-white/25 underline-offset-4 hover:text-bone">
                Start a new order
              </button>
            </section>
          )}
        </div>

        {/* Summary (first on mobile, sticky beside the form on desktop) */}
        <aside aria-label="Order summary" className={`glass-tile rounded-[2rem] p-6 md:p-7 lg:sticky lg:top-28 lg:order-none ${state.step === 1 ? "order-first" : ""}`}>
          <h2 className="mb-2 font-display text-2xl font-semibold tracking-tight">Order summary</h2>
          <div className="relative -mx-2 h-[250px]">
            <EmoraBoard
              label="3D preview of your board"
              buttons={caps}
              highlight={highlight}
              explode={explode}
              spin
              theta={0.6}
              phi={1}
              distance={180}
              apiRef={board}
            />
            <span data-num className="absolute right-2 top-2 inline-block rounded-full bg-accent px-3 py-0.5 text-sm font-semibold tabular-nums text-accent-ink">
              × {state.qty}
            </span>
          </div>
          <p className="mt-3 font-semibold">{config.productName}</p>
          <p className="mb-4 text-sm text-ash">Palm-sized AAC communicator with 6 buttons</p>
          <ul className="mb-5 grid grid-cols-2 gap-x-3 gap-y-1.5 text-sm text-ash" aria-label="Your 6 buttons">
            {caps.map((c, i) => (
              <li key={i} className="flex min-w-0 items-center gap-2">
                <Image src={stickerSrc(c.sticker ?? BUTTONS[i].sticker)} alt="" width={20} height={20} className={`size-5 shrink-0 ${c.sticker ? "" : "opacity-40 grayscale"}`} />
                <span className="truncate">{c.t}</span>
              </li>
            ))}
          </ul>
          <dl className="space-y-2 text-ash">
            <div className="flex justify-between gap-4">
              <dt data-num className="inline-block tabular-nums">
                {state.qty} × {configured ? money(t.unit) : "price TBA"}
              </dt>
              <dd data-num className="inline-block tabular-nums">
                {configured ? money(t.sub) : "—"}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt>Pick-up</dt>
              <dd>{configured ? (t.ship ? money(t.ship) : "Free") : "—"}</dd>
            </div>
            <div className="mt-3 flex justify-between gap-4 border-t border-dashed border-white/15 pt-4 text-xl font-semibold text-bone">
              <dt>Total</dt>
              <dd data-num className="inline-block tabular-nums">
                {configured ? money(t.total) : "—"}
              </dd>
            </div>
          </dl>
        </aside>
      </div>
    </div>
  );
}
