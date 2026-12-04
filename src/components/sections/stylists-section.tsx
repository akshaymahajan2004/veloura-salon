"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, CalendarCheck, Instagram } from "lucide-react";
import type { PublicStylistItem } from "@/types";
import { Reveal } from "@/components/animations/motion-primitives";
import { Badge } from "@/components/ui/badge";

interface StylistsSectionProps {
  stylists: PublicStylistItem[];
}

export function StylistsSection({ stylists }: StylistsSectionProps) {
  return (
    <section id="artists" className="py-24 sm:py-32 border-t border-white/10 bg-[#141418]">
      <div className="editorial-container">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14">
          <Reveal className="space-y-4 max-w-2xl">
            <span className="eyebrow-label block">04 / Our Artists</span>
            <h2 className="display-section text-[#F1EDE5]">
              Hands defined by restraint,
              <br />
              <span className="italic text-[#C6A574]">eye trained for balance.</span>
            </h2>
          </Reveal>

          <Reveal delay={0.1}>
            <Link
              href="/stylists"
              className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-[#F1EDE5] border-b border-white/25 hover:border-[#C87940] pb-1.5 transition-colors"
            >
              <span>View All Artists</span>
              <ArrowUpRight className="h-3.5 w-3.5 text-[#C6A574]" aria-hidden="true" />
            </Link>
          </Reveal>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {stylists.map((stylist, index) => (
            <Reveal key={stylist.id} delay={index * 0.08}>
              <article className="group bg-[#19191E] border border-white/12 hover:border-[#C6A574]/55 transition-colors duration-300 flex flex-col h-full">
                <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#0A0A0C]">
                  <Image
                    src={stylist.portraitUrl || "/images/stylist-arjun.jpg"}
                    alt={`${stylist.name} — ${stylist.role}`}
                    fill
                    sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                    className="object-cover grayscale-[35%] group-hover:grayscale-0 group-hover:scale-[1.03] transition-all duration-700 ease-out"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-[#19191E] via-transparent to-transparent"
                  />

                  {stylist.nextAvailableLabel && (
                    <div className="absolute top-4 left-4">
                      <Badge variant={stylist.isAvailableToday ? "success" : "default"}>
                        <CalendarCheck className="h-3 w-3" aria-hidden="true" />
                        <span>{stylist.nextAvailableLabel}</span>
                      </Badge>
                    </div>
                  )}
                </div>

                <div className="p-6 flex flex-col flex-1 justify-between gap-6">
                  <div className="space-y-3">
                    <div>
                      <h3 className="font-display text-3xl text-[#F1EDE5]">{stylist.name}</h3>
                      <p className="text-xs uppercase tracking-[0.16em] text-[#C6A574] mt-1">
                        {stylist.role}
                      </p>
                    </div>
                    <p className="text-sm text-[#A5A1A0] leading-relaxed line-clamp-3">
                      {stylist.bio}
                    </p>
                    {stylist.specializations.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {stylist.specializations.slice(0, 3).map((spec) => (
                          <span
                            key={spec}
                            className="px-2.5 py-1 text-[10px] uppercase tracking-[0.14em] bg-white/[0.04] border border-white/10 text-[#D5CFC6]"
                          >
                            {spec}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="pt-4 border-t border-white/10 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <Link
                        href={`/stylists/${stylist.slug}`}
                        className="text-xs uppercase tracking-[0.16em] text-[#A5A1A0] hover:text-[#F1EDE5] transition-colors"
                      >
                        Profile
                      </Link>
                      {stylist.instagramUrl && (
                        <a
                          href={stylist.instagramUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`${stylist.name} Instagram`}
                          className="text-[#726E6D] hover:text-[#C6A574] transition-colors"
                        >
                          <Instagram className="h-3.5 w-3.5" />
                        </a>
                      )}
                    </div>
                    <Link
                      href={`/booking?stylist=${stylist.slug}`}
                      className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.16em] font-semibold text-[#C87940] hover:text-[#D88A50] transition-colors"
                    >
                      <span>Book with {stylist.name.split(" ")[0]}</span>
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
