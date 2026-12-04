import type { Metadata } from "next";
import { ManageBookingClient } from "@/components/booking/manage-booking-client";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Manage Appointment",
  description: "View, reschedule, or cancel your studio reservation securely.",
  robots: { index: false, follow: false },
};

export default async function ManageBookingPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;

  return (
    <div className="pt-28 pb-24">
      <div className="editorial-container">
        <ManageBookingClient token={token} />
      </div>
    </div>
  );
}
