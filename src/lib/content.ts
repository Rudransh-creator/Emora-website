// All copy below is carried over verbatim from _reference/index.html and
// _reference/order.html. Edit here, not in the components.

export const BRAND = {
  name: "Emora",
  tagline: "where feelings find their voice.",
  title: "Emora — The Feelings Board That Speaks When Words Can’t",
  description:
    "Emora is a palm-sized AAC communicator. Six customizable buttons, Wi-Fi to your caregiver, and a voice for feelings that are hard to say.",
  footer: {
    left: "Emora — Assistive Communication Device",
    right: "Designed for feelings that need a voice.",
  },
};

export const CONTACT = {
  email: "emora.co.sg@gmail.com",
  instagram: "emora.co.sg",
  instagramUrl: "https://instagram.com/emora.co.sg",
  phone: "+65 9891 3309",
  whatsapp: "6598913309",
  whatsappMessageUrl:
    "https://wa.me/6598913309?text=Hi%20Emora%2C%20I%20would%20like%20to%20learn%20more%20about%20the%20communication%20board.",
  whatsappCallUrl: "https://wa.me/6598913309",
};

export const NAV_LINKS = [
  { id: "buttons", label: "The Buttons" },
  { id: "how-it-works", label: "How It Works" },
  { id: "mission", label: "Mission" },
  { id: "specs", label: "Specs" },
  { id: "team", label: "Team" },
  { id: "contact", label: "Contact" },
] as const;

export const HERO = {
  eyebrow: "EMORA",
  intro:
    "Emora is a pocket-sized AAC communicator with six customizable buttons, a gentle buzzer, and Wi-Fi that delivers your message straight to a caregiver’s phone.",
  title: "A voice for feelings that are hard to say.",
  // Three kinetic milestones (15% / 50% / 85% of the pinned stage).
  headlines: ["FEELINGS WITHOUT WORDS", "SIX BUTTONS. ONE VOICE.", "INSTANT CAREGIVER CONNECTION"],
  tapHint: "Tap a sticker to press it",
  secondaryLink: "Explore the Buttons",
  scrollHint: "Scroll to explore",
};

/*
 * The 8 sticker designs, traced from Emora's "Six customisable emotion
 * buttons" artwork (public/stickers/<key>.png). Six ship on the board by
 * default; the other two are options on the order page.
 * The pairing of messages to faces is editable here.
 */
export type StickerKey = "help" | "break" | "overwhelmed" | "hungry" | "okay" | "leave" | "dizzy" | "toilet";

export const STICKERS: Record<StickerKey, { label: string; face: string; tint: string }> = {
  help: { label: "I need help", face: "Sad face", tint: "#f7c9c9" },
  break: { label: "I need a break", face: "Sleepy face", tint: "#cbddf7" },
  overwhelmed: { label: "I'm overwhelmed", face: "Squeezed-eyes face", tint: "#fbddb5" },
  hungry: { label: "I'm hungry", face: "Tongue-out face", tint: "#c9e8d2" },
  okay: { label: "I'm okay", face: "Smiling face", tint: "#f6e6a9" },
  leave: { label: "I want to leave", face: "Frowning face", tint: "#dcd0f5" },
  dizzy: { label: "I feel dizzy", face: "Spiral-eyes face", tint: "#f5cfe3" },
  toilet: { label: "I need the toilet", face: "Toilet", tint: "#d3e6ec" },
};

export const stickerSrc = (key: StickerKey) => `/stickers/${key}.png`;

export type FeelingButton = {
  id: string; // PCB pin, D1–D6
  t: string; // spoken message
  e: string; // emoji fallback (plain-text messages)
  c: string; // signal colour from the reference
  sticker: StickerKey;
};

// The six default caps on the board (index.html → buttons section + 3D model).
export const BUTTONS: FeelingButton[] = [
  { id: "D1", t: "I need help", e: "✋", c: "#e5484d", sticker: "help" },
  { id: "D2", t: "I need a break", e: "⏸️", c: "#3b82f6", sticker: "break" },
  { id: "D3", t: "I'm overwhelmed", e: "😵", c: "#f59e0b", sticker: "overwhelmed" },
  { id: "D4", t: "I'm hungry", e: "🍎", c: "#22a55b", sticker: "hungry" },
  { id: "D5", t: "I'm okay", e: "👍", c: "#eab308", sticker: "okay" },
  { id: "D6", t: "I want to leave", e: "🚪", c: "#8b5cf6", sticker: "leave" },
];

