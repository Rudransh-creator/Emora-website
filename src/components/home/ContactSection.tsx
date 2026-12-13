"use client";

import Image from "next/image";
import { AtSign, Camera, Mail, Phone } from "lucide-react";
import { BRAND, CONTACT, CONTACT_SECTION, ORDER_CTA } from "@/lib/content";
import { Section, Tile } from "@/components/ui/Section";
import { MagneticButton } from "@/components/ui/MagneticButton";

const cardBase = "glass-tile flex flex-col justify-between gap-10 rounded-3xl p-7 md:p-8";

export function ContactSection() {
  return (
    <Section id="contact" title={CONTACT_SECTION.title} lead={CONTACT_SECTION.lead}>
      <div className="grid gap-4 md:grid-cols-3">
        <a href={`mailto:${CONTACT.email}`} className={`${cardBase} glow-ring`}>
          <Mail size={22} strokeWidth={1.75} className="text-accent" aria-hidden="true" />
          <span>
            <span className="block font-display text-xl font-semibold">Email</span>
            <span className="mt-1 block break-all text-ash underline decoration-white/20 underline-offset-4">{CONTACT.email}</span>
          </span>
        </a>
        <a href={CONTACT.instagramUrl} target="_blank" rel="noopener" className={`${cardBase} glow-ring`}>
          <Camera size={22} strokeWidth={1.75} className="text-accent" aria-hidden="true" />
          <span>
            <span className="block font-display text-xl font-semibold">Instagram</span>
            <span className="mt-1 inline-flex items-center gap-1 text-ash underline decoration-white/20 underline-offset-4">
              <AtSign size={14} aria-hidden="true" />
              {CONTACT.instagram}
            </span>
          </span>
        </a>
        <div className={cardBase}>
          <Phone size={22} strokeWidth={1.75} className="text-accent" aria-hidden="true" />
          <span>
            <span className="block font-display text-xl font-semibold">Phone</span>
            <span className="mt-1 block tabular-nums text-ash">{CONTACT.phone}</span>
          </span>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap gap-3">
        <MagneticButton href={CONTACT.whatsappMessageUrl} external variant="ghost">
          {CONTACT_SECTION.waMessage}
        </MagneticButton>
        <MagneticButton href={CONTACT.whatsappCallUrl} external variant="ghost">
          {CONTACT_SECTION.waCall}
        </MagneticButton>
      </div>

      {/* Closing call to action: the only place the accent is allowed to bloom. */}
      <Tile size="feature" className="mt-20 grid gap-10 p-8 md:mt-28 md:p-14 lg:grid-cols-12 lg:items-end">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-40 -top-40 -z-10 size-[520px] rounded-full bg-accent/15 blur-[120px]"
        />
        <h2
          data-reveal
          className="font-display text-5xl font-bold leading-[0.92] tracking-[-0.035em] font-stretch-[90%] md:text-8xl lg:col-span-8"
        >
          {ORDER_CTA.title}
        </h2>
        <div className="lg:col-span-4">
          <p data-reveal className="mb-8 text-lg text-ash">
            {ORDER_CTA.text}
          </p>
          <MagneticButton href="/order" size="lg">
            {ORDER_CTA.button}
          </MagneticButton>
        </div>
      </Tile>
    </Section>
  );
}

export function Footer() {
  return (
    <footer className="mx-auto flex w-full max-w-[1400px] flex-col gap-8 border-t border-white/10 px-5 py-12 md:flex-row md:items-end md:justify-between md:px-10">
      <Image src="/brand/emora-logo-mono.png" alt={`Emora: ${BRAND.tagline}`} width={613} height={192} className="h-16 w-auto opacity-80" />
      <p className="text-sm text-ash md:text-right">
        {BRAND.footer.left}
        <br />
        {BRAND.footer.right}
      </p>
    </footer>
  );
}
