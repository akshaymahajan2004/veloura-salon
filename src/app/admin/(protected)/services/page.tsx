import { getPublicBusinessSettings } from "@/lib/db/public-queries";
import { ServicesManager } from "@/components/admin/services-manager";

export const dynamic = "force-dynamic";

export default async function AdminServicesPage() {
  const settings = await getPublicBusinessSettings();
  return <ServicesManager currency={settings.currency} />;
}
