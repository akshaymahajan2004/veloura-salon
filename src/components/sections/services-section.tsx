"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Clock, Sparkles } from "lucide-react";
import type { PublicServiceItem } from "@/types";
import { formatCurrency, formatDuration } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";
import { Reveal } from "@/components/animations/motion-primitives";
import { Modal } from "@/components/ui/modal";
import { Badge } from "@/components/ui/badge";

interface ServicesSectionProps {
  services: PublicServiceItem[];
  currency: string;
  showAllCategories?: boolean;
}

export function ServicesSection({
  services,
  currency,
  showAllCategories = false,
}: ServicesSectionProps) {
  const categories = React.useMemo(() => {
    const unique = new Map<string, string>();
    for (const s of services) {
      unique.set(s.categorySlug, s.categoryName);
    }
    return [{ slug: "all", name: "All Rituals" }, ...Array.from(unique, ([slug, name]) => ({ slug, name }))];
  }, [services]);

  const [activeCategory, setActiveCategory] = React.useState("all");
  const [selectedService, setSelectedService] = React.useState<PublicServiceItem | null>(null);

  const visibleServices = React.useMemo(() => {
    const filtered =
      activeCategory === "all"
        ? services
        : services.filter((s) => s.categorySlug === activeCategory);
    return showAllCategories ? filtered : filtered.slice(0, 6);
  }, [services, activeCategory, showAllCategories]);

  return (
    <section id="services" className="py-24 sm:py-32 border-t border-white/10 bg-[#141418]">
      <div className="editorial-container">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 mb-12">
          <Reveal className="space-y-4 max-w-2xl">
            <span className="eyebrow-label block">02 / Signature Menu</span>
            <h2 className="display-section text-[#F1EDE5]">
              Tailored grooming rituals,
              <br />
              <span className="italic text-[#C6A574]">executed without haste.</span>
            </h2>
          </Reveal>

          <Reveal delay={0.1} className="flex flex-wrap gap-2">
            {categories.map((cat) => (
              <button
                key={cat.slug}
                type="button"
                onClick={() => setActiveCategory(cat.slug)}
                className={cn(
                  "px-4 py-2 text-[11px] uppercase tracking-[0.16em] border transition-colors cursor-pointer rounded-[2px]",
                  activeCategory === cat.slug
                    ? "bg-[#C87940] text-[#0A0A0C] border-[#C87940] font-semibold"
                    : "bg-transparent text-[#A5A1A0] border-white/15 hover:border-white/35 hover:text-[#F1EDE5]"
                )}
              >
                {cat.name}
              </button>
            ))}
          </Reveal>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {visibleServices.map((service, index) => {
            const effectivePrice =
              service.discountedPriceMinor !== null &&
              service.discountedPriceMinor < service.priceMinor
                ? service.discountedPriceMinor
                : service.priceMinor;

            return (
              <Reveal key={service.id} delay={Math.min(index * 0.06, 0.3)}>
                <article className="group relative flex flex-col h-full bg-[#19191E] border border-white/12 hover:border-[#C6A574]/55 transition-colors duration-300 overflow-hidden">
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#0A0A0C]">
                    <Image
                      src={service.imageUrl || "/images/brand-craft.jpg"}
                      alt={service.name}
                      fill
                      sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                      className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                    />
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-t from-[#19191E] via-[#0A0A0C]/25 to-transparent opacity-85 group-hover:opacity-70 transition-opacity duration-300"
                    />
                    <div className="absolute top-4 left-4 flex items-center gap-2">
                      <Badge variant="champagne">{service.categoryName}</Badge>
                      {service.isFeatured && <Badge variant="copper">Signature</Badge>}
                    </div>
                  </div>

                  <div className="flex flex-col flex-1 p-6 justify-between gap-6">
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-4">
                        <h3 className="font-display text-2xl sm:text-[26px] leading-tight text-[#F1EDE5] group-hover:translate-x-0.5 transition-transform duration-300">
                          {service.name}
                        </h3>
                      </div>

                      <p className="text-sm text-[#A5A1A0] leading-relaxed line-clamp-3">
                        {service.description}
                      </p>
                    </div>

                    <div className="space-y-4 pt-4 border-t border-white/10">
                      <div className="flex items-center justify-between text-sm">
                        <span className="inline-flex items-center gap-1.5 text-[#A5A1A0]">
                          <Clock className="h-3.5 w-3.5 text-[#C6A574]" aria-hidden="true" />
                          {formatDuration(service.durationMinutes)}
                        </span>
                        <div className="flex items-baseline gap-2">
                          {service.discountedPriceMinor !== null &&
                            service.discountedPriceMinor < service.priceMinor && (
                              <span className="text-xs text-[#726E6D] line-through">
                                {formatCurrency(service.priceMinor, currency)}
                              </span>
                            )}
                          <span className="font-medium text-[#F1EDE5]">
                            {formatCurrency(effectivePrice, currency)}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-3">
                        <button
                          type="button"
                          onClick={() => setSelectedService(service)}
                          className="text-xs uppercase tracking-[0.16em] text-[#A5A1A0] hover:text-[#F1EDE5] transition-colors cursor-pointer"
                        >
                          View Details
                        </button>
                        {service.bookingEnabled && (
                          <Link
                            href={`/booking?service=${service.slug}`}
                            className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.16em] font-semibold text-[#C87940] hover:text-[#D88A50] transition-colors"
                          >
                            <span>Book Ritual</span>
                            <ArrowUpRight
                              className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                              aria-hidden="true"
                            />
                          </Link>
                        )}
                      </div>
                    </div>
                  </div>
                </article>
              </Reveal>
            );
          })}
        </div>

        {!showAllCategories && services.length > 0 && (
          <div className="mt-12 flex justify-center">
            <Link
              href="/services"
              className="inline-flex items-center gap-2.5 border border-white/20 hover:border-[#C87940] px-7 py-3.5 text-xs uppercase tracking-[0.18em] text-[#F1EDE5] transition-colors"
            >
              <span>Explore Full Service Menu</span>
              <ArrowUpRight className="h-3.5 w-3.5 text-[#C6A574]" aria-hidden="true" />
            </Link>
          </div>
        )}
      </div>

      <Modal
        open={Boolean(selectedService)}
        onClose={() => setSelectedService(null)}
        title={selectedService?.name}
        description={selectedService?.categoryName}
      >
        {selectedService && (
          <div className="space-y-6">
            <p className="text-sm sm:text-base text-[#A5A1A0] leading-relaxed">
              {selectedService.description}
            </p>

            <div className="grid grid-cols-2 gap-4 p-4 bg-[#19191E] border border-white/10">
              <div>
                <span className="block text-[11px] uppercase tracking-[0.16em] text-[#A5A1A0]">
                  Session Duration
                </span>
                <span className="mt-1 block text-base text-[#F1EDE5]">
                  {formatDuration(selectedService.durationMinutes)}
                </span>
              </div>
              <div>
                <span className="block text-[11px] uppercase tracking-[0.16em] text-[#A5A1A0]">
                  Investment
                </span>
                <span className="mt-1 block text-base text-[#F1EDE5]">
                  {formatCurrency(
                    selectedService.discountedPriceMinor ?? selectedService.priceMinor,
                    currency
                  )}
                </span>
              </div>
            </div>

            {selectedService.inclusions.length > 0 && (
              <div>
                <h4 className="text-xs uppercase tracking-[0.18em] text-[#C6A574] mb-3">
                  What Is Included
                </h4>
                <ul className="space-y-2">
                  {selectedService.inclusions.map((inc) => (
                    <li key={inc} className="flex items-start gap-2.5 text-sm text-[#F1EDE5]">
                      <Sparkles
                        className="h-4 w-4 text-[#C87940] shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <span>{inc}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-white/10">
              <Link
                href={`/services/${selectedService.slug}`}
                className="text-xs uppercase tracking-[0.16em] text-[#A5A1A0] hover:text-[#F1EDE5]"
              >
                Open Full Page
              </Link>
              {selectedService.bookingEnabled && (
                <Link
                  href={`/booking?service=${selectedService.slug}`}
                  className="inline-flex items-center gap-2 bg-[#C87940] hover:bg-[#D88A50] text-[#0A0A0C] px-6 py-3 text-xs uppercase tracking-[0.16em] font-semibold rounded-[2px]"
                >
                  <span>Book This Service</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              )}
            </div>
          </div>
        )}
      </Modal>
    </section>
  );
}
