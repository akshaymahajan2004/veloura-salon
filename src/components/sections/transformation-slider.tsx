"use client";

import * as React from "react";
import Image from "next/image";
import { MoveHorizontal } from "lucide-react";
import type { PublicTransformationItem } from "@/types";
import { Reveal } from "@/components/animations/motion-primitives";
import { Badge } from "@/components/ui/badge";

interface TransformationSliderProps {
  transformations: PublicTransformationItem[];
}

export function TransformationSlider({ transformations }: TransformationSliderProps) {
  const [activeIndex, setActiveIndex] = React.useState(0);
  const [position, setPosition] = React.useState(52);
  const containerRef = React.useRef<HTMLDivElement>(null);
  const draggingRef = React.useRef(false);

  if (transformations.length === 0) {
    return null;
  }

  const current = transformations[activeIndex] ?? transformations[0];

  const updateFromClientX = (clientX: number) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setPosition(Math.max(4, Math.min(96, pct)));
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      setPosition((p) => Math.max(4, p - 4));
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      setPosition((p) => Math.min(96, p + 4));
    } else if (e.key === "Home") {
      e.preventDefault();
      setPosition(4);
    } else if (e.key === "End") {
      e.preventDefault();
      setPosition(96);
    }
  };

  return (
    <section className="py-24 sm:py-32 border-t border-white/10 bg-[#0A0A0C]">
      <div className="editorial-container">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <Reveal className="lg:col-span-5 space-y-6">
            <span className="eyebrow-label block">05 / Studio Transformations</span>
            <h2 className="display-section text-[#F1EDE5]">
              Before &amp; After,
              <br />
              <span className="italic text-[#C6A574]">in natural clarity.</span>
            </h2>
            <p className="text-sm sm:text-base text-[#A5A1A0] leading-relaxed">
              Drag the divider across the frame—or use Left and Right arrow keys—to examine
              tonal depth, finish texture, and structural balance.
            </p>

            <div className="p-5 bg-[#141418] border border-white/12 space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="copper">{current.serviceType}</Badge>
                {current.stylistName && <Badge variant="default">By {current.stylistName}</Badge>}
              </div>
              <h3 className="font-display text-2xl text-[#F1EDE5]">{current.title}</h3>
              {current.description && (
                <p className="text-sm text-[#A5A1A0] leading-relaxed">{current.description}</p>
              )}
            </div>

            {transformations.length > 1 && (
              <div className="flex flex-wrap gap-2 pt-2">
                {transformations.map((item, idx) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveIndex(idx);
                      setPosition(52);
                    }}
                    className={`px-3.5 py-2 text-xs uppercase tracking-[0.14em] border cursor-pointer transition-colors ${
                      idx === activeIndex
                        ? "bg-[#C87940] text-[#0A0A0C] border-[#C87940] font-semibold"
                        : "border-white/15 text-[#A5A1A0] hover:text-[#F1EDE5]"
                    }`}
                  >
                    {item.title}
                  </button>
                ))}
              </div>
            )}
          </Reveal>

          <Reveal delay={0.1} className="lg:col-span-7">
            <div
              ref={containerRef}
              role="slider"
              tabIndex={0}
              aria-label={`Before and after comparison for ${current.title}`}
              aria-valuemin={4}
              aria-valuemax={96}
              aria-valuenow={Math.round(position)}
              onKeyDown={handleKeyDown}
              onPointerDown={(e) => {
                draggingRef.current = true;
                e.currentTarget.setPointerCapture(e.pointerId);
                updateFromClientX(e.clientX);
              }}
              onPointerMove={(e) => {
                if (!draggingRef.current) return;
                updateFromClientX(e.clientX);
              }}
              onPointerUp={() => {
                draggingRef.current = false;
              }}
              onPointerCancel={() => {
                draggingRef.current = false;
              }}
              className="relative aspect-[4/5] sm:aspect-[5/4] w-full overflow-hidden border border-white/15 bg-[#141418] select-none touch-none cursor-ew-resize focus-visible:outline-2 focus-visible:outline-[#C87940]"
            >
              {/* After layer (base full frame) */}
              <Image
                src={current.afterImageUrl}
                alt={`${current.title} — After`}
                fill
                sizes="(max-width: 1024px) 100vw, 58vw"
                className="object-cover pointer-events-none"
                draggable={false}
              />

              {/* Before layer (clipped from left to position%) */}
              <div
                className="absolute inset-0 overflow-hidden pointer-events-none"
                style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}
              >
                <Image
                  src={current.beforeImageUrl}
                  alt={`${current.title} — Before`}
                  fill
                  sizes="(max-width: 1024px) 100vw, 58vw"
                  className="object-cover"
                  draggable={false}
                />
              </div>

              {/* Labels */}
              <span className="absolute top-4 left-4 z-10 px-3 py-1 bg-[#0A0A0C]/80 backdrop-blur-sm border border-white/15 text-[10px] uppercase tracking-[0.2em] text-[#F1EDE5] pointer-events-none">
                Before
              </span>
              <span className="absolute top-4 right-4 z-10 px-3 py-1 bg-[#0A0A0C]/80 backdrop-blur-sm border border-[#C87940]/45 text-[10px] uppercase tracking-[0.2em] text-[#E8A574] pointer-events-none">
                After
              </span>

              {/* Divider & Handle */}
              <div
                aria-hidden="true"
                className="absolute top-0 bottom-0 z-20 w-[1.5px] bg-[#C87940] pointer-events-none"
                style={{ left: `${position}%` }}
              >
                <div className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 h-11 w-11 rounded-full bg-[#0A0A0C] border-2 border-[#C87940] text-[#F1EDE5] flex items-center justify-center shadow-xl">
                  <MoveHorizontal className="h-4 w-4 text-[#C87940]" />
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
