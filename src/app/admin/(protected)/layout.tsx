import { redirect } from "next/navigation";
import { getCurrentAdmin } from "@/lib/auth/session";
import { getPublicBusinessSettings } from "@/lib/db/public-queries";
import { AdminShell } from "@/components/admin/admin-shell";

export const dynamic = "force-dynamic";

export default async function ProtectedAdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await getCurrentAdmin();
  if (!admin) {
    redirect("/admin/login");
  }

  const settings = await getPublicBusinessSettings();

  return (
    <AdminShell salonName={settings.salonName} adminName={admin.name} adminRole={admin.role}>
      {children}
    </AdminShell>
  );
}
