import type { Metadata } from "next";
import { getPublicGallery } from "@/lib/db/public-queries";
import { GallerySection } from "@/components/sections/gallery-section";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Portfolio Gallery",
  description:
    "Explore architectural haircuts, beard work, dimensional colour, and studio interiors.",
  alternates: { canonical: "/gallery" },
};

export default async function GalleryPage() {
  const items = await getPublicGallery();

  return (
    <div className="pt-28">
      <div className="editorial-container pb-12 space-y-4">
        <span className="eyebrow-label block">Lookbook</span>
        <h1 className="display-hero text-[#F1EDE5]">Our Work</h1>
        <p className="text-base text-[#A5A1A0] max-w-2xl leading-relaxed">
          Filter by discipline or select any frame for a full-resolution studio view.
        </p>
      </div>
      <GallerySection items={items} />
    </div>
  );
}
