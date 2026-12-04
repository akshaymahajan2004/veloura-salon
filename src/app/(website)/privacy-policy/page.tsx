import type { Metadata } from "next";
import { getPublicBusinessSettings } from "@/lib/db/public-queries";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Privacy Policy",
  alternates: { canonical: "/privacy-policy" },
};

export default async function PrivacyPolicyPage() {
  const settings = await getPublicBusinessSettings();

  return (
    <div className="pt-32 pb-24">
      <div className="editorial-narrow space-y-8">
        <div className="space-y-3 border-b border-white/10 pb-8">
          <span className="eyebrow-label block">Legal</span>
          <h1 className="display-section text-[#F1EDE5]">Privacy Policy</h1>
        </div>
        <div className="space-y-6 text-sm sm:text-base text-[#A5A1A0] leading-relaxed">
          <p>
            {settings.salonName} respects your privacy and collects only the personal details
            strictly required to schedule appointments, send reservation confirmations or reminders,
            and respond to concierge inquiries.
          </p>
          <p>
            Information submitted through booking or contact forms—including your name, email
            address, phone number, and optional consultation notes—is stored securely and never sold
            or rented to third parties.
          </p>
          <p>
            Transactional emails are dispatched solely for appointment confirmations, rescheduling
            updates, cancellations, and requested reminders. Online payments, when enabled, are
            processed via certified payment gateways without storing raw card details on our servers.
          </p>
          <p>
            To request access, correction, or deletion of your contact records, please reach out to{" "}
            <a href={`mailto:${settings.email}`} className="text-[#C6A574] underline">
              {settings.email}
            </a>
            .
          </p>
        </div>
      </div>
    </div>
  );
}
