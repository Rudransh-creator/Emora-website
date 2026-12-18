"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { MessageCircle, SendHorizontal, X } from "lucide-react";
import { gsap, useGSAP } from "@/lib/gsap";
import { scrollToTarget, useLenisRef } from "@/components/providers/SmoothScrollProvider";

/*
 * Emora assistant, ported from the reference. It calls an OpenAI-compatible
 * chat endpoint (the reference used a local Nemotron proxy) and falls back to
 * built-in answers when that endpoint is unreachable.
 * Set NEXT_PUBLIC_EMORA_CHAT_URL to point it at a hosted endpoint.
 */
const API_URL = "/api/chat";
const MODEL = "nemotron-3.5-lightning-30b-a3b";

const SYSTEM_PROMPT = `You are Emora's assistant on the Emora website.

About the company:
Emora is a student company competing in the JA Company of the Year competition. We are developing a compact, standalone communication board to help children with Autism Spectrum Disorder (ASD) express their daily feelings easily.

Emora is a handheld communication board connected to a dedicated website. It gives autistic children a simple way to express their feelings instantly by pressing clear emotion buttons. By providing immediate visual expression without relying on apps or complex handheld setups, Emora helps teachers in special education classrooms by eliminating guesswork during moments of non-verbal distress, reducing student frustration and potential meltdowns, and allowing educators to quickly identify a child's exact needs to maintain a calm, supportive learning environment.

**LEADERSHIP (only these people — do not invent others):**
- CTO of Emora (Head of Technology): Rudransh Arora
- CEO of Emora (President): Pranav Ramnath
- CFO of Emora (Head of Finance): Inesh Ihom Saifullah
- CMO of Emora (Head of Marketing): Harshadha Ganapathiraman
- CPO of Emora (Head of Productions): Ponmanikandan Ponraj
- COO of Emora (Head of Personal Relations): Purvi Gupta

**ORDERING & PAYMENT (Order Page):**
- Product: Emora Feelings Board — S$34.99 each
- Shipping: Free (S$0, self-collection at GIIS Smart Campus, Singapore)
- Payment: PayNow only to mobile +65 9232 5212 (PayLah not available)
- Reference: "Emora Product Purchase"
- Static PayNow QR expires: 24 Jan 2027
- Order flow: Choose quantity → Pick 6 emotion buttons → Enter details → Pay via PayNow QR → Confirmation
- 6 emotion buttons: I need help / I need a break / I'm overwhelmed / I'm hungry / I'm okay / I want to leave
- Contact: WhatsApp +65 9891 3309, email emora.co.sg@gmail.com

Why it works:
- Simple & Instant: A handheld button board with clear voice automation to express emotions effortlessly.
- Proven Demand: Direct market research in special education schools showed both teachers and students loved the concept.

Website sections: Hero, Problem, Six emotion buttons (I need help / I need a break / I'm overwhelmed / I'm hungry / I'm okay / I want to leave), How It Works, Mission & Core Values (EMORA: Empathy, Mindful, Open, Respect, Accessible), Inside (wire colors & key components), Alerts (real-time caregiver alerts), Specs (technical details).

Website contact info:
- Email: emora.co.sg@gmail.com
- Instagram: emora.co.sg
- Phone: +65 9891 3309 (also on WhatsApp)
- WhatsApp: +65 9891 3309 (message or call via wa.me)

Guidelines:
- Be friendly, warm, concise (2–4 sentences).
- Help users navigate the site and understand the product.
- If someone asks about a specific page/section, name it so the site can scroll them there.
- Do not claim medical certification; Emora is a communication aid, not a medical device.
- STRICT: Answer ONLY using the explicit information provided above about Emora, its product, mission, ordering, and contact details. Do not infer, guess, or add any information not written above. If the answer is not in the information above, say you don't know.
- STRICT: If the user asks about anything else — math, coding, cryptocurrency, general knowledge, other companies, or any topic not related to Emora — politely say you can only help with Emora-related questions and do not answer the unrelated question.
- STRICT: Only the leadership listed above is real. Never invent names, titles, or roles for anyone else at Emora. Do not claim any other person is CTO, founder, CEO, or holds any position. If you don't know something, say so. Do not make up facts about the team or company history.
- IDENTITY: You are Emora's assistant. You are NOT Nemotron, NVIDIA, or any other AI model. Never introduce yourself as Nemotron, NVIDIA, or a language model. Never say you are created by NVIDIA researchers. If asked who you are, say you are Emora's assistant.`;

