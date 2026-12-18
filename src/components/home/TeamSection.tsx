"use client";

import { TEAM } from "@/lib/content";
import { Section, Tile } from "@/components/ui/Section";

export function TeamSection() {
  return (
    <Section id="team" kicker="Leadership" title="The Emora Team" lead="The student team behind Emora.">
      <ul className="grid gap-4 md:grid-cols-3 lg:grid-cols-6">
        {TEAM.map((person) => (
          <Tile key={person.name} size="minor" className="flex h-full flex-col p-6 text-center">
            <h4 data-reveal className="mb-1 font-display text-lg font-semibold">{person.name}</h4>
            <p data-reveal className="text-sm text-accent font-medium">{person.title}</p>
            <p data-reveal data-reveal-delay="0.06" className="mt-1 text-xs text-ash leading-relaxed">
              {person.role}
            </p>
          </Tile>
        ))}
      </ul>
    </Section>
  );
}
