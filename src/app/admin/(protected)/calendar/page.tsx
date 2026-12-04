import { addDays, subDays } from "date-fns";
import { prisma } from "@/lib/db/prisma";
import { getPublicBusinessSettings } from "@/lib/db/public-queries";
import { CalendarView } from "@/components/admin/calendar-view";

export const dynamic = "force-dynamic";

export default async function AdminCalendarPage() {
  const settings = await getPublicBusinessSettings();
  const now = new Date();

  const [stylists, appointments] = await Promise.all([
    prisma.stylist.findMany({
      where: { isActive: true },
      select: { id: true, name: true },
      orderBy: { displayOrder: "asc" },
    }),
    prisma.appointment.findMany({
      where: {
        startAt: { gte: subDays(now, 30), lte: addDays(now, 60) },
      },
      include: { customer: true, service: true, stylist: true },
      orderBy: { startAt: "asc" },
    }),
  ]);

  const formatted = appointments.map((a) => ({
    id: a.id,
    bookingRef: a.bookingRef,
    status: a.status,
    startAt: a.startAt.toISOString(),
    endAt: a.endAt.toISOString(),
    serviceId: a.serviceId,
    serviceName: a.service.name,
    stylistId: a.stylistId,
    stylistName: a.stylist.name,
    customerName: a.customer.fullName,
    customerPhone: a.customer.phone,
  }));

  return (
    <CalendarView
      timezone={settings.timezone}
      stylists={stylists}
      initialAppointments={formatted}
    />
  );
}
