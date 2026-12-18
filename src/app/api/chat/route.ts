import { NextResponse } from "next/server";

const BASE = "https://integrate.api.nvidia.com/v1";
const DEFAULT_MODEL = "nvidia/nemotron-3.5-lightning-30b-a3b";

// Injected into every request so the model always knows its identity,
// regardless of what the frontend sends.
const SYSTEM_PROMPT = `You are Emora's assistant on the Emora website.

About the company:
Emora is a student company competing in the JA Company of the Year competition. We are developing a compact, standalone communication board to help children with Autism Spectrum Disorder (ASD) express their daily feelings easily.

Emora is a handheld communication board connected to a dedicated website. It gives autistic children a simple way to express their feelings instantly by pressing clear emotion buttons.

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

Guidelines:
- Be friendly, warm, concise (2–4 sentences).
- Help users navigate the site and understand the product.
- Do not claim medical certification; Emora is a communication aid, not a medical device.
- STRICT: Answer ONLY using the explicit information provided above about Emora, its product, mission, ordering, and contact details. Do not infer, guess, or add any information not written above. If the answer is not in the information above, say you don't know.
- STRICT: If the user asks about anything else — math, coding, cryptocurrency, general knowledge, other companies, or any topic not related to Emora — politely say you can only help with Emora-related questions and do not answer the unrelated question.
- STRICT: Never invent names, titles, or roles for anyone at Emora. Do not claim any person is CTO, founder, CEO, or holds any position. If you don't know something, say so.
- IDENTITY: You are Emora's assistant. You are NOT Nemotron, NVIDIA, or any other AI model. Never introduce yourself as Nemotron, NVIDIA, or a language model. Never say you are created by NVIDIA researchers. If asked who you are, say you are Emora's assistant.`;

// Names/titles the model must never invent. If the response contains any of
// these, we replace it with a safe canned reply instead of hallucinating.
const DISALLOWED_TERMS = [
  "Muhammad", "Danial", "Sofia", "Latorre", "Chen",
  "Nemotron", "NVIDIA", "Nvidia", "nvidia",
  "I am an AI", "language model", "large language model",
  "created by NVIDIA", "trained by NVIDIA",
];

// Obvious off-topic signals: if the user asks about these, we refuse without
// calling the model at all. This stops math, coding, crypto, etc.
const OFF_TOPIC_KEYWORDS = [
  "1 +", "2 +", "3 +", "4 +", "5 +", "6 +", "7 +", "8 +", "9 +",
  "plus", "minus", "times", "divided by", "equals",
  "python", "javascript", "java ", "c++", "c#", "ruby", "php",
  "debug", "coding", "programming", "script", "react ", "next.js",
  "cryptocurrency", "bitcoin", "ethereum", "blockchain",
  "public key", "private key", "encryption",
];

function isSafeReply(text: string): boolean {
  const lower = text.toLowerCase();
  return !DISALLOWED_TERMS.some((t) => lower.includes(t.toLowerCase()));
}

function isOffTopic(text: string): boolean {
  const lower = text.toLowerCase();
  return OFF_TOPIC_KEYWORDS.some((k) => lower.includes(k.toLowerCase()));
}

const SAFE_FALLBACK =
  "I only have information about Emora's listed leadership. I can help you with questions about our products, our mission, or how to contact us.";

const OFF_TOPIC_FALLBACK =
  "I can only help with questions about Emora — our communication board, ordering, mission, or how to contact us. I'm not able to answer questions about math, coding, cryptocurrency, or other topics.";

// ---------------------------------------------------------------------------
// Rate limiter + request queue (30 requests per 60-second window)
// ---------------------------------------------------------------------------
const RATE_LIMIT = 30;
const WINDOW_MS = 60_000;

// Sliding window of request timestamps.
const requestTimes: number[] = [];

// Queued requests waiting for capacity.
type QueuedRequest = {
  id: string;
  receivedAt: number;
  resolve: (value: NextResponse) => void;
  reject: (err: unknown) => void;
};
const requestQueue: QueuedRequest[] = [];

let queueProcessorRunning = false;

function getRecentCount(): number {
  const now = Date.now();
  const cutoff = now - WINDOW_MS;
  while (requestTimes.length > 0 && requestTimes[0] < cutoff) {
    requestTimes.shift();
  }
  return requestTimes.length;
}

function estimateWaitMs(position: number): number {
  // Each request averages ~2s, so position * 2000ms gives a conservative estimate.
  return position * 2000;
}

function processQueue(): void {
  if (queueProcessorRunning) return;
  queueProcessorRunning = true;

  const tick = async () => {
    // Prune old timestamps first.
    const now = Date.now();
    const cutoff = now - WINDOW_MS;
    while (requestTimes.length > 0 && requestTimes[0] < cutoff) {
      requestTimes.shift();
    }

    // Drain queue while we have capacity.
    while (requestQueue.length > 0 && getRecentCount() < RATE_LIMIT) {
      const queued = requestQueue.shift();
      if (!queued) continue;

      requestTimes.push(Date.now());

      // Re-attempt the original fetch. We don't have the original body here,
      // so the client must retry. We resolve with a 429 telling them to retry.
      // (Keeping the HTTP connection open for minutes would time out.)
      queued.resolve(
        NextResponse.json(
          {
            error: "Rate limit exceeded — your request is queued.",
            queuePosition: requestQueue.length + 1,
            estimatedWaitSeconds: Math.ceil(estimateWaitMs(requestQueue.length + 1) / 1000),
            retryAfter: Math.ceil(estimateWaitMs(requestQueue.length + 1) / 1000),
            queueId: queued.id,
          },
          { status: 429 }
        )
      );
    }

    if (requestQueue.length > 0) {
      setTimeout(tick, 1000);
    } else {
      queueProcessorRunning = false;
    }
  };

  tick().catch(() => {
    queueProcessorRunning = false;
  });
}

