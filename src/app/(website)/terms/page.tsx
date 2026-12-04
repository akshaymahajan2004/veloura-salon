import type { Metadata } from "next";
import { getPublicBusinessSettings } from "@/lib/db/public-queries";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Terms & Conditions",
  alternates: { canonical: "/terms" },
};

export default async function TermsPage() {
  const settings = await getPublicBusinessSettings();

  return (
    <div className="pt-32 pb-24">
      <div className="editorial-narrow space-y-8">
        <div className="space-y-3 border-b border-white/10 pb-8">
          <span className="eyebrow-label block">Legal</span>
          <h1 className="display-section text-[#F1EDE5]">Terms &amp; Conditions</h1>
        </div>
        <div className="space-y-6 text-sm sm:text-base text-[#A5A1A0] leading-relaxed">
          <p>
            By reserving an appointment or submitting an inquiry with {settings.salonName}, you
            agree to provide accurate contact information and abide by our studio scheduling and
            conduct guidelines.
          </p>
          <p>
            Displayed service rates and session durations serve as clear studio estimates; custom
            colour or corrective consultations may be confirmed prior to beginning treatment.
          </p>
          <p>
            All studio photography, editorial content, and brand assets on this platform remain the
            intellectual property of {settings.salonName}.
          </p>
        </div>
      </div>
    </div>
  );
}
