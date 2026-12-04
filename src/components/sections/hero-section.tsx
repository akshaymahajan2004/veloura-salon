"use client";

import Link from "next/link";
import Image from "next/image";
import { motion, useReducedMotion } from "motion/react";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import { EDITORIAL_EASE, MaskTextLine } from "@/components/animations/motion-primitives";

interface HeroSectionProps {
  salonName: string;
  tagline: string;
}

export function HeroSection({ salonName, tagline }: HeroSectionProps) {
  const shouldReduce = useReducedMotion();

  return (
    <section className="relative min-h-[92vh] lg:min-h-screen flex items-end pb-16 sm:pb-24 pt-28 overflow-hidden bg-[#0A0A0C]">
      {/* Full-bleed studio backdrop */}
      <motion.div
        initial={shouldReduce ? false : { scale: 1.07, opacity: 0.7 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 1.4, ease: EDITORIAL_EASE }}
        className="absolute inset-0 z-0"
      >
        <Image
          src="/images/hero-studio.jpg"
          alt={`${salonName} luxury hair and grooming studio interior`}
          fill
          priority
          sizes="100vw"
          className="object-cover object-center"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#0A0A0C] via-[#0A0A0C]/65 to-[#0A0A0C]/40"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#0A0A0C]/85 via-[#0A0A0C]/35 to-transparent"
        />
      </motion.div>

      <div className="editorial-container relative z-10">
        <div className="max-w-4xl space-y-7">
          <motion.div
            initial={shouldReduce ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1, ease: EDITORIAL_EASE }}
            className="flex items-center gap-4"
          >
            <motion.span
              initial={shouldReduce ? false : { scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: 0.8, delay: 0.2, ease: EDITORIAL_EASE }}
              className="h-[1px] w-10 bg-[#C87940] origin-left"
            />
            <span className="eyebrow-label">{salonName} — Bespoke Grooming Atelier</span>
          </motion.div>

          <h1 className="display-hero text-[#F1EDE5]">
            <MaskTextLine delay={0.18}>YOUR STYLE.</MaskTextLine>
            <MaskTextLine delay={0.3} className="italic text-[#E8DFD1]">
              YOUR STATEMENT.
            </MaskTextLine>
          </h1>

          <motion.p
            initial={shouldReduce ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.44, ease: EDITORIAL_EASE }}
            className="text-base sm:text-lg text-[#D5CFC6] max-w-xl leading-relaxed font-light"
          >
            {tagline}
          </motion.p>

          <motion.div
            initial={shouldReduce ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.56, ease: EDITORIAL_EASE }}
            className="flex flex-wrap items-center gap-4 pt-2"
          >
            <Link
              href="/booking"
              className="inline-flex items-center gap-3 bg-[#C87940] hover:bg-[#D88A50] text-[#0A0A0C] px-7 py-4 text-xs uppercase tracking-[0.18em] font-semibold rounded-[2px] transition-all duration-200"
            >
              <span>Book Your Appointment</span>
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>

            <a
              href="#story"
              className="inline-flex items-center gap-2.5 border border-white/25 bg-[#0A0A0C]/45 backdrop-blur-sm hover:border-[#C6A574] text-[#F1EDE5] px-7 py-4 text-xs uppercase tracking-[0.18em] font-medium rounded-[2px] transition-colors duration-200"
            >
              <span>Discover Our Craft</span>
            </a>
          </motion.div>
        </div>

        <motion.a
          href="#story"
          aria-label="Scroll to studio story"
          initial={shouldReduce ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.85, duration: 0.7 }}
          className="hidden md:inline-flex items-center gap-3 absolute right-6 lg:right-14 bottom-2 text-[11px] uppercase tracking-[0.22em] text-[#A5A1A0] hover:text-[#F1EDE5] transition-colors"
        >
          <span>Scroll</span>
          <motion.span
            animate={shouldReduce ? undefined : { y: [0, 5, 0] }}
            transition={{ repeat: Infinity, duration: 2.2, ease: "easeInOut" }}
          >
            <ArrowDown className="h-3.5 w-3.5 text-[#C87940]" aria-hidden="true" />
          </motion.span>
        </motion.a>
      </div>
    </section>
  );
}
