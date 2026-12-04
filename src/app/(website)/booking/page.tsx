import type { Metadata } from "next";
import Script from "next/script";
import {
  getPublicBusinessSettings,
  getPublicServices,
  getPublicStylists,
  getSalonBusinessHours,
} from "@/lib/db/public-queries";
import { isRazorpayConfigured } from "@/lib/payments/razorpay";
import { BookingWizard } from "@/components/booking/booking-wizard";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Book Appointment",
  description:
    "Reserve your grooming ritual online with live artist availability and instant confirmation.",
  alternates: { canonical: "/booking" },
};

export default async function BookingPage({
  searchParams,
}: {
  searchParams: Promise<{ service?: string; stylist?: string }>;
}) {
  const params = await searchParams;
  const [services, stylists, hours, settings] = await Promise.all([
    getPublicServices({ bookableOnly: true }),
    getPublicStylists(true),
    getSalonBusinessHours(),
    getPublicBusinessSettings(),
  ]);

  const razorpayConfigured = isRazorpayConfigured();

  return (
    <div className="pt-28 pb-24">
      {settings.onlinePaymentsEnabled && razorpayConfigured && (
        <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="lazyOnload" />
      )}
      <div className="editorial-container space-y-10">
        <div className="space-y-3 max-w-2xl">
          <span className="eyebrow-label block">Reservations</span>
          <h1 className="display-section text-[#F1EDE5]">Reserve Your Session</h1>
          <p className="text-sm sm:text-base text-[#A5A1A0] leading-relaxed">
            Real-time artist availability in {settings.timezone}. Every appointment includes a
            dedicated consultation and studio timing buffer.
          </p>
        </div>

        <BookingWizard
          services={services}
          stylists={stylists}
          hours={hours}
          settings={settings}
          razorpayConfigured={razorpayConfigured}
          initialServiceSlug={params.service}
          initialStylistSlug={params.stylist}
        />
      </div>
    </div>
  );
}