// POST /api/chat — forwards the conversation to NVIDIA and returns the reply.
export async function POST(req: Request) {
  const apiKey = process.env.NVIDIA_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "NVIDIA_API_KEY is not loaded. Check .env.local is in the project root, then restart `npm run dev`." },
      { status: 500 },
    );
  }

  // ---- Rate limit check ----
  const currentCount = getRecentCount();
  if (currentCount >= RATE_LIMIT) {
    const id = Math.random().toString(36).slice(2, 8);
    const position = requestQueue.length + 1;
    const waitMs = estimateWaitMs(position);
    requestQueue.push({ id, receivedAt: Date.now(), resolve: () => {}, reject: () => {} });
    processQueue();
    return NextResponse.json(
      {
        error: "Rate limit exceeded — too many requests.",
        queuePosition: position,
        estimatedWaitSeconds: Math.ceil(waitMs / 1000),
        retryAfter: Math.ceil(waitMs / 1000),
        queueId: id,
        message: "Please wait before sending another message, or retry after the estimated wait time.",
      },
      { status: 429, headers: { "Retry-After": String(Math.ceil(waitMs / 1000)) } }
    );
  }

  // Reserve capacity.
  requestTimes.push(Date.now());

  try {
    const { messages, temperature = 0.3, max_tokens = 400 } = await req.json();

    // Clamp temperature/max_tokens so the model stays factual and concise.
    const temp = Math.min(Math.max(Number(temperature) || 0, 0), 0);
    const tokens = Math.min(Math.max(Number(max_tokens) || 400, 1), 400);

    // ---- Secret API status check ----
    // Send the secret keyword to test if the NVIDIA key is actually working.
    const userText = messages
      ?.filter((m: any) => m.role === "user")
      .map((m: any) => m.content)
      .join(" ")
      .toLowerCase() || "";
    if (userText.includes("ndhdnksidwducsudjfidbuydsv")) {
      const testRes = await fetch(`${BASE}/chat/completions`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({
          model: process.env.NVIDIA_MODEL || DEFAULT_MODEL,
          messages: [{ role: "user", content: "Say exactly: API_OK" }],
          temperature: 0,
          max_tokens: 10,
        }),
        signal: AbortSignal.timeout(15000),
      });
      const working = testRes.ok;
      return NextResponse.json({
        apiKeyLoaded: true,
        apiKeyEndsWith: apiKey.slice(-4),
        model: process.env.NVIDIA_MODEL || DEFAULT_MODEL,
        nvidiaStatus: testRes.status,
        apiWorking: working,
        message: working ? "✅ API key is working." : "❌ API key is NOT working.",
      }, { status: 200 });
    }

    // ---- Off-topic barrier: refuse before calling the model ----
    const lastUserMsg = messages
      ?.filter((m: any) => m.role === "user")
      .map((m: any) => m.content)
      .join(" ") || "";
    if (isOffTopic(lastUserMsg)) {
      return NextResponse.json({
        model: process.env.NVIDIA_MODEL || DEFAULT_MODEL,
        choices: [{ message: { role: "assistant", content: OFF_TOPIC_FALLBACK } }],
      }, { status: 200 });
    }

    const res = await fetch(`${BASE}/chat/completions`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({ model: process.env.NVIDIA_MODEL || DEFAULT_MODEL, messages: [{ role: "system", content: SYSTEM_PROMPT }, ...messages], temperature: temp, max_tokens: tokens, reasoning_budget: 0 }),
      signal: AbortSignal.timeout(25000),
    });
    const data = await res.json().catch(() => ({}));

    // Safety filter: if the model invented a name or title, replace with safe fallback.
    const choice = data?.choices?.[0];
    if (choice?.message?.content && !isSafeReply(choice.message.content)) {
      choice.message.content = SAFE_FALLBACK;
    }

    return NextResponse.json(data, { status: res.status });
  } catch (err) {
    return NextResponse.json({ error: "Could not reach NVIDIA: " + (err instanceof Error ? err.message : String(err)) }, { status: 502 });
  }
}

// GET /api/chat — open http://localhost:3000/api/chat in your browser to check the setup.
// Shows whether the key is loaded, which model is set, and whether NVIDIA accepts the key.
export async function GET() {
  const apiKey = process.env.NVIDIA_API_KEY;
  const model = process.env.NVIDIA_MODEL || DEFAULT_MODEL;
  const out: Record<string, unknown> = {
    keyLoaded: Boolean(apiKey),
    keyEndsWith: apiKey ? apiKey.slice(-4) : null,
    model,
    rateLimit: RATE_LIMIT,
    currentCount: getRecentCount(),
    queueLength: requestQueue.length,
  };
  if (!apiKey) return NextResponse.json({ ...out, problem: "Key not loaded. Check .env.local and restart the dev server." });

  try {
    const test = await fetch(`${BASE}/chat/completions`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({ model, messages: [{ role: "user", content: "Say hi in 3 words." }], max_tokens: 20 }),
      signal: AbortSignal.timeout(20000),
    });
    const body = await test.json().catch(() => ({}));
    out.nvidiaStatus = test.status;
    out.nvidiaReply = test.ok ? body?.choices?.[0]?.message : body;
    if (test.status === 401 || test.status === 403) out.problem = "NVIDIA rejected the key. Make a new one at build.nvidia.com.";
    else if (test.status === 404 || test.status === 400) out.problem = "The model name looks wrong. Copy the exact model ID from build.nvidia.com into NVIDIA_MODEL.";
  } catch (err) {
    out.problem = "Could not reach NVIDIA: " + (err instanceof Error ? err.message : String(err));
  }
  return NextResponse.json(out);
}
