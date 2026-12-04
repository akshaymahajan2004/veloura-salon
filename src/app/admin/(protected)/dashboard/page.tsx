import Link from "next/link";
import { startOfDay, endOfDay, startOfMonth, endOfMonth } from "date-fns";
import { formatInTimeZone } from "date-fns-tz";
import { prisma } from "@/lib/db/prisma";
import { getPublicBusinessSettings } from "@/lib/db/public-queries";
import { formatCurrency } from "@/lib/utils/format";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const settings = await getPublicBusinessSettings();
  const now = new Date();
  const todayStart = startOfDay(now);
  const todayEnd = endOfDay(now);
  const monthStart = startOfMonth(now);
  const monthEnd = endOfMonth(now);

  const [
    todaysAppointments,
    upcomingCount,
    monthTotal,
    monthCompleted,
    monthCancelled,
    revenueAggregate,
    popularGroups,
    recentCustomers,
    failedEmailsCount,
  ] = await Promise.all([
    prisma.appointment.findMany({
      where: { startAt: { gte: todayStart, lte: todayEnd } },
      include: { customer: true, service: true, stylist: true },
      orderBy: { startAt: "asc" },
    }),
    prisma.appointment.count({
      where: { startAt: { gte: now }, status: { in: ["PENDING", "CONFIRMED"] } },
    }),
    prisma.appointment.count({
      where: { startAt: { gte: monthStart, lte: monthEnd } },
    }),
    prisma.appointment.count({
      where: { startAt: { gte: monthStart, lte: monthEnd }, status: "COMPLETED" },
    }),
    prisma.appointment.count({
      where: { startAt: { gte: monthStart, lte: monthEnd }, status: "CANCELLED" },
    }),
    prisma.appointment.aggregate({
      where: {
        startAt: { gte: monthStart, lte: monthEnd },
        status: { in: ["CONFIRMED", "COMPLETED"] },
      },
      _sum: { priceMinor: true },
    }),
    prisma.appointment.groupBy({
      by: ["serviceId"],
      where: { status: { in: ["CONFIRMED", "COMPLETED"] } },
      _count: { id: true },
      orderBy: { _count: { id: "desc" } },
      take: 4,
    }),
    prisma.customer.findMany({
      orderBy: { createdAt: "desc" },
      take: 5,
      include: { _count: { select: { appointments: true } } },
    }),
    prisma.emailNotification.count({ where: { status: "FAILED" } }),
  ]);

  const serviceIds = popularGroups.map((g) => g.serviceId);
  const serviceRows = await prisma.service.findMany({
    where: { id: { in: serviceIds } },
    select: { id: true, name: true },
  });
  const serviceNameMap = new Map(serviceRows.map((s) => [s.id, s.name]));

  const cancellationRate =
    monthTotal > 0 ? Math.round((monthCancelled / monthTotal) * 100) : 0;
  const monthRevenueMinor = revenueAggregate._sum.priceMinor ?? 0;

  return (
    <div className="space-y-10">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-6">
        <div>
          <span className="eyebrow-label block">Overview</span>
          <h1 className="font-display text-4xl text-[#F1EDE5] mt-1">Studio Operations</h1>
        </div>
        <div className="flex flex-wrap gap-3">
          {failedEmailsCount > 0 && (
            <Link
              href="/admin/settings"
              className="px-4 py-2 bg-[#D69E4E]/15 border border-[#D69E4E]/40 text-xs text-[#ECC078]"
            >
              {failedEmailsCount} Failed Email(s) — Review
            </Link>
          )}
          <Link
            href="/admin/bookings"
            className="bg-[#C87940] hover:bg-[#D88A50] text-[#0A0A0C] px-5 py-2.5 text-xs uppercase tracking-[0.16em] font-semibold rounded-[2px]"
          >
            Manage Bookings
          </Link>
        </div>
      </div>

      {/* Real Database Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="p-5 bg-[#141418] border border-white/12">
          <span className="eyebrow-label block">Today</span>
          <p className="font-display text-3xl text-[#F1EDE5] mt-2">{todaysAppointments.length}</p>
          <p className="text-xs text-[#A5A1A0] mt-1">Appointments scheduled</p>
        </div>
        <div className="p-5 bg-[#141418] border border-white/12">
          <span className="eyebrow-label block">Upcoming</span>
          <p className="font-display text-3xl text-[#F1EDE5] mt-2">{upcomingCount}</p>
          <p className="text-xs text-[#A5A1A0] mt-1">Active reservations</p>
        </div>
        <div className="p-5 bg-[#141418] border border-white/12">
          <span className="eyebrow-label block">This Month</span>
          <p className="font-display text-3xl text-[#F1EDE5] mt-2">{monthTotal}</p>
          <p className="text-xs text-[#A5A1A0] mt-1">{monthCompleted} completed</p>
        </div>
        <div className="p-5 bg-[#141418] border border-white/12">
          <span className="eyebrow-label block">Cancellation Rate</span>
          <p className="font-display text-3xl text-[#F1EDE5] mt-2">{cancellationRate}%</p>
          <p className="text-xs text-[#A5A1A0] mt-1">{monthCancelled} cancelled this month</p>
        </div>
        <div className="p-5 bg-[#141418] border border-white/12">
          <span className="eyebrow-label block">Booked Value (Mo)</span>
          <p className="font-display text-3xl text-[#C87940] mt-2">
            {formatCurrency(monthRevenueMinor, settings.currency)}
          </p>
          <p className="text-xs text-[#A5A1A0] mt-1">Confirmed &amp; completed</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Today's Agenda */}
        <section className="lg:col-span-7 bg-[#141418] border border-white/12 p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl text-[#F1EDE5]">Today&apos;s Schedule</h2>
            <Link
              href="/admin/calendar"
              className="text-xs uppercase tracking-[0.16em] text-[#C6A574] hover:text-[#F1EDE5]"
            >
              Open Calendar &rarr;
            </Link>
          </div>

          {todaysAppointments.length === 0 ? (
            <EmptyState
              title="No Appointments Today"
              description="Reservations booked for today will appear here in real time."
            />
          ) : (
            <div className="divide-y divide-white/10">
              {todaysAppointments.map((appt) => (
                <div
                  key={appt.id}
                  className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-sm font-medium text-[#F1EDE5]">
                      {formatInTimeZone(appt.startAt, settings.timezone, "h:mm a")} ·{" "}
                      {appt.customer.fullName}
                    </p>
                    <p className="text-xs text-[#A5A1A0]">
                      {appt.service.name} with {appt.stylist.name} ({appt.bookingRef})
                    </p>
                  </div>
                  <Badge
                    variant={
                      appt.status === "CONFIRMED"
                        ? "success"
                        : appt.status === "CANCELLED"
                          ? "error"
                          : "default"
                    }
                  >
                    {appt.status}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Popular Services & Recent Guests */}
        <div className="lg:col-span-5 space-y-6">
          <section className="bg-[#141418] border border-white/12 p-6 space-y-4">
            <h2 className="font-display text-2xl text-[#F1EDE5]">Most Booked Services</h2>
            {popularGroups.length === 0 ? (
              <p className="text-sm text-[#A5A1A0]">
                Service popularity metrics populate automatically as appointments are confirmed.
              </p>
            ) : (
              <div className="space-y-3">
                {popularGroups.map((g) => (
                  <div key={g.serviceId} className="flex justify-between text-sm">
                    <span className="text-[#F1EDE5]">
                      {serviceNameMap.get(g.serviceId) || "Service"}
                    </span>
                    <span className="text-[#C6A574]">{g._count.id} booking(s)</span>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="bg-[#141418] border border-white/12 p-6 space-y-4">
            <h2 className="font-display text-2xl text-[#F1EDE5]">Recent Guests</h2>
            {recentCustomers.length === 0 ? (
              <p className="text-sm text-[#A5A1A0]">
                Guest records are created automatically when reservations are placed.
              </p>
            ) : (
              <div className="divide-y divide-white/10">
                {recentCustomers.map((c) => (
                  <div key={c.id} className="py-2.5 flex items-center justify-between text-sm">
                    <div>
                      <p className="text-[#F1EDE5]">{c.fullName}</p>
                      <p className="text-xs text-[#A5A1A0]">{c.email}</p>
                    </div>
                    <span className="text-xs text-[#C6A574]">
                      {c._count.appointments} visit(s)
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
