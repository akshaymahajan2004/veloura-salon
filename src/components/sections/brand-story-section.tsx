"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { ImageReveal, Reveal } from "@/components/animations/motion-primitives";

interface BrandStorySectionProps {
  salonName: string;
}

export function BrandStorySection({ salonName }: BrandStorySectionProps) {
  return (
    <section id="story" className="py-24 sm:py-32 border-t border-white/10 bg-[#0A0A0C]">
      <div className="editorial-container">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          <div className="lg:col-span-6">
            <ImageReveal className="relative aspect-[4/5] w-full overflow-hidden border border-white/12 bg-[#141418]">
              <Image
                src="/images/brand-craft.jpg"
                alt={`Master scissor detailing at ${salonName}`}
                fill
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[#0A0A0C]/60 via-transparent to-transparent"
              />
              <div className="absolute bottom-5 left-5 right-5 flex items-center justify-between text-[11px] uppercase tracking-[0.2em] text-[#F1EDE5]/85">
                <span>Editorial Craft</span>
                <span className="text-[#C6A574]">01 / Philosophy</span>
              </div>
            </ImageReveal>
          </div>

          <div className="lg:col-span-6 space-y-8 lg:pl-6">
            <Reveal>
              <span className="eyebrow-label block mb-4">The Studio</span>
              <h2 className="display-section text-[#F1EDE5]">
                More than a haircut.
                <br />
                <span className="italic text-[#C6A574]">A ritual of confidence.</span>
              </h2>
            </Reveal>

            <Reveal delay={0.1}>
              <p className="text-base sm:text-lg text-[#A5A1A0] leading-relaxed">
                {salonName} was designed around unhurried precision. Every appointment begins with
                an honest structural consultation—studying natural texture, growth direction, and
                how your look settles weeks after you leave the chair.
              </p>
            </Reveal>

            <Reveal delay={0.18}>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-4 border-t border-white/10">
                <div>
                  <h3 className="text-xs uppercase tracking-[0.18em] text-[#F1EDE5] mb-2">
                    Personal Attention
                  </h3>
                  <p className="text-sm text-[#A5A1A0] leading-relaxed">
                    Protected time buffers between every session ensure your artist never rushes
                    a finish.
                  </p>
                </div>
                <div>
                  <h3 className="text-xs uppercase tracking-[0.18em] text-[#F1EDE5] mb-2">
                    Botanical Formulations
                  </h3>
                  <p className="text-sm text-[#A5A1A0] leading-relaxed">
                    Small-batch cleansers, ammonia-free glazes, and soothing essential-oil compresses.
                  </p>
                </div>
              </div>
            </Reveal>

            <Reveal delay={0.24}>
              <div className="pt-2">
                <Link
                  href="/stylists"
                  className="inline-flex items-center gap-2.5 text-xs uppercase tracking-[0.18em] text-[#F1EDE5] border-b border-[#C87940] pb-1.5 hover:text-[#C87940] transition-colors"
                >
                  <span>Meet the Artists</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </Reveal>
          </div>
        </div>
      </div>
    </section>
  );
}