export const PROBLEM = {
  title: "Not every feeling finds words.",
  body: "For someone who can’t easily speak, a simple need—“I’m hungry,” “I need a break,” “I want to leave”—can be impossible to express. Emora turns a button press into a clear message that reaches the people who care.",
  features: [
    {
      icon: "zap",
      title: "Instant",
      text: "Press a button. The message arrives in under a second.",
    },
    {
      icon: "wifi",
      title: "Wi-Fi Connected",
      text: "Sends alerts to a caregiver’s phone through your home network.",
    },
    {
      icon: "bell",
      title: "Gentle Feedback",
      text: "A soft buzzer confirms the message was sent—no screen needed.",
    },
  ],
} as const;

export const BUTTONS_SECTION = {
  kicker: "Six buttons. Six feelings.",
  title: "Customize what each button means.",
  lead: "Tap a button below to see its sticker and message.",
  hint: "Tap a button",
  customTitle: "Fully customizable in the caregiver app",
  customBody:
    "Every button’s meaning, emoji, and color can be renamed to match the user’s unique needs. Set it once, and it lives on the device.",
  chips: ["Rename meanings", "Change colors", "Swap emojis", "Reorder buttons"],
};

export const JOURNEY = {
  kicker: "The journey of a press",
  title: "From fingertip to caregiver, in seconds.",
  lead: "One press. Four steps. Instant connection.",
  steps: [
    {
      title: "Child presses a button",
      text: "The child selects one of six physical buttons on the Feelings Board. A tactile switch under the cap registers the press instantly — no screen, no app, just a button.",
    },
    {
      title: "ESP32 processes the input",
      text: "The Seeed XIAO ESP32-S3 microcontroller on the PCB reads which button was pressed and prepares the corresponding message for transmission.",
    },
    {
      title: "Wireless transmission",
      text: "The device sends the message over Wi-Fi to your home network. The alert reaches the cloud backend within seconds, timestamped and ready for the caregiver.",
    },
    {
      title: "Caregiver receives notification",
      text: "The message appears on the caregiver's phone app in real time — complete with the button pressed, device serial, and acknowledge status.",
    },
  ],
  note: {
    title: "Real-time, no refresh needed",
    text: "The dashboard uses a live connection, so the moment a button is pressed, the alert appears on the caregiver's screen — complete with acknowledge status.",
  },
};

export const MISSION = {
  kicker: "Our Heart",
  title: "Mission.",
  body: "Emora exists so no feeling goes unheard. We build simple, dignified ways for every voice — spoken or not — to reach the people who care most.",
  valuesTitle: "Core Values — E M O R A",
  values: [
    { letter: "E", name: "Empathy", text: "Feelings heard without words." },
    { letter: "M", name: "Mindful", text: "Space to share at your pace." },
    { letter: "O", name: "Open", text: "Every emotion has a voice." },
    { letter: "R", name: "Respect", text: "Listening, never assuming." },
    { letter: "A", name: "Accessible", text: "Communication for everyone." },
  ],
};

