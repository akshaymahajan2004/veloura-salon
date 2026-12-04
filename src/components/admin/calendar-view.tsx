"use client";

import * as React from "react";
import {
  addDays,
  addMonths,
  addWeeks,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  startOfMonth,
  startOfWeek,
  subDays,
  subMonths,
  subWeeks,
} from "date-fns";
import { formatInTimeZone } from "date-fns-tz";
import { toast } from "sonner";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { AvailableSlot } from "@/types";
import { cn } from "@/lib/utils/cn";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";

interface CalendarAppointment {
  id: string;
  bookingRef: string;
  status: string;
  startAt: string;
  endAt: string;
  serviceId: string;
  serviceName: string;
  stylistId: string;
  stylistName: string;
  customerName: string;
  customerPhone: string;
}

interface CalendarViewProps {
  timezone: string;
  stylists: { id: string; name: string }[];
  initialAppointments: CalendarAppointment[];
}

export function CalendarView({ timezone, stylists, initialAppointments }: CalendarViewProps) {
  const [view, setView] = React.useState<"day" | "week" | "month">("week");
  const [anchorDate, setAnchorDate] = React.useState<Date>(() => new Date());
  const [stylistFilter, setStylistFilter] = React.useState("all");
  const [appointments, setAppointments] = React.useState<CalendarAppointment[]>(initialAppointments);

  const [selectedAppt, setSelectedAppt] = React.useState<CalendarAppointment | null>(null);
  const [reschedDate, setReschedDate] = React.useState("");
  const [reschedStylistId, setReschedStylistId] = React.useState("");
  const [reschedSlots, setReschedSlots] = React.useState<AvailableSlot[]>([]);
  const [reschedStartIso, setReschedStartIso] = React.useState("");
  const [saving, setSaving] = React.useState(false);

  const filtered = React.useMemo(() => {
    if (stylistFilter === "all") return appointments;
    return appointments.filter((a) => a.stylistId === stylistFilter);
  }, [appointments, stylistFilter]);

  const navigatePrev = () => {
    if (view === "day") setAnchorDate((d) => subDays(d, 1));
    else if (view === "week") setAnchorDate((d) => subWeeks(d, 1));
    else setAnchorDate((d) => subMonths(d, 1));
  };

  const navigateNext = () => {
    if (view === "day") setAnchorDate((d) => addDays(d, 1));
    else if (view === "week") setAnchorDate((d) => addWeeks(d, 1));
    else setAnchorDate((d) => addMonths(d, 1));
  };

  const daysToRender = React.useMemo(() => {
    if (view === "day") return [anchorDate];
    if (view === "week") {
      const start = startOfWeek(anchorDate, { weekStartsOn: 1 });
      return Array.from({ length: 7 }, (_, i) => addDays(start, i));
    }
    const mStart = startOfMonth(anchorDate);
    const mEnd = endOfMonth(anchorDate);
    const gridStart = startOfWeek(mStart, { weekStartsOn: 1 });
    const gridEnd = endOfWeek(mEnd, { weekStartsOn: 1 });
    const list: Date[] = [];
    let cur = gridStart;
    while (cur <= gridEnd) {
      list.push(cur);
      cur = addDays(cur, 1);
    }
    return list;
  }, [view, anchorDate]);

  React.useEffect(() => {
    if (!selectedAppt || !reschedDate) return;
    const loadSlots = async () => {
      const res = await fetch(
        `/api/availability?serviceId=${encodeURIComponent(
          selectedAppt.serviceId
        )}&stylistId=${encodeURIComponent(
          reschedStylistId || selectedAppt.stylistId
        )}&date=${encodeURIComponent(reschedDate)}&excludeAppointmentId=${encodeURIComponent(
          selectedAppt.id
        )}`
      );
      const data = (await res.json()) as { slots?: AvailableSlot[] };
      setReschedSlots(data.slots ?? []);
      setReschedStartIso(data.slots?.[0]?.startIso ?? "");
    };
    void loadSlots();
  }, [selectedAppt, reschedDate, reschedStylistId]);

  const handleValidatedReschedule = async () => {
    if (!selectedAppt || !reschedStartIso) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/bookings/${selectedAppt.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          startIso: reschedStartIso,
          stylistId: reschedStylistId || selectedAppt.stylistId,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast.error(data.error || "Slot unavailable.");
        return;
      }
      toast.success("Appointment rescheduled cleanly.");
      setAppointments((prev) =>
        prev.map((a) =>
          a.id === selectedAppt.id
            ? {
                ...a,
                startAt: reschedStartIso,
                stylistId: reschedStylistId || a.stylistId,
                stylistName:
                  stylists.find((s) => s.id === (reschedStylistId || a.stylistId))?.name ||
                  a.stylistName,
              }
            : a
        )
      );
      setSelectedAppt(null);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-6">
        <div>
          <span className="eyebrow-label block">Schedule</span>
          <h1 className="font-display text-4xl text-[#F1EDE5] mt-1">
            {format(anchorDate, "MMMM yyyy")}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Select
            value={stylistFilter}
            onChange={(e) => setStylistFilter(e.target.value)}
            className="w-48"
          >
            <option value="all">All Artists</option>
            {stylists.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </Select>

          <div className="flex border border-white/15">
            {(["day", "week", "month"] as const).map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setView(v)}
                className={cn(
                  "px-3.5 py-2 text-xs uppercase tracking-[0.14em] cursor-pointer",
                  view === v ? "bg-[#C87940] text-[#0A0A0C] font-semibold" : "text-[#A5A1A0]"
                )}
              >
                {v}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1">
            <Button variant="outline" size="sm" onClick={navigatePrev} aria-label="Previous period">
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button variant="outline" size="sm" onClick={() => setAnchorDate(new Date())}>
              Today
            </Button>
            <Button variant="outline" size="sm" onClick={navigateNext} aria-label="Next period">
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>

      <div
        className={cn(
          "grid gap-3",
          view === "day"
            ? "grid-cols-1"
            : view === "week"
              ? "grid-cols-1 md:grid-cols-7"
              : "grid-cols-2 sm:grid-cols-4 md:grid-cols-7"
        )}
      >
        {daysToRender.map((day) => {
          const dayKey = format(day, "yyyy-MM-dd");
          const dayEvents = filtered
            .filter(
              (a) => formatInTimeZone(new Date(a.startAt), timezone, "yyyy-MM-dd") === dayKey
            )
            .sort((a, b) => a.startAt.localeCompare(b.startAt));

          const isToday = isSameDay(day, new Date());
          const mutedMonth = view === "month" && !isSameMonth(day, anchorDate);

          return (
            <div
              key={dayKey}
              className={cn(
                "min-h-[140px] p-3 border bg-[#141418] flex flex-col gap-2",
                isToday ? "border-[#C87940]" : "border-white/10",
                mutedMonth && "opacity-45"
              )}
            >
              <div className="flex items-center justify-between text-xs border-b border-white/10 pb-1.5">
                <span className="uppercase tracking-[0.12em] text-[#A5A1A0]">
                  {format(day, "EEE")}
                </span>
                <span className={cn("font-medium", isToday ? "text-[#C87940]" : "text-[#F1EDE5]")}>
                  {format(day, "d")}
                </span>
              </div>

              <div className="space-y-1.5">
                {dayEvents.map((ev) => (
                  <button
                    key={ev.id}
                    type="button"
                    onClick={() => {
                      setSelectedAppt(ev);
                      setReschedDate(formatInTimeZone(new Date(ev.startAt), timezone, "yyyy-MM-dd"));
                      setReschedStylistId(ev.stylistId);
                    }}
                    className="w-full text-left p-2 bg-[#19191E] border border-white/10 hover:border-[#C87940] text-xs space-y-0.5 cursor-pointer transition-colors"
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-mono text-[10px] text-[#C6A574]">
                        {formatInTimeZone(new Date(ev.startAt), timezone, "h:mm a")}
                      </span>
                      <span className="text-[9px] uppercase text-[#A5A1A0]">{ev.status}</span>
                    </div>
                    <p className="text-[#F1EDE5] font-medium truncate">{ev.customerName}</p>
                    <p className="text-[11px] text-[#A5A1A0] truncate">{ev.serviceName}</p>
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      <Modal
        open={Boolean(selectedAppt)}
        onClose={() => setSelectedAppt(null)}
        title={selectedAppt ? `${selectedAppt.bookingRef} — ${selectedAppt.customerName}` : undefined}
        description={selectedAppt?.serviceName}
      >
        {selectedAppt && (
          <div className="space-y-5">
            <div className="flex items-center justify-between text-sm">
              <span className="text-[#A5A1A0]">
                {formatInTimeZone(new Date(selectedAppt.startAt), timezone, "EEE, MMM d · h:mm a")} ·{" "}
                {selectedAppt.stylistName}
              </span>
              <Badge>{selectedAppt.status}</Badge>
            </div>

            <div className="p-4 bg-[#19191E] border border-white/10 space-y-4">
              <h3 className="eyebrow-label">Validated Reschedule</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <Label>Artist</Label>
                  <Select
                    value={reschedStylistId}
                    onChange={(e) => setReschedStylistId(e.target.value)}
                  >
                    {stylists.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </Select>
                </div>
                <div>
                  <Label>Date</Label>
                  <Input
                    type="date"
                    value={reschedDate}
                    onChange={(e) => setReschedDate(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <Label>Available Open Slot</Label>
                <Select value={reschedStartIso} onChange={(e) => setReschedStartIso(e.target.value)}>
                  {reschedSlots.length === 0 ? (
                    <option value="">No valid slots on this date</option>
                  ) : (
                    reschedSlots.map((s) => (
                      <option key={s.startIso} value={s.startIso}>
                        {s.displayLabel}
                      </option>
                    ))
                  )}
                </Select>
              </div>

              <Button
                variant="primary"
                disabled={!reschedStartIso}
                isLoading={saving}
                onClick={handleValidatedReschedule}
              >
                Move Appointment
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
