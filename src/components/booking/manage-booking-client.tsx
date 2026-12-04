"use client";

import * as React from "react";
import { addDays, format, startOfDay } from "date-fns";
import { formatInTimeZone } from "date-fns-tz";
import { toast } from "sonner";
import { Calendar, Clock, MessageCircle, RefreshCw, XCircle } from "lucide-react";
import type { AvailableSlot } from "@/types";
import { buildWhatsAppUrl, formatCurrency, formatDuration } from "@/lib/utils/format";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label, Textarea } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";

interface ManagedAppointmentData {
  appointment: {
    id: string;
    bookingRef: string;
    status: string;
    startAt: string;
    endAt: string;
    priceMinor: number;
    depositRequiredMinor: number;
    currency: string;
    notes: string | null;
    service: { id: string; name: string; durationMinutes: number };
    stylist: { id: string; name: string; role: string };
    customer: { fullName: string; email: string };
  };
  policies: {
    canCancel: boolean;
    canReschedule: boolean;
    cancellationPolicy: string;
    reschedulingPolicy: string;
    timezone: string;
    salonName: string;
    salonPhone: string;
    whatsappNumber: string;
    salonAddress: string;
  };
}

export function ManageBookingClient({ token }: { token: string }) {
  const [data, setData] = React.useState<ManagedAppointmentData | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  const [mode, setMode] = React.useState<"view" | "reschedule" | "cancel">("view");
  const [cancelReason, setCancelReason] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);

  const [rescheduleDate, setRescheduleDate] = React.useState("");
  const [slots, setSlots] = React.useState<AvailableSlot[]>([]);
  const [slotsLoading, setSlotsLoading] = React.useState(false);
  const [selectedNewSlot, setSelectedNewSlot] = React.useState<AvailableSlot | null>(null);

  const loadAppointment = React.useCallback(async () => {
    try {
      const res = await fetch(`/api/bookings/manage/${encodeURIComponent(token)}`);
      const body = (await res.json()) as ManagedAppointmentData & { error?: string };
      if (!res.ok) {
        setErrorMsg(body.error || "Unable to locate this reservation.");
        setData(null);
        return;
      }
      setData(body);
      setErrorMsg(null);
    } catch {
      setErrorMsg("Network error loading reservation.");
    } finally {
      setLoading(false);
    }
  }, [token]);

  React.useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch(`/api/bookings/manage/${encodeURIComponent(token)}`);
        const body = (await res.json()) as ManagedAppointmentData & { error?: string };
        if (!active) return;
        if (!res.ok) {
          setErrorMsg(body.error || "Unable to locate this reservation.");
          setData(null);
        } else {
          setData(body);
          setErrorMsg(null);
        }
      } catch {
        if (active) setErrorMsg("Network error loading reservation.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [token]);

  const upcomingDates = React.useMemo(() => {
    const start = startOfDay(new Date());
    return Array.from({ length: 21 }, (_, i) => addDays(start, i));
  }, []);

  React.useEffect(() => {
    if (!data || !rescheduleDate) return;
    const run = async () => {
      setSlotsLoading(true);
      setSelectedNewSlot(null);
      try {
        const res = await fetch(
          `/api/availability?serviceId=${encodeURIComponent(
            data.appointment.service.id
          )}&stylistId=${encodeURIComponent(
            data.appointment.stylist.id
          )}&date=${encodeURIComponent(rescheduleDate)}&excludeAppointmentId=${encodeURIComponent(
            data.appointment.id
          )}`
        );
        const body = (await res.json()) as { slots?: AvailableSlot[] };
        setSlots(body.slots ?? []);
      } catch {
        setSlots([]);
      } finally {
        setSlotsLoading(false);
      }
    };
    void run();
  }, [data, rescheduleDate]);

  const handleCancel = async () => {
    setSubmitting(true);
    try {
      const res = await fetch(`/api/bookings/manage/${encodeURIComponent(token)}/cancel`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: cancelReason }),
      });
      const body = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast.error(body.error || "Cancellation failed.");
        return;
      }
      toast.success("Appointment cancelled and slot released.");
      setMode("view");
      await loadAppointment();
    } catch {
      toast.error("Network error while cancelling.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleReschedule = async () => {
    if (!selectedNewSlot) return;
    setSubmitting(true);
    try {
      const res = await fetch(`/api/bookings/manage/${encodeURIComponent(token)}/reschedule`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ startIso: selectedNewSlot.startIso }),
      });
      const body = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast.error(body.error || "Unable to reschedule.");
        return;
      }
      toast.success("Appointment rescheduled cleanly.");
      setMode("view");
      await loadAppointment();
    } catch {
      toast.error("Network error while rescheduling.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-2xl mx-auto bg-[#141418] border border-white/12 p-8 space-y-4">
        <Skeleton className="h-8 w-1/2" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-12 w-full" />
      </div>
    );
  }

  if (errorMsg || !data) {
    return (
      <div className="max-w-xl mx-auto bg-[#141418] border border-white/12 p-8 text-center space-y-4">
        <h2 className="font-display text-3xl text-[#F1EDE5]">Link Unavailable</h2>
        <p className="text-sm text-[#A5A1A0]">{errorMsg}</p>
      </div>
    );
  }

  const { appointment, policies } = data;
  const formattedDate = formatInTimeZone(
    new Date(appointment.startAt),
    policies.timezone,
    "EEEE, MMMM d, yyyy"
  );
  const formattedTime = formatInTimeZone(
    new Date(appointment.startAt),
    policies.timezone,
    "h:mm a zzz"
  );

  const whatsappUrl = buildWhatsAppUrl(
    policies.whatsappNumber,
    `Hi ${policies.salonName}, I need assistance with booking ${appointment.bookingRef}.`
  );

  return (
    <div className="max-w-3xl mx-auto bg-[#141418] border border-white/12 p-6 sm:p-10 space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4 pb-6 border-b border-white/10">
        <div>
          <span className="eyebrow-label block mb-2">Reservation {appointment.bookingRef}</span>
          <h1 className="font-display text-3xl sm:text-4xl text-[#F1EDE5]">
            {appointment.service.name}
          </h1>
          <p className="text-sm text-[#A5A1A0] mt-1">
            Guest: {appointment.customer.fullName} · With {appointment.stylist.name}
          </p>
        </div>
        <Badge
          variant={
            appointment.status === "CONFIRMED"
              ? "success"
              : appointment.status === "CANCELLED" || appointment.status === "REJECTED"
                ? "error"
                : "warning"
          }
        >
          {appointment.status}
        </Badge>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 text-sm">
        <div className="p-4 bg-[#19191E] border border-white/10">
          <span className="eyebrow-label block mb-1">Date</span>
          <p className="text-[#F1EDE5]">{formattedDate}</p>
        </div>
        <div className="p-4 bg-[#19191E] border border-white/10">
          <span className="eyebrow-label block mb-1">Time</span>
          <p className="text-[#F1EDE5]">{formattedTime}</p>
        </div>
        <div className="p-4 bg-[#19191E] border border-white/10">
          <span className="eyebrow-label block mb-1">Duration &amp; Total</span>
          <p className="text-[#F1EDE5] flex items-center gap-2">
            <Clock className="h-3.5 w-3.5 text-[#C6A574]" />
            {formatDuration(appointment.service.durationMinutes)} ·{" "}
            {formatCurrency(appointment.priceMinor, appointment.currency)}
          </p>
        </div>
      </div>

      {mode === "view" && (
        <div className="space-y-6">
          <div className="flex flex-wrap gap-3">
            {policies.canReschedule && (
              <Button variant="primary" onClick={() => setMode("reschedule")}>
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Reschedule</span>
              </Button>
            )}
            {policies.canCancel && (
              <Button variant="outline" onClick={() => setMode("cancel")}>
                <XCircle className="h-3.5 w-3.5" />
                <span>Cancel Appointment</span>
              </Button>
            )}
            <a
              href={`/api/bookings/manage/${encodeURIComponent(token)}/ics`}
              className="inline-flex items-center gap-2 border border-white/20 hover:border-[#C87940] px-5 py-2.5 text-xs uppercase tracking-[0.14em] text-[#F1EDE5]"
            >
              <Calendar className="h-3.5 w-3.5 text-[#C6A574]" />
              <span>Download .ICS</span>
            </a>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 border border-white/20 hover:border-[#C87940] px-5 py-2.5 text-xs uppercase tracking-[0.14em] text-[#F1EDE5]"
            >
              <MessageCircle className="h-3.5 w-3.5 text-[#C87940]" />
              <span>Contact Studio</span>
            </a>
          </div>

          <div className="p-4 bg-[#0F0F13] border border-white/10 text-xs text-[#A5A1A0] space-y-1.5">
            <p>
              <strong className="text-[#C6A574]">Cancellation Policy:</strong>{" "}
              {policies.cancellationPolicy}
            </p>
            <p>
              <strong className="text-[#C6A574]">Rescheduling Policy:</strong>{" "}
              {policies.reschedulingPolicy}
            </p>
          </div>
        </div>
      )}

      {mode === "reschedule" && (
        <div className="p-6 bg-[#19191E] border border-white/12 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl text-[#F1EDE5]">Select New Date &amp; Time</h2>
            <Button variant="ghost" size="sm" onClick={() => setMode("view")}>
              Cancel
            </Button>
          </div>

          <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
            {upcomingDates.map((d) => {
              const dStr = formatInTimeZone(d, policies.timezone, "yyyy-MM-dd");
              return (
                <button
                  key={dStr}
                  type="button"
                  onClick={() => setRescheduleDate(dStr)}
                  className={`p-2.5 border text-center cursor-pointer text-xs ${
                    rescheduleDate === dStr
                      ? "bg-[#C87940] text-[#0A0A0C] border-[#C87940] font-semibold"
                      : "bg-[#141418] text-[#F1EDE5] border-white/12 hover:border-[#C6A574]"
                  }`}
                >
                  <span className="block opacity-75">{format(d, "EEE")}</span>
                  <span className="block font-display text-lg">{format(d, "d")}</span>
                </button>
              );
            })}
          </div>

          {rescheduleDate && (
            <div className="space-y-3">
              {slotsLoading ? (
                <Skeleton className="h-12 w-full" />
              ) : slots.length === 0 ? (
                <p className="text-sm text-[#A5A1A0]">No open times on {rescheduleDate}.</p>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {slots.map((s) => (
                    <button
                      key={s.startIso}
                      type="button"
                      onClick={() => setSelectedNewSlot(s)}
                      className={`py-2.5 px-3 border text-xs cursor-pointer ${
                        selectedNewSlot?.startIso === s.startIso
                          ? "bg-[#C87940] text-[#0A0A0C] border-[#C87940] font-semibold"
                          : "bg-[#141418] text-[#F1EDE5] border-white/15"
                      }`}
                    >
                      {s.displayLabel}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          <Button
            variant="primary"
            disabled={!selectedNewSlot}
            isLoading={submitting}
            onClick={handleReschedule}
          >
            Confirm New Time
          </Button>
        </div>
      )}

      {mode === "cancel" && (
        <div className="p-6 bg-[#19191E] border border-[#D95D5B]/40 space-y-5">
          <h2 className="font-display text-2xl text-[#F1EDE5]">Confirm Cancellation</h2>
          <p className="text-sm text-[#A5A1A0]">
            Your reserved time slot will be released immediately.
          </p>
          <div>
            <Label htmlFor="cancel-reason">Reason (Optional)</Label>
            <Textarea
              id="cancel-reason"
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder="Schedule change, travel, etc."
            />
          </div>
          <div className="flex gap-3">
            <Button variant="primary" isLoading={submitting} onClick={handleCancel}>
              Confirm Cancellation
            </Button>
            <Button variant="ghost" onClick={() => setMode("view")}>
              Keep Reservation
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
