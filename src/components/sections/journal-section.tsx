"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Clock } from "lucide-react";
import type { PublicArticleItem } from "@/types";
import { Reveal } from "@/components/animations/motion-primitives";
import { EmptyState } from "@/components/ui/empty-state";

interface JournalSectionProps {
  articles: PublicArticleItem[];
}

export function JournalSection({ articles }: JournalSectionProps) {
  return (
    <section id="journal" className="py-24 sm:py-32 border-t border-white/10 bg-[#141418]">
      <div className="editorial-container">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14">
          <Reveal className="space-y-4 max-w-2xl">
            <span className="eyebrow-label block">08 / Grooming Journal</span>
            <h2 className="display-section text-[#F1EDE5]">
              Notes on maintenance,
              <br />
              <span className="italic text-[#C6A574]">form &amp; ritual.</span>
            </h2>
          </Reveal>

          <Reveal delay={0.1}>
            <Link
              href="/journal"
              className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-[#F1EDE5] border-b border-white/25 hover:border-[#C87940] pb-1.5 transition-colors"
            >
              <span>Read All Articles</span>
              <ArrowUpRight className="h-3.5 w-3.5 text-[#C6A574]" aria-hidden="true" />
            </Link>
          </Reveal>
        </div>

        {articles.length === 0 ? (
          <EmptyState
            title="Journal Notes Coming Soon"
            description="Our artists are preparing seasonal guides on hair architecture, beard care, and scalp health."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
            {articles.map((article, idx) => (
              <Reveal key={article.id} delay={idx * 0.08}>
                <Link
                  href={`/journal/${article.slug}`}
                  className="group block h-full bg-[#19191E] border border-white/12 hover:border-[#C6A574]/55 transition-colors overflow-hidden flex flex-col"
                >
                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#0A0A0C]">
                    <Image
                      src={article.coverImageUrl || "/images/brand-craft.jpg"}
                      alt={article.title}
                      fill
                      sizes="(max-width: 768px) 100vw, 33vw"
                      className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                    />
                  </div>
                  <div className="p-6 flex-1 flex flex-col justify-between gap-5">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between text-[11px] uppercase tracking-[0.16em] text-[#C6A574]">
                        <span>{article.categoryName}</span>
                        <span className="inline-flex items-center gap-1 text-[#A5A1A0]">
                          <Clock className="h-3 w-3" aria-hidden="true" />
                          {article.readingTimeMinutes} min read
                        </span>
                      </div>
                      <h3 className="font-display text-2xl leading-snug text-[#F1EDE5] group-hover:text-[#C87940] transition-colors">
                        {article.title}
                      </h3>
                      <p className="text-sm text-[#A5A1A0] leading-relaxed line-clamp-3">
                        {article.excerpt}
                      </p>
                    </div>
                    <div className="pt-4 border-t border-white/10 flex items-center justify-between text-xs text-[#A5A1A0]">
                      <span>By {article.authorName}</span>
                      <span className="uppercase tracking-[0.16em] text-[#F1EDE5] group-hover:text-[#C87940]">
                        Read &rarr;
                      </span>
                    </div>
                  </div>
                </Link>
              </Reveal>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
