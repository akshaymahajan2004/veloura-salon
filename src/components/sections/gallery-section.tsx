"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowRight, ArrowUpRight, X } from "lucide-react";
import type { PublicGalleryItem } from "@/types";
import { cn } from "@/lib/utils/cn";
import { Reveal } from "@/components/animations/motion-primitives";
import { EmptyState } from "@/components/ui/empty-state";

interface GallerySectionProps {
  items: PublicGalleryItem[];
  showViewAllLink?: boolean;
}

export function GallerySection({ items, showViewAllLink = false }: GallerySectionProps) {
  const categories = React.useMemo(() => {
    const cats = Array.from(new Set(items.map((i) => i.category)));
    return ["All", ...cats];
  }, [items]);

  const [activeCategory, setActiveCategory] = React.useState("All");
  const [lightboxIndex, setLightboxIndex] = React.useState<number | null>(null);

  const filtered = React.useMemo(() => {
    if (activeCategory === "All") return items;
    return items.filter((item) => item.category === activeCategory);
  }, [items, activeCategory]);

  React.useEffect(() => {
    if (lightboxIndex === null) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setLightboxIndex(null);
      } else if (e.key === "ArrowRight") {
        setLightboxIndex((i) => (i === null ? null : (i + 1) % filtered.length));
      } else if (e.key === "ArrowLeft") {
        setLightboxIndex((i) => (i === null ? null : (i - 1 + filtered.length) % filtered.length));
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [lightboxIndex, filtered.length]);

  const activeLightboxItem = lightboxIndex !== null ? filtered[lightboxIndex] : null;

  return (
    <section id="gallery" className="py-24 sm:py-32 border-t border-white/10 bg-[#141418]">
      <div className="editorial-container">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 mb-12">
          <Reveal className="space-y-4 max-w-2xl">
            <span className="eyebrow-label block">06 / Portfolio</span>
            <h2 className="display-section text-[#F1EDE5]">
              Editorial lookbook &amp;
              <br />
              <span className="italic text-[#C6A574]">studio atmosphere.</span>
            </h2>
          </Reveal>

          {categories.length > 1 && (
            <Reveal delay={0.1} className="flex flex-wrap gap-2">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setActiveCategory(cat);
                    setLightboxIndex(null);
                  }}
                  className={cn(
                    "px-4 py-2 text-[11px] uppercase tracking-[0.16em] border transition-colors cursor-pointer rounded-[2px]",
                    activeCategory === cat
                      ? "bg-[#C87940] text-[#0A0A0C] border-[#C87940] font-semibold"
                      : "bg-transparent text-[#A5A1A0] border-white/15 hover:border-white/35 hover:text-[#F1EDE5]"
                  )}
                >
                  {cat}
                </button>
              ))}
            </Reveal>
          )}
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            title="Portfolio Curated Soon"
            description="New studio lookbook photography is being prepared by our editorial team."
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filtered.map((item, idx) => {
              const isTall = idx % 3 === 0;
              return (
                <Reveal key={item.id} delay={Math.min(idx * 0.05, 0.25)}>
                  <button
                    type="button"
                    onClick={() => setLightboxIndex(idx)}
                    className={cn(
                      "group relative w-full text-left overflow-hidden border border-white/12 bg-[#0A0A0C] cursor-pointer block",
                      isTall ? "aspect-[4/5]" : "aspect-[4/3] sm:aspect-[4/5]"
                    )}
                  >
                    <Image
                      src={item.imageUrl}
                      alt={item.title}
                      fill
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                      className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                    />
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-t from-[#0A0A0C]/85 via-transparent to-transparent opacity-80 group-hover:opacity-95 transition-opacity"
                    />
                    <span className="hidden md:inline-flex items-center justify-center px-3 py-1 rounded-full bg-[#0A0A0C]/85 border border-white/20 text-[10px] uppercase tracking-[0.2em] text-[#F1EDE5] absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                      View
                    </span>
                    <div className="absolute bottom-4 left-4 right-4">
                      <span className="block text-[10px] uppercase tracking-[0.2em] text-[#C6A574]">
                        {item.category}
                      </span>
                      <h3 className="font-display text-xl text-[#F1EDE5] mt-1">{item.title}</h3>
                    </div>
                  </button>
                </Reveal>
              );
            })}
          </div>
        )}

        {showViewAllLink && items.length > 0 && (
          <div className="mt-12 flex justify-center">
            <Link
              href="/gallery"
              className="inline-flex items-center gap-2 border border-white/20 hover:border-[#C87940] px-7 py-3.5 text-xs uppercase tracking-[0.18em] text-[#F1EDE5] transition-colors"
            >
              <span>Open Full Gallery</span>
              <ArrowUpRight className="h-3.5 w-3.5 text-[#C6A574]" aria-hidden="true" />
            </Link>
          </div>
        )}
      </div>

      {activeLightboxItem && lightboxIndex !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activeLightboxItem.title}
          className="fixed inset-0 z-50 bg-black/95 backdrop-blur-md flex flex-col justify-between p-4 sm:p-8"
        >
          <div className="flex items-center justify-between gap-4">
            <div>
              <span className="eyebrow-label block">{activeLightboxItem.category}</span>
              <p className="font-display text-2xl text-[#F1EDE5]">{activeLightboxItem.title}</p>
            </div>
            <button
              type="button"
              onClick={() => setLightboxIndex(null)}
              aria-label="Close gallery lightbox"
              className="h-10 w-10 border border-white/20 text-[#F1EDE5] hover:border-[#C87940] flex items-center justify-center cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="relative flex-1 my-6 max-w-5xl w-full mx-auto">
            <Image
              src={activeLightboxItem.imageUrl}
              alt={activeLightboxItem.title}
              fill
              sizes="100vw"
              className="object-contain"
            />
          </div>

          <div className="flex items-center justify-between gap-4 max-w-5xl w-full mx-auto">
            <p className="text-sm text-[#A5A1A0] max-w-xl">
              {activeLightboxItem.description || ""}
              {activeLightboxItem.stylistName ? ` — Styled by ${activeLightboxItem.stylistName}` : ""}
            </p>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() =>
                  setLightboxIndex((lightboxIndex - 1 + filtered.length) % filtered.length)
                }
                aria-label="Previous image"
                className="h-10 w-10 border border-white/20 text-[#F1EDE5] hover:border-[#C87940] flex items-center justify-center cursor-pointer"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
              <span className="text-xs text-[#A5A1A0] px-2">
                {lightboxIndex + 1} / {filtered.length}
              </span>
              <button
                type="button"
                onClick={() => setLightboxIndex((lightboxIndex + 1) % filtered.length)}
                aria-label="Next image"
                className="h-10 w-10 border border-white/20 text-[#F1EDE5] hover:border-[#C87940] flex items-center justify-center cursor-pointer"
              >
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
