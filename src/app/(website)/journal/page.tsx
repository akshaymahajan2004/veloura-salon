import type { Metadata } from "next";
import { getPublicArticles } from "@/lib/db/public-queries";
import { JournalSection } from "@/components/sections/journal-section";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Grooming Journal",
  description:
    "Editorial guides on haircut longevity, hot-towel beard rituals, and haircare maintenance.",
  alternates: { canonical: "/journal" },
};

export default async function JournalPage() {
  const articles = await getPublicArticles();

  return (
    <div className="pt-28">
      <div className="editorial-container pb-12 space-y-4">
        <span className="eyebrow-label block">Editorial</span>
        <h1 className="display-hero text-[#F1EDE5]">Grooming Journal</h1>
        <p className="text-base text-[#A5A1A0] max-w-2xl leading-relaxed">
          Practical reflections from our creative directors on silhouette care, scalp health, and
          daily rituals.
        </p>
      </div>
      <JournalSection articles={articles} />
    </div>
  );
}
