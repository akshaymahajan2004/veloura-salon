import type { Metadata } from "next";
import { getPublicBusinessSettings, getPublicServices } from "@/lib/db/public-queries";
import { ServicesSection } from "@/components/sections/services-section";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Services & Rituals",
  description:
    "Explore precision architectural cuts, hot-towel beard sculpting, dimensional colour, and botanical scalp therapies.",
  alternates: { canonical: "/services" },
};

export default async function ServicesPage() {
  const [services, settings] = await Promise.all([
    getPublicServices(),
    getPublicBusinessSettings(),
  ]);

  return (
    <div className="pt-28">
      <div className="editorial-container pb-12 space-y-4">
        <span className="eyebrow-label block">Studio Menu</span>
        <h1 className="display-hero text-[#F1EDE5]">Crafted Rituals</h1>
        <p className="text-base text-[#A5A1A0] max-w-2xl leading-relaxed">
          Every treatment includes a dedicated consultation, calibrated timing buffer, and tailored
          home-care guidance.
        </p>
      </div>
      <ServicesSection services={services} currency={settings.currency} showAllCategories />
    </div>
  );
}
