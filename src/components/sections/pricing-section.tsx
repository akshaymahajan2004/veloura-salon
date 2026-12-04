"use client";

import Link from "next/link";
import { ArrowUpRight, Check, Clock } from "lucide-react";
import type { PublicPackageItem, PublicServiceItem } from "@/types";
import { formatCurrency, formatDuration } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";
import { Reveal } from "@/components/animations/motion-primitives";
import { Badge } from "@/components/ui/badge";

interface PricingSectionProps {
  packages: PublicPackageItem[];
  services: PublicServiceItem[];
  currency: string;
}

export function PricingSection({ packages, services, currency }: PricingSectionProps) {
  return (
    <section id="pricing" className="py-24 sm:py-32 border-t border-white/10 bg-[#0A0A0C]">
      <div className="editorial-container space-y-20">
        <div>
          <Reveal className="max-w-2xl space-y-4 mb-14">
            <span className="eyebrow-label block">07 / Packages &amp; Menu</span>
            <h2 className="display-section text-[#F1EDE5]">
              Transparent rates,
              <br />
              <span className="italic text-[#C6A574]">curated studio packages.</span>
            </h2>
          </Reveal>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {packages.map((pkg, idx) => (
              <Reveal key={pkg.id} delay={idx * 0.08}>
                <div
                  className={cn(
                    "h-full flex flex-col justify-between p-8 border transition-colors",
                    pkg.isFeatured
                      ? "bg-[#19191E] border-[#C6A574]/55"
                      : "bg-[#141418] border-white/12 hover:border-white/25"
                  )}
                >
                  <div className="space-y-6">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <span className="eyebrow-label block">{pkg.subtitle}</span>
                        <h3 className="font-display text-3xl text-[#F1EDE5] mt-2">{pkg.name}</h3>
                      </div>
                      {pkg.isFeatured && <Badge variant="copper">Most Chosen</Badge>}
                    </div>

                    <div className="flex items-baseline justify-between pb-6 border-b border-white/10">
                      <span className="font-display text-4xl text-[#F1EDE5]">
                        {formatCurrency(pkg.priceMinor, currency)}
                      </span>
                      <span className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.14em] text-[#A5A1A0]">
                        <Clock className="h-3.5 w-3.5 text-[#C6A574]" aria-hidden="true" />
                        {formatDuration(pkg.durationMinutes)}
                      </span>
                    </div>

                    <ul className="space-y-3">
                      {pkg.inclusions.map((item) => (
                        <li key={item} className="flex items-start gap-3 text-sm text-[#D5CFC6]">
                          <Check
                            className="h-4 w-4 text-[#C87940] shrink-0 mt-0.5"
                            aria-hidden="true"
                          />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="pt-8 mt-8 border-t border-white/10">
                    <Link
                      href={
                        pkg.serviceSlug ? `/booking?service=${pkg.serviceSlug}` : "/booking"
                      }
                      className={cn(
                        "w-full inline-flex items-center justify-center gap-2 py-3.5 text-xs uppercase tracking-[0.18em] font-semibold rounded-[2px] transition-colors",
                        pkg.isFeatured
                          ? "bg-[#C87940] text-[#0A0A0C] hover:bg-[#D88A50]"
                          : "border border-white/20 text-[#F1EDE5] hover:border-[#C87940]"
                      )}
                    >
                      <span>Reserve {pkg.name}</span>
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>

        {/* Individual Service Ledger */}
        {services.length > 0 && (
          <Reveal className="border-t border-white/10 pt-14">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
              <div>
                <span className="eyebrow-label block mb-2">À La Carte</span>
                <h3 className="font-display text-3xl text-[#F1EDE5]">Individual Service Menu</h3>
              </div>
              <Link
                href="/services"
                className="text-xs uppercase tracking-[0.16em] text-[#C6A574] hover:text-[#F1EDE5] transition-colors"
              >
                Full Specifications &rarr;
              </Link>
            </div>

            <div className="divide-y divide-white/10 border-y border-white/10">
              {services.map((service) => {
                const effectivePrice =
                  service.discountedPriceMinor !== null &&
                  service.discountedPriceMinor < service.priceMinor
                    ? service.discountedPriceMinor
                    : service.priceMinor;

                return (
                  <div
                    key={service.id}
                    className="py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-3">
                        <Link
                          href={`/services/${service.slug}`}
                          className="font-display text-2xl text-[#F1EDE5] hover:text-[#C87940] transition-colors"
                        >
                          {service.name}
                        </Link>
                        <span className="text-[11px] uppercase tracking-[0.14em] text-[#726E6D]">
                          {service.categoryName}
                        </span>
                      </div>
                      <p className="text-sm text-[#A5A1A0] max-w-2xl line-clamp-1">
                        {service.description}
                      </p>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-6 shrink-0">
                      <span className="text-xs uppercase tracking-[0.14em] text-[#A5A1A0]">
                        {formatDuration(service.durationMinutes)}
                      </span>
                      <span className="font-medium text-[#F1EDE5] min-w-[76px] text-right">
                        {formatCurrency(effectivePrice, currency)}
                      </span>
                      {service.bookingEnabled && (
                        <Link
                          href={`/booking?service=${service.slug}`}
                          className="px-4 py-2 border border-white/15 hover:border-[#C87940] text-[11px] uppercase tracking-[0.16em] text-[#F1EDE5] transition-colors"
                        >
                          Book
                        </Link>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </Reveal>
        )}
      </div>
    </section>
  );
}
