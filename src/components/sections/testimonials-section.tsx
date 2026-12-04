"use client";

import * as React from "react";
import { Quote, Star } from "lucide-react";
import type { PublicTestimonialItem } from "@/types";
import { Reveal } from "@/components/animations/motion-primitives";
import { EmptyState } from "@/components/ui/empty-state";

interface TestimonialsSectionProps {
  testimonials: PublicTestimonialItem[];
}

export function TestimonialsSection({ testimonials }: TestimonialsSectionProps) {
  return (
    <section className="py-24 sm:py-32 border-t border-white/10 bg-[#0A0A0C]">
      <div className="editorial-container">
        <Reveal className="max-w-2xl space-y-4 mb-14">
          <span className="eyebrow-label block">09 / Client Impressions</span>
          <h2 className="display-section text-[#F1EDE5]">
            Genuine words from
            <br />
            <span className="italic text-[#C6A574]">returning guests.</span>
          </h2>
        </Reveal>

        {testimonials.length === 0 ? (
          <EmptyState
            icon={<Quote className="h-5 w-5" />}
            title="Verified Client Reviews"
            description="Only genuine, studio-approved client impressions are published here. As verified guest reviews are curated in the studio dashboard, they will appear in this space."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {testimonials.map((review, idx) => (
              <Reveal key={review.id} delay={idx * 0.06}>
                <blockquote className="h-full bg-[#141418] border border-white/12 p-7 flex flex-col justify-between gap-6">
                  <div className="space-y-4">
                    <div className="flex items-center gap-1" aria-label={`${review.rating} out of 5 stars`}>
                      {Array.from({ length: 5 }).map((_, starIdx) => (
                        <Star
                          key={starIdx}
                          className={`h-3.5 w-3.5 ${
                            starIdx < review.rating
                              ? "text-[#C87940] fill-[#C87940]"
                              : "text-white/15"
                          }`}
                          aria-hidden="true"
                        />
                      ))}
                    </div>
                    <p className="text-sm sm:text-base text-[#F1EDE5] leading-relaxed font-light">
                      &ldquo;{review.reviewText}&rdquo;
                    </p>
                  </div>
                  <footer className="pt-4 border-t border-white/10 flex items-center justify-between text-xs">
                    <span className="uppercase tracking-[0.16em] text-[#F1EDE5] font-medium">
                      {review.customerName}
                    </span>
                    {review.source && (
                      <span className="text-[#A5A1A0]">{review.source}</span>
                    )}
                  </footer>
                </blockquote>
              </Reveal>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
