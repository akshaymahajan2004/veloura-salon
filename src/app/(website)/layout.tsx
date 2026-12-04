import {
  getPublicBusinessSettings,
  getPublicServices,
  getSalonBusinessHours,
} from "@/lib/db/public-queries";
import { Navbar } from "@/components/navigation/navbar";
import { Footer } from "@/components/layout/footer";
import { WhatsAppFloating } from "@/components/layout/whatsapp-floating";

export const dynamic = "force-dynamic";

export default async function WebsiteLayout({ children }: { children: React.ReactNode }) {
  const [settings, hours, services] = await Promise.all([
    getPublicBusinessSettings(),
    getSalonBusinessHours(),
    getPublicServices(),
  ]);

  return (
    <div className="min-h-screen flex flex-col bg-[#0A0A0C] text-[#F1EDE5]">
      <Navbar salonName={settings.salonName} />
      <main className="flex-1">{children}</main>
      <Footer settings={settings} hours={hours} services={services} />
      <WhatsAppFloating whatsappNumber={settings.whatsappNumber} salonName={settings.salonName} />
    </div>
  );
}
