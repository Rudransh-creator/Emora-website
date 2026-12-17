// Ordering logic ported from _reference/order.html.
import { STICKERS, type StickerKey } from "./content";

/* =====================================================================
   SHOP SETTINGS
   Price, PayNow proxy and the static QR below come from the bank-issued
   PayNow QR (public/images/paynow-qr.png), decoded:
     proxy  MOBILE +65 9232 5212   amount  S$34.99 (not editable)
     ref    "Emora Product Purchase"   expires 2027-01-24
   If priceSGD or paynowValue is emptied, the page shows "Online ordering
   opens soon" and payment switches off, as in the reference.
   ===================================================================== */
export const CONFIG = {
  productName: "Emora Feelings Board",
  priceSGD: 34.99 as number | null, // unit price in SGD
  shippingSGD: 0, // flat delivery fee in SGD (0 = free; pick-up only)
  paynowType: "MOBILE" as "UEN" | "MOBILE",
  paynowValue: "+6592325212" as string | null, // proxy encoded in generated QRs
  paynowDisplay: "+65 9232 5212",
  paynowCopy: "92325212", // what "Copy number" puts on the clipboard
  merchantName: "Emora", // shown in the bank app (max 25 characters)
  whatsapp: "6598913309",
  email: "emora.co.sg@gmail.com",
  /** The bank-issued QR. Used when the order total equals its fixed amount. */
  staticQr: {
    src: "/images/paynow-qr.png",
    amount: 34.99,
    reference: "Emora Product Purchase",
    expires: "2027-01-24",
  },
};

export type ShopConfig = typeof CONFIG;

export function resolveConfig(): { config: ShopConfig; configured: boolean } {
  const config: ShopConfig = { ...CONFIG };
  const configured = typeof config.priceSGD === "number" && config.priceSGD > 0 && !!config.paynowValue;
  return { config, configured };
}

/** True when the bank's fixed-amount QR is valid for this exact total today. */
export function staticQrFits(total: number, todayISO: string, config: ShopConfig) {
  const q = config.staticQr;
  return !!q && Math.abs(total - q.amount) < 0.005 && todayISO <= q.expires;
}

export const STORAGE_KEY = "emora_order_v1";
export const MAX_QTY = 20;

/* ---------- the 8 button designs: Emora's sticker set ---------- */
const OPTION_ORDER: StickerKey[] = ["help", "break", "overwhelmed", "hungry", "okay", "leave", "dizzy", "toilet"];
export const BUTTON_OPTIONS = OPTION_ORDER.map((key) => ({ t: STICKERS[key].label, sticker: key, tint: STICKERS[key].tint }));

export const normalizeLabel = (v: string) => v.trim().toLowerCase().replace(/[‘’]/g, "'");

export const money = (n: number) => "S$" + n.toFixed(2);

/* ---------- PayNow / SGQR payload (EMVCo merchant-presented) ---------- */
function tlv(id: string, val: string) {
  let l = String(val.length);
  if (l.length < 2) l = "0" + l;
  return id + l + val;
}

export function crc16(str: string) {
  let crc = 0xffff;
  for (let i = 0; i < str.length; i++) {
    crc ^= str.charCodeAt(i) << 8;
    for (let b = 0; b < 8; b++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
  }
  let h = crc.toString(16).toUpperCase();
  while (h.length < 4) h = "0" + h;
  return h;
}

export function paynowPayload(opts: { type: "UEN" | "MOBILE"; value: string; amount: number; name: string; ref: string }) {
  const acct = tlv("00", "SG.PAYNOW") + tlv("01", opts.type === "MOBILE" ? "0" : "2") + tlv("02", opts.value) + tlv("03", "0");
  const s =
    tlv("00", "01") +
    tlv("01", "12") +
    tlv("26", acct) +
    tlv("52", "0000") +
    tlv("53", "702") +
    tlv("54", opts.amount.toFixed(2)) +
    tlv("58", "SG") +
    tlv("59", opts.name.slice(0, 25)) +
    tlv("60", "Singapore") +
    tlv("62", tlv("01", opts.ref.slice(0, 25))) +
    "6304";
  return s + crc16(s);
}

export function newRef() {
  const t = Date.now().toString(36).toUpperCase().slice(-5);
  const r = Math.random().toString(36).toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 3);
  return "EM" + t + r;
}

/* ---------- state ---------- */
export type OrderForm = { name: string; phone: string; email: string; notes: string };
export type OrderState = {
  qty: number;
  ref: string | null;
  form: OrderForm | null;
  step: 1 | 2 | 3;
  buttons: string[];
};

export const emptyState = (): OrderState => ({ qty: 1, ref: null, form: null, step: 1, buttons: [] });

export function loadState(): OrderState | null {
  try {
    const v = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    if (v && v.ref) {
      // Orders saved before PayNow became the only option carried a `method` field.
      delete v.method;
      return { ...emptyState(), ...v };
    }
  } catch {}
  return null;
}
export function saveState(s: OrderState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
  } catch {}
}
export function clearState() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {}
}

export function totals(qty: number, config: ShopConfig, configured: boolean) {
  const unit = configured ? (config.priceSGD ?? 0) : 0;
  const sub = unit * qty;
  const ship = config.shippingSGD || 0;
  return { unit, sub, ship, total: sub + ship };
}

/* ---------- validation ---------- */
export const RULES: Record<"name" | "phone" | "email", (v: string) => true | string> = {
  name: (v) => v.trim().length >= 2 || "Please enter your name",
  phone: (v) => /^\+?[0-9 ()-]{8,16}$/.test(v.trim()) || "Enter a valid mobile number",
  email: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()) || "Enter a valid email",
};

export function buttonList(buttons: string[]) {
  const o: string[] = [];
  for (let i = 0; i < 6; i++) o.push((buttons[i] || "").trim());
  return o;
}

/* ---------- confirmation message (WhatsApp / email) ---------- */
export function summaryText(s: OrderState, config: ShopConfig, configured: boolean) {
  const f = s.form!;
  const t = totals(s.qty, config, configured);
  return [
    "Hi Emora! I’ve paid for my order.",
    "",
    "Order ref: " + s.ref,
    "Item: " + s.qty + " × " + config.productName,
    "Buttons: " + buttonList(s.buttons).map((v, i) => i + 1 + ") " + (v || "default")).join("  "),
    "Total paid: " + money(t.total) + " via PayNow",
    "",
    "Name: " + f.name,
    "Mobile: " + f.phone,
    "Email: " + f.email,
    "Collection: GIIS Smart Campus, Singapore",
    f.notes ? "Notes: " + f.notes : "",
    "",
    "(Payment screenshot attached)",
  ]
    .filter((x, i, a) => x !== "" || a[i - 1] !== "")
    .join("\n");
}
