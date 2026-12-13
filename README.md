# Emora — Next.js site

Dark, editorial rebuild of the Emora reference pages (`_reference/index.html` → `/`, `_reference/order.html` → `/order`).

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # production build (no network needed: fonts are self-hosted)
```

## Things you will want to change

| What | Where |
| --- | --- |
| Accent colour (coral) and sticker pastels | `src/app/globals.css` |
| All page copy, and which sticker goes with which message | `src/lib/content.ts` (`STICKERS`, `BUTTONS`) |
| Price, PayNow number, bank QR | `CONFIG` in `src/lib/order.ts` |
| Chat assistant | `src/app/api/chat/route.ts` calls NVIDIA's API using `NVIDIA_API_KEY` and `NVIDIA_MODEL` from `.env.local` (falls back to built-in answers if the call fails) |

## Payments (PayNow only)

`public/images/paynow-qr.png` is a clean, re-rendered copy of the bank-issued QR (same payload, verified by decoding):
PayNow to mobile **+65 9232 5212**, **S$29.99 fixed (not editable)**, reference "Emora Product Purchase", **expires 24 Jan 2027**.

- 1 board (S$29.99): the page shows that bank QR as-is.
- Any other total, or after the expiry date: the page generates a PayNow QR for the exact total and the order reference, paying the same number.
- If you get a new bank QR, replace the PNG and update `CONFIG.staticQr` (amount, reference, expiry) to match.

## Assets

- `public/stickers/*.png`: the eight circular stickers and the rectangular logo sticker, extracted from `Stickers_Final.pdf` with transparent backgrounds (face strokes redrawn as clean line art where the PDF's face was a low-resolution image). `public/stickers/icons/` holds the faces alone.
- `public/images/emora-product-scene.png` and `emora-product-cutout.png`: the assembled-board photo with the stickers composited onto the six caps (perspective and lighting matched); the cut-out floats in the hero. Clean originals: `emora-photo-*.jpg`.
- Originals of everything you supplied are in `_reference/`.

## Hero video

The hero is a product stage. If you drop a clip at `public/hero-loop.mp4`, it also plays behind the product, scrubbed frame-by-frame with scroll. For smooth scrubbing, encode every frame as a keyframe:

```bash
ffmpeg -i source.mp4 -c:v libx264 -g 1 -crf 22 -preset veryfast -pix_fmt yuv420p -an -movflags +faststart public/hero-loop.mp4
```

## Structure

- `src/components/providers/` — Lenis smooth scroll synced to GSAP's ticker + ScrollTrigger; curtain page transitions.
- `src/components/home/` — hero stage and the bento sections.
- `src/components/three/` — `DeviceModel` (the hardware, modelled from the PCB photos), `EmoraBoard` (tap-a-cap board), `HardwareExplorer` (exploded view with OrbitControls and camera presets).
- `src/components/order/` — order flow (quantity, button picker, details, PayNow SGQR, confirmation).
