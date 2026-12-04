"use client";

import * as React from "react";
import Image from "next/image";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import { EDITORIAL_EASE, Reveal } from "@/components/animations/motion-primitives";
import { cn } from "@/lib/utils/cn";

interface Pillar {
  id: string;
  index: string;
  title: string;
  summary: string;
  detail: string;
  imageUrl: string;
  imageAlt: string;
}

const PILLARS: Pillar[] = [
  {
    id: "professionals",
    index: "01",
    title: "Master Craftspeople",
    summary: "Specialists trained in bone-structure tailoring and natural grow-out geometry.",
    detail:
      "Every artist at our studio holds dedicated training in scissor-over-comb architecture, dry-cut balance, and bespoke colour formulation rather than rushed assembly-line templates.",
    imageUrl: "/images/stylist-arjun.jpg",
    imageAlt: "Master creative director in tailored dark studio lighting",
  },
  {
    id: "formulations",
    index: "02",
    title: "Apothecary Formulations",
    summary: "Botanical oils, bond builders, and ammonia-free tonal glazes.",
    detail:
      "We curate high-integrity botanical cleansers, cold-pressed cedar and argan serums, and bond-protecting colour chemistry chosen for scalp calm and lasting shine.",
    imageUrl: "/images/gallery-apothecary.jpg",
    imageAlt: "Amber apothecary serum bottles and straight razor on slate",
  },
  {
    id: "consultation",
    index: "03",
    title: "Personalised Consultation",
    summary: "Dedicated pre-cut dialogue before scissors ever touch hair.",
    detail:
      "Each appointment opens with an unhurried assessment of hair density, cowlicks, daily styling habits, and maintenance cadence so your silhouette looks effortless weeks later.",
    imageUrl: "/images/brand-craft.jpg",
    imageAlt: "Precision consultation and hand-shearing craft",
  },
  {
    id: "hygiene",
    index: "04",
    title: "Sanctuary Hygiene & Calm",
    summary: "Hospital-grade instrument sterilisation and uncrowded suite spacing.",
    detail:
      "Between appointments, stations are reset with fresh steamed linens, UV-sanitised tools, and quiet acoustic separation so your visit feels restorative.",
    imageUrl: "/images/service-beard.jpg",
    imageAlt: "Steaming charcoal hot towel and serene grooming station",
  },
  {
    id: "detail",
    index: "05",
    title: "Architectural Detail",
    summary: "Finished under natural-spectrum studio lighting from every angle.",
    detail:
      "Every perimeter taper, beard line, and tonal blend is cross-checked dry so weight distribution stays crisp even without heavy styling products.",
    imageUrl: "/images/service-color.jpg",
    imageAlt: "Luminous dimensional hair colour finish under studio lighting",
  },
];

export function WhyChooseSection() {
  const [activeId, setActiveId] = React.useState(PILLARS[0].id);
  const shouldReduce = useReducedMotion();
  const activePillar = PILLARS.find((p) => p.id === activeId) ?? PILLARS[0];

  return (
    <section className="py-24 sm:py-32 border-t border-white/10 bg-[#0A0A0C]">
      <div className="editorial-container">
        <Reveal className="mb-14 max-w-2xl space-y-4">
          <span className="eyebrow-label block">03 / The Standard</span>
          <h2 className="display-section text-[#F1EDE5]">
            Built around quiet discipline,
            <br />
            <span className="italic text-[#C6A574]">felt in every detail.</span>
          </h2>
        </Reveal>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          <div
            role="tablist"
            aria-label="Studio Craft Pillars"
            className="lg:col-span-6 divide-y divide-white/10 border-y border-white/10"
          >
            {PILLARS.map((pillar) => {
              const isSelected = pillar.id === activeId;
              return (
                <button
                  key={pillar.id}
                  type="button"
                  role="tab"
                  id={`tab-${pillar.id}`}
                  aria-selected={isSelected}
                  aria-controls={`panel-${pillar.id}`}
                  onClick={() => setActiveId(pillar.id)}
                  className={cn(
                    "w-full text-left py-6 px-3 transition-colors duration-200 cursor-pointer flex items-start gap-5",
                    isSelected ? "bg-white/[0.03]" : "hover:bg-white/[0.015]"
                  )}
                >
                  <span
                    className={cn(
                      "text-xs tracking-[0.2em] pt-1.5 font-mono transition-colors",
                      isSelected ? "text-[#C87940]" : "text-[#726E6D]"
                    )}
                  >
                    {pillar.index}
                  </span>
                  <div className="space-y-1.5 flex-1">
                    <h3
                      className={cn(
                        "font-display text-2xl sm:text-[28px] transition-colors",
                        isSelected ? "text-[#F1EDE5]" : "text-[#A5A1A0]"
                      )}
                    >
                      {pillar.title}
                    </h3>
                    <p className="text-sm text-[#A5A1A0] leading-relaxed">{pillar.summary}</p>
                    {isSelected && (
                      <motion.p
                        initial={shouldReduce ? false : { opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        transition={{ duration: 0.3, ease: EDITORIAL_EASE }}
                        className="pt-2 text-sm text-[#D8D2C8] leading-relaxed"
                      >
                        {pillar.detail}
                      </motion.p>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          <div
            id={`panel-${activePillar.id}`}
            role="tabpanel"
            aria-labelledby={`tab-${activePillar.id}`}
            className="lg:col-span-6 lg:sticky lg:top-28"
          >
            <div className="relative aspect-[4/5] w-full overflow-hidden border border-white/12 bg-[#141418]">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activePillar.id}
                  initial={shouldReduce ? { opacity: 1 } : { opacity: 0, scale: 1.03 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={shouldReduce ? { opacity: 0 } : { opacity: 0 }}
                  transition={{ duration: 0.45, ease: EDITORIAL_EASE }}
                  className="absolute inset-0"
                >
                  <Image
                    src={activePillar.imageUrl}
                    alt={activePillar.imageAlt}
                    fill
                    sizes="(max-width: 1024px) 100vw, 48vw"
                    className="object-cover"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-[#0A0A0C]/75 via-transparent to-transparent"
                  />
                  <div className="absolute bottom-6 left-6 right-6 flex items-end justify-between gap-4">
                    <div>
                      <span className="eyebrow-label block mb-1">{activePillar.index} / Focus</span>
                      <p className="font-display text-2xl text-[#F1EDE5]">{activePillar.title}</p>
                    </div>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
