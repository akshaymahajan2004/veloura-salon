import type { Metadata } from "next";
import { getPublicStylists } from "@/lib/db/public-queries";
import { StylistsSection } from "@/components/sections/stylists-section";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Our Artists",
  description:
    "Meet the creative directors, colour specialists, and master barbers at the studio.",
  alternates: { canonical: "/stylists" },
};

export default async function StylistsPage() {
  const stylists = await getPublicStylists(true);

  return (
    <div className="pt-28">
      <div className="editorial-container pb-12 space-y-4">
        <span className="eyebrow-label block">The Collective</span>
        <h1 className="display-hero text-[#F1EDE5]">Our Artists</h1>
        <p className="text-base text-[#A5A1A0] max-w-2xl leading-relaxed">
          Live chair availability shown below reflects real-time schedules and confirmed studio
          reservations.
        </p>
      </div>
      <StylistsSection stylists={stylists} />
    </div>
  );
}
