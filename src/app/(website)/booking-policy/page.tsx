import type { Metadata } from "next";
import Link from "next/link";
import { getPublicBusinessSettings } from "@/lib/db/public-queries";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Booking Policy",
  alternates: { canonical: "/booking-policy" },
};

export default async function BookingPolicyPage() {
  const settings = await getPublicBusinessSettings();

  const sections = [
    { title: "Cancellation Policy", text: settings.cancellationPolicy },
    { title: "Rescheduling Policy", text: settings.reschedulingPolicy },
    { title: "Late Arrival Policy", text: settings.lateArrivalPolicy },
    { title: "Deposit Policy", text: settings.depositPolicy },
    { title: "No-Show Policy", text: settings.noShowPolicy },
  ];

  return (
    <div className="pt-32 pb-24">
      <div className="editorial-narrow space-y-10">
        <div className="space-y-3 border-b border-white/10 pb-8">
          <span className="eyebrow-label block">Studio Guidelines</span>
          <h1 className="display-section text-[#F1EDE5]">Booking Policy</h1>
          <p className="text-sm text-[#A5A1A0]">
            Transparent studio guidelines configurable by {settings.salonName}.
          </p>
        </div>

        <div className="space-y-6">
          {sections.map((sec) => (
            <div key={sec.title} className="p-6 bg-[#141418] border border-white/12 space-y-2">
              <h2 className="font-display text-2xl text-[#F1EDE5]">{sec.title}</h2>
              <p className="text-sm text-[#A5A1A0] leading-relaxed">{sec.text}</p>
            </div>
          ))}
        </div>

        <div>
          <Link
            href="/booking"
            className="inline-block bg-[#C87940] hover:bg-[#D88A50] text-[#0A0A0C] px-7 py-3.5 text-xs uppercase tracking-[0.18em] font-semibold rounded-[2px]"
          >
            Proceed to Booking
          </Link>
        </div>
      </div>
    </div>
  );
}