export const INSIDE = {
  kicker: "Engineering beauty",
  title: "What’s inside the shell.",
  presets: { exploded: "Exploded View", wiring: "PCB & Wiring", reset: "Reset View" },
  inspect: "Inspect",
  photoCaption: "The real board: XIAO ESP32-S3, six switches (SW1–SW6), the KLJ-1230 buzzer and the 2.4 GHz antenna in the printed shell.",
  wireTitle: "Wire color key",
  wires: [
    { swatch: "#e5484d", label: "Button signals → ESP32 D1–D6" },
    { swatch: "#111111", label: "Ground" },
    { swatch: "#dd2222", label: "Battery +" },
    { swatch: "#f97316", label: "Buzzer signal → D7 (GPIO44)" },
  ],
  wireNote:
    "The PCB carries the copper traces; the colored leads show the same connections as prototype jumper wires. The Li-Po battery connects through a JST connector to the ESP32's battery pads.",
  componentsTitle: "Key components",
  components: [
    { icon: "cpu", name: "Seeed XIAO ESP32-S3", text: "Wi-Fi + BLE, Li-Po charger, USB-C, 11 GPIO" },
    { icon: "battery", name: "Li-Po Battery", text: "3.7 V, 500 mAh, protected pouch cell" },
    { icon: "toggle", name: "Tactile Switches ×6", text: "6 × 6 × 3.5 mm momentary switches" },
    { icon: "speaker", name: "Passive Piezo Buzzer", text: "Ø12 mm, driven by PWM tone from D7" },
    { icon: "antenna", name: "Wi-Fi / BLE Antenna", text: "20 × 3 mm adhesive FPC on u.FL cable" },
  ],
  dims: { title: "Palm-sized dimensions", sub: "76 × 43 mm PCB", value: "76 mm", label: "Width" },
};

export const APP = {
  kicker: "Caregiver dashboard",
  title: "See every feeling arrive live.",
  phone: {
    home: "Emora Home",
    online: "1 device online",
    stats: [
      { label: "Unacknowledged", value: "3" },
      { label: "Today", value: "14" },
    ],
    note: "✨ New alerts appear instantly. No refresh needed.",
    caption: "iPhone-style preview",
  },
  listTitle: "Real-time alerts that feel personal.",
  device: "Emora-001",
  list: [
    { sticker: "help", t: "I need help", button: "D1", time: "2:14 PM" },
    { sticker: "break", t: "I need a break", button: "D2", time: "1:58 PM" },
    { sticker: "overwhelmed", t: "I'm overwhelmed", button: "D3", time: "1:12 PM" },
  ] as { sticker: StickerKey; t: string; button: string; time: string }[],
  // Rotating demo feed inside the phone mockup (one new alert every 4 s).
  feed: [
    { sticker: "help", t: "I need help", time: "2:14 PM" },
    { sticker: "break", t: "I need a break", time: "1:58 PM" },
    { sticker: "overwhelmed", t: "I'm overwhelmed", time: "1:12 PM" },
    { sticker: "hungry", t: "I'm hungry", time: "12:45 PM" },
    { sticker: "okay", t: "I'm okay", time: "12:10 PM" },
  ] as { sticker: StickerKey; t: string; time: string }[],
  acknowledge: "Acknowledge",
};

export const SPECS = {
  kicker: "Technical details",
  title: "Built to last, simple to use.",
  items: [
    { value: "76 × 43 mm", label: "Palm-sized PCB" },
    { value: "6 buttons", label: "Fully customizable" },
    { value: "500 mAh", label: "Li-Po battery" },
    { value: "ESP32-S3", label: "Wi-Fi + BLE microcontroller" },
    { value: "USB-C", label: "Charge & program" },
    { value: "Real-time", label: "Supabase-powered alerts" },
  ],
};

export const CONTACT_SECTION = {
  title: "Contact Emora.",
  lead: "Have questions about Emora? Reach out through any channel below.",
  waMessage: "Message on WhatsApp",
  waCall: "Call on WhatsApp",
};

// Closing call to action reuses the order page's own heading copy.
export const ORDER_CTA = {
  title: "Order the Feelings Board",
  text: "Collect it at GIIS Smart Campus, then pay with PayNow.",
  button: "Order Now",
};

export const TEAM = [
  { name: "Rudransh Arora", title: "CTO of Emora", role: "Head of Technology" },
  { name: "Pranav Ramnath", title: "CEO of Emora", role: "President" },
  { name: "Inesh Ihom Saifullah", title: "CFO of Emora", role: "Head of Finance" },
  { name: "Harshadha Ganapathiraman", title: "CMO of Emora", role: "Head of Marketing" },
  { name: "Ponmanikandan Ponraj", title: "CPO of Emora", role: "Head of Productions" },
  { name: "Purvi Gupta", title: "COO of Emora", role: "Head of Personal Relations" },
] as const;
