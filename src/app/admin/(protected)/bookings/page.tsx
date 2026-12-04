import { prisma } from "@/lib/db/prisma";
import { getPublicBusinessSettings } from "@/lib/db/public-queries";
import { BookingsManager } from "@/components/admin/bookings-manager";

export const dynamic = "force-dynamic";

export default async function AdminBookingsPage() {
  const [settings, services, stylists] = await Promise.all([
    getPublicBusinessSettings(),
    prisma.service.findMany({
      where: { isActive: true },
      select: { id: true, name: true },
      orderBy: { displayOrder: "asc" },
    }),
    prisma.stylist.findMany({
      where: { isActive: true },
      select: { id: true, name: true },
      orderBy: { displayOrder: "asc" },
    }),
  ]);

  return <BookingsManager timezone={settings.timezone} services={services} stylists={stylists} />;
}
