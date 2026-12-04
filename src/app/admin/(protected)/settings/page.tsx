import { SettingsManager } from "@/components/admin/settings-manager";
import { isRazorpayConfigured } from "@/lib/payments/razorpay";

export const dynamic = "force-dynamic";

export default function AdminSettingsPage() {
  const razorpayConfigured = isRazorpayConfigured();
  const resendConfigured = Boolean(process.env.RESEND_API_KEY?.trim());

  return (
    <SettingsManager
      razorpayConfigured={razorpayConfigured}
      resendConfigured={resendConfigured}
    />
  );
}
