import type { Metadata } from "next";
import { getPublicBusinessSettings, getSalonBusinessHours } from "@/lib/db/public-queries";
import { ContactSection } from "@/components/sections/contact-section";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Contact & Location",
  description: "Studio address, hours, directions, WhatsApp desk, and concierge inquiry form.",
  alternates: { canonical: "/contact" },
};

export default async function ContactPage() {
  const [settings, hours] = await Promise.all([
    getPublicBusinessSettings(),
    getSalonBusinessHours(),
  ]);

  return (
    <div className="pt-20">
      <ContactSection settings={settings} hours={hours} />
    </div>
  );
}