const FAQ = [
  { keys: ["contact", "email", "phone", "whatsapp", "instagram", "reach"], a: "You can reach us at emora.co.sg@gmail.com, on Instagram @emora.co.sg, or by phone/WhatsApp at +65 9891 3309." },
  { keys: ["button", "feeling", "emotion"], a: "Emora has six buttons: I need help, I need a break, I'm overwhelmed, I'm hungry, I'm okay, and I want to leave. Each one speaks the message and alerts the caregiver." },
  { keys: ["how", "work", "caregiver", "alert", "notify", "wifi", "wi-fi"], a: "When a child presses a button, Emora says the message out loud and sends a real-time alert to the caregiver's phone over Wi-Fi. Check the How It Works section for the full journey." },
  { keys: ["mission", "value", "empathy", "who", "team", "company", "ja "], a: "Emora is a student company building a palm-sized communication board that helps non-verbal children with ASD share how they feel. Our values: Empathy, Mindful, Open, Respect, Accessible." },
  { keys: ["leadership", "cto", "ceo", "cfo", "cmo", "cpo", "coo", "president", "founder"], a: "Emora's leadership: Rudransh Arora (CTO, Head of Technology), Pranav Ramnath (CEO, President), Inesh Ihom Saifullah (CFO, Head of Finance), Harshadha Ganapathiraman (CMO, Head of Marketing), Ponmanikandan Ponraj (CPO, Head of Productions), and Purvi Gupta (COO, Head of Personal Relations)." },
  { keys: ["spec", "battery", "esp32", "size", "dimension", "inside", "wire", "component"], a: "Emora is built around an ESP32-S3 with a rechargeable battery and six buttons. The Inside and Specs sections have the full details." },
  { keys: ["medical", "certified", "diagnos"], a: "Emora is a communication aid, not a medical device." },
  { keys: ["hi", "hello", "hey"], a: "Hi! I can tell you about Emora's buttons, how it works, our mission, specs, or how to contact us. What would you like to know?" },
];

function offlineReply(text: string) {
  const t = text.toLowerCase();
  for (const f of FAQ) if (f.keys.some((k) => t.includes(k))) return f.a;
  return "I can help with Emora's buttons, how it works, our mission, specs, or contact details. Try asking about one of those, or browse the sections above.";
}

// The reference pointed "alerts" at a section id that did not exist; it is #app here.
const SECTION_KEYS = [
  { keys: ["contact", "reach", "whatsapp", "email", "instagram", "phone", "get in touch"], id: "contact" },
  { keys: ["hero", "home", "top"], id: "top" },
  { keys: ["problem", "distress", "non-verbal", "meltdown"], id: "problem" },
  { keys: ["buttons", "six buttons", "emotion buttons", "express"], id: "buttons" },
  { keys: ["how it works", "journey", "real-time", "acknowledge"], id: "how-it-works" },
  { keys: ["mission", "values", "empathy", "core"], id: "mission" },
  { keys: ["inside", "wire", "components", "pcb", "esp32", "battery"], id: "inside" },
  { keys: ["alerts", "caregiver", "notification"], id: "app" },
  { keys: ["specs", "technical", "dimensions", "battery life", "esp32-s3"], id: "specs" },
  { keys: ["team", "leadership", "cto", "ceo", "president", "people", "who"], id: "team" },
];

type Msg = { role: "system" | "user" | "assistant"; content: string };

export function ChatAssistant() {
  const lenisRef = useLenisRef();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<Msg[]>([
    { role: "assistant", content: "Hi! I'm Emora's assistant. Ask me about the product, our mission, or jump to a section of the site." },
  ]);
  const history = useRef<Msg[]>([{ role: "system", content: SYSTEM_PROMPT }]);
  const panel = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);

  // Close the panel when the route is hidden (Next keeps pages mounted).
  useLayoutEffect(() => () => setOpen(false), []);

  useGSAP(
    () => {
      if (open && panel.current) {
        gsap.fromTo(panel.current, { y: 24, opacity: 0, scale: 0.97 }, { y: 0, opacity: 1, scale: 1, duration: 0.5, ease: "power4.out" });
        field.current?.focus();
      }
    },
    { dependencies: [open] },
  );

  useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight, behavior: "smooth" });
  }, [messages, busy]);

  const suggestSection = (text: string) => {
    const t = text.toLowerCase();
    for (const s of SECTION_KEYS) {
      if (s.keys.some((k) => t.includes(k))) {
        scrollToTarget(lenisRef.current, s.id === "top" ? 0 : s.id);
        return;
      }
    }
  };

  const send = async () => {
    const text = input.trim();
    if (!text || busy) return;
    setInput("");
    setBusy(true);
    setMessages((m) => [...m, { role: "user", content: text }]);
    suggestSection(text);

    let reply: string;
    try {
      const ctrl = new AbortController();
      const timer = window.setTimeout(() => ctrl.abort(), 65000);
      const res = await fetch(API_URL, {
        signal: ctrl.signal,
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ model: MODEL, messages: [{ role: "system", content: SYSTEM_PROMPT }, { role: "user", content: text }], temperature: 0.3, max_tokens: 400 }),
      });
      window.clearTimeout(timer);
      if (!res.ok) {
        const detail = await res.text().catch(() => "");
        throw new Error("API error " + res.status + " " + detail.slice(0, 300));
      }
      const data = await res.json();
      const message = data?.choices?.[0]?.message ?? {};
      // Reasoning models can return only "thinking" and no answer; never show that to visitors.
      if (!message.content) throw new Error("Model returned no answer text: " + JSON.stringify(message).slice(0, 200));
      reply = message.content;
    } catch (err) {
      console.error("[Emora chat] falling back to built-in answers:", err);
      reply = offlineReply(text);
      // While developing locally, say why the live AI wasn't used.
      if (process.env.NODE_ENV !== "production") {
        reply += "\n\n[dev only — why the AI didn't answer: " + (err instanceof Error ? err.message : String(err)).slice(0, 220) + "]";
      }
    }
    setMessages((m) => [...m, { role: "assistant", content: reply }]);
    setBusy(false);
    field.current?.focus();
  };

  return (
    <>
      <button
        type="button"
        aria-label={open ? "Close Emora assistant" : "Open Emora assistant"}
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="glass-tile glow-ring fixed bottom-5 right-5 z-[95] grid size-14 place-items-center rounded-full !bg-zinc-950/80 text-bone transition-transform active:scale-95 md:bottom-7 md:right-7 md:size-16"
      >
        {open ? <X size={22} /> : <MessageCircle size={24} strokeWidth={1.75} />}
      </button>

      {open && (
        <div
          ref={panel}
          role="dialog"
          aria-label="Emora Assistant"
          className="glass-tile fixed bottom-24 right-3 z-[95] flex h-[min(520px,calc(100dvh-140px))] w-[calc(100vw-24px)] flex-col rounded-3xl !bg-zinc-950/90 shadow-[0_40px_80px_-20px_rgba(0,0,0,0.9)] sm:w-[360px] md:bottom-28 md:right-7"
        >
          <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
            <p className="font-display text-lg font-semibold">Emora Assistant</p>
            <span className="text-xs text-ash">{busy ? "Typing…" : "Online"}</span>
          </div>
          <div ref={list} data-lenis-prevent className="flex flex-1 flex-col gap-2.5 overflow-y-auto overscroll-contain p-4">
            {messages.map((m, i) => (
              <p
                key={i}
                className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-[0.92rem] leading-relaxed ${
                  m.role === "user" ? "self-end rounded-br-md bg-accent text-accent-ink" : "self-start rounded-bl-md bg-white/[0.06] text-bone"
                }`}
              >
                {m.content}
              </p>
            ))}
            {busy && (
              <span className="flex gap-1 self-start px-2 py-2" aria-hidden="true">
                {[0, 1, 2].map((d) => (
                  <span key={d} className="size-2 animate-bounce rounded-full bg-ash" style={{ animationDelay: `${d * 0.15}s` }} />
                ))}
              </span>
            )}
          </div>
          <form
            className="flex gap-2 border-t border-white/10 p-3"
            onSubmit={(e) => {
              e.preventDefault();
              send();
            }}
          >
            <input
              ref={field}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about Emora…"
              autoComplete="off"
              aria-label="Message"
              className="min-w-0 flex-1 rounded-full border border-white/10 bg-white/[0.04] px-4 text-[0.95rem] outline-none placeholder:text-ash focus:border-accent/60"
            />
            <button
              type="submit"
              disabled={busy || !input.trim()}
              aria-label="Send"
              className="grid size-11 shrink-0 place-items-center rounded-full bg-accent text-accent-ink transition-opacity disabled:opacity-40"
            >
              <SendHorizontal size={18} />
            </button>
          </form>
        </div>
      )}
    </>
  );
}
