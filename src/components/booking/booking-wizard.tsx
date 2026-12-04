"use client";

import * as React from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { addDays, format, startOfDay, isSameDay } from "date-fns";
import { formatInTimeZone } from "date-fns-tz";
import { toast } from "sonner";
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  Clock,
  MessageCircle,
  Sparkles,
  UserCheck,
  AlertCircle,
} from "lucide-react";
import type {
  AvailableSlot,
  BusinessHourItem,
  PublicBusinessSettings,
  PublicServiceItem,
  PublicStylistItem,
} from "@/types";
import { buildWhatsAppUrl, formatCurrency, formatDuration } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { FieldError, Input, Label, Select, Textarea } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";

const customerStepSchema = z.object({
  fullName: z.string().trim().min(2, "Full name must be at least 2 characters.").max(100),
  email: z.string().trim().email("Please enter a valid email address.").max(160),
  phone: z
    .string()
    .trim()
    .regex(/^[+\d][\d\s()-]{7,18}$/, "Please enter a valid phone number."),
  preferredContact: z.enum(["EMAIL", "WHATSAPP", "PHONE"]),
  notes: z.string().trim().max(500).optional(),
  acceptedPolicy: z.literal(true, {
    errorMap: () => ({ message: "Please accept the studio booking policy to proceed." }),
  }),
  paymentChoice: z.enum(["PAY_AT_SALON", "ONLINE"]).optional(),
});

type CustomerStepValues = z.infer<typeof customerStepSchema>;

interface BookingConfirmationData {
  bookingRef: string;
  status: string;
  manageToken: string;
  priceMinor: number;
  depositRequiredMinor: number;
  currency: string;
  stylistName: string;
  serviceName: string;
  emailDelivered: boolean;
  dateStr: string;
  slotLabel: string;
  startIso: string;
}

interface BookingWizardProps {
  services: PublicServiceItem[];
  stylists: PublicStylistItem[];
  hours: BusinessHourItem[];
  settings: PublicBusinessSettings;
  razorpayConfigured: boolean;
  initialServiceSlug?: string;
  initialStylistSlug?: string;
}

const STEPS = [
  { num: 1, label: "Service" },
  { num: 2, label: "Artist" },
  { num: 3, label: "Date" },
  { num: 4, label: "Time" },
  { num: 5, label: "Details" },
  { num: 6, label: "Review" },
];

export function BookingWizard({
  services,
  stylists,
  hours,
  settings,
  razorpayConfigured,
  initialServiceSlug,
  initialStylistSlug,
}: BookingWizardProps) {
  const preselectedService = services.find((s) => s.slug === initialServiceSlug) ?? null;
  const preselectedStylist = stylists.find((st) => st.slug === initialStylistSlug) ?? null;

  const [step, setStep] = React.useState<number>(
    preselectedService ? (preselectedStylist ? 3 : 2) : 1
  );
  const [selectedServiceId, setSelectedServiceId] = React.useState<string>(
    preselectedService?.id ?? ""
  );
  const [selectedStylistId, setSelectedStylistId] = React.useState<string>(
    preselectedStylist?.id ?? "any"
  );
  const [selectedDateStr, setSelectedDateStr] = React.useState<string>("");
  const [slots, setSlots] = React.useState<AvailableSlot[]>([]);
  const [slotsLoading, setSlotsLoading] = React.useState(false);
  const [slotsClosedReason, setSlotsClosedReason] = React.useState<string | null>(null);
  const [selectedSlot, setSelectedSlot] = React.useState<AvailableSlot | null>(null);
  const [submitting, setSubmitting] = React.useState(false);
  const [confirmation, setConfirmation] = React.useState<BookingConfirmationData | null>(null);

  const selectedService = services.find((s) => s.id === selectedServiceId) ?? null;
  const qualifiedStylists = React.useMemo(() => {
    if (!selectedService) return stylists;
    return stylists.filter((st) => st.serviceIds.includes(selectedService.id));
  }, [stylists, selectedService]);

  const selectedStylistObj =
    selectedStylistId === "any"
      ? null
      : qualifiedStylists.find((s) => s.id === selectedStylistId) ?? null;

  const closedDaySet = React.useMemo(() => {
    return new Set(hours.filter((h) => !h.isOpen).map((h) => h.dayOfWeek));
  }, [hours]);

  // Generate selectable date window up to maxAdvanceDays
  const calendarDates = React.useMemo(() => {
    const today = startOfDay(new Date());
    const count = Math.min(settings.maxAdvanceDays, 45);
    return Array.from({ length: count + 1 }, (_, i) => addDays(today, i));
  }, [settings.maxAdvanceDays]);

  const fetchAvailability = React.useCallback(
    async (serviceId: string, stylistId: string, dateStr: string) => {
      if (!serviceId || !dateStr) return;
      setSlotsLoading(true);
      setSlotsClosedReason(null);
      setSelectedSlot(null);
      try {
        const res = await fetch(
          `/api/availability?serviceId=${encodeURIComponent(serviceId)}&stylistId=${encodeURIComponent(
            stylistId
          )}&date=${encodeURIComponent(dateStr)}`
        );
        const data = (await res.json()) as {
          slots?: AvailableSlot[];
          isSalonClosed?: boolean;
          closedReason?: string;
          error?: string;
        };
        if (!res.ok) {
          toast.error(data.error || "Unable to load available slots.");
          setSlots([]);
          return;
        }
        setSlots(data.slots ?? []);
        if (data.isSalonClosed && data.closedReason) {
          setSlotsClosedReason(data.closedReason);
        }
      } catch {
        toast.error("Network error while fetching availability.");
        setSlots([]);
      } finally {
        setSlotsLoading(false);
      }
    },
    []
  );

  React.useEffect(() => {
    if (selectedServiceId && selectedDateStr) {
      void fetchAvailability(selectedServiceId, selectedStylistId, selectedDateStr);
    }
  }, [selectedServiceId, selectedStylistId, selectedDateStr, fetchAvailability]);

  const {
    register,
    getValues,
    trigger,
    watch,
    formState: { errors },
  } = useForm<CustomerStepValues>({
    resolver: zodResolver(customerStepSchema),
    defaultValues: {
      fullName: "",
      email: "",
      phone: "",
      preferredContact: "EMAIL",
      notes: "",
      acceptedPolicy: undefined,
      paymentChoice:
        settings.onlinePaymentsEnabled && razorpayConfigured && settings.paymentMode !== "PAY_AT_SALON"
          ? "ONLINE"
          : "PAY_AT_SALON",
    },
  });

  const customerValues = watch();

  const effectivePriceMinor = selectedService
    ? selectedService.discountedPriceMinor !== null &&
      selectedService.discountedPriceMinor < selectedService.priceMinor
      ? selectedService.discountedPriceMinor
      : selectedService.priceMinor
    : 0;

  const canPayOnline =
    settings.onlinePaymentsEnabled && razorpayConfigured && settings.paymentMode !== "PAY_AT_SALON";

  const depositDueNowMinor =
    canPayOnline && customerValues.paymentChoice === "ONLINE"
      ? settings.paymentMode === "FULL_PAYMENT"
        ? effectivePriceMinor
        : Math.round((effectivePriceMinor * settings.depositPercentage) / 100)
      : 0;

  const handleConfirmBooking = async () => {
    if (!selectedService || !selectedDateStr || !selectedSlot) return;
    const valid = await trigger();
    if (!valid) {
      setStep(5);
      return;
    }

    const values = getValues();
    setSubmitting(true);
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          serviceId: selectedService.id,
          stylistId: selectedStylistId,
          date: selectedDateStr,
          startIso: selectedSlot.startIso,
          fullName: values.fullName,
          email: values.email,
          phone: values.phone,
          preferredContact: values.preferredContact,
          notes: values.notes || "",
          acceptedPolicy: values.acceptedPolicy,
          paymentChoice: values.paymentChoice || "PAY_AT_SALON",
        }),
      });

      const data = (await res.json()) as {
        error?: string;
        code?: string;
        bookingRef?: string;
        status?: string;
        manageToken?: string;
        priceMinor?: number;
        depositRequiredMinor?: number;
        currency?: string;
        stylistName?: string;
        serviceName?: string;
        emailDelivered?: boolean;
        razorpayOrder?: {
          orderId: string;
          amountMinor: number;
          currency: string;
          keyId: string;
        } | null;
      };

      if (!res.ok) {
        if (res.status === 409) {
          toast.error(data.error || "Slot no longer available. Please choose another time.");
          setStep(4);
          void fetchAvailability(selectedService.id, selectedStylistId, selectedDateStr);
          return;
        }
        toast.error(data.error || "Could not complete booking.");
        return;
      }

      // If Razorpay order is required, launch Razorpay modal or handle cleanly
      if (data.razorpayOrder && typeof window !== "undefined") {
        const RazorpayCtor = (
          window as unknown as {
            Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
          }
        ).Razorpay;

        if (!RazorpayCtor) {
          toast.error(
            "Online payment widget failed to load. Your slot is held briefly—please refresh or contact the studio."
          );
          return;
        }

        const rzp = new RazorpayCtor({
          key: data.razorpayOrder.keyId,
          amount: data.razorpayOrder.amountMinor,
          currency: data.razorpayOrder.currency,
          name: settings.salonName,
          description: `${data.serviceName} (${data.bookingRef})`,
          order_id: data.razorpayOrder.orderId,
          prefill: {
            name: values.fullName,
            email: values.email,
            contact: values.phone,
          },
          handler: async (resp: {
            razorpay_order_id: string;
            razorpay_payment_id: string;
            razorpay_signature: string;
          }) => {
            const verifyRes = await fetch("/api/payments/verify", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                bookingRef: data.bookingRef,
                manageToken: data.manageToken,
                razorpayOrderId: resp.razorpay_order_id,
                razorpayPaymentId: resp.razorpay_payment_id,
                razorpaySignature: resp.razorpay_signature,
              }),
            });
            const verifyData = (await verifyRes.json()) as { verified?: boolean; status?: string };
            if (!verifyRes.ok || !verifyData.verified) {
              toast.error("Payment signature verification failed. Please contact the studio.");
              return;
            }
            setConfirmation({
              bookingRef: data.bookingRef!,
              status: verifyData.status || "CONFIRMED",
              manageToken: data.manageToken!,
              priceMinor: data.priceMinor ?? effectivePriceMinor,
              depositRequiredMinor: data.depositRequiredMinor ?? 0,
              currency: data.currency ?? settings.currency,
              stylistName: data.stylistName!,
              serviceName: data.serviceName!,
              emailDelivered: true,
              dateStr: selectedDateStr,
              slotLabel: selectedSlot.displayLabel,
              startIso: selectedSlot.startIso,
            });
          },
        });
        rzp.open();
        return;
      }

      setConfirmation({
        bookingRef: data.bookingRef!,
        status: data.status!,
        manageToken: data.manageToken!,
        priceMinor: data.priceMinor ?? effectivePriceMinor,
        depositRequiredMinor: data.depositRequiredMinor ?? 0,
        currency: data.currency ?? settings.currency,
        stylistName: data.stylistName!,
        serviceName: data.serviceName!,
        emailDelivered: Boolean(data.emailDelivered),
        dateStr: selectedDateStr,
        slotLabel: selectedSlot.displayLabel,
        startIso: selectedSlot.startIso,
      });
      toast.success("Reservation recorded cleanly.");
    } catch {
      toast.error("Network error while submitting reservation.");
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmation) {
    const whatsappSummary = buildWhatsAppUrl(
      settings.whatsappNumber,
      `Hi ${settings.salonName}, I just reserved ${confirmation.serviceName} with ${confirmation.stylistName} on ${confirmation.dateStr} at ${confirmation.slotLabel} (Ref: ${confirmation.bookingRef}).`
    );

    return (
      <div className="max-w-2xl mx-auto bg-[#141418] border border-white/15 p-8 sm:p-12 space-y-8">
        <div className="space-y-3 border-b border-white/10 pb-6">
          <Badge variant={confirmation.status === "CONFIRMED" ? "success" : "warning"}>
            {confirmation.status === "CONFIRMED" ? "Confirmed" : "Awaiting Studio Confirmation"}
          </Badge>
          <h2 className="font-display text-4xl sm:text-5xl text-[#F1EDE5]">
            {confirmation.status === "CONFIRMED"
              ? "Your seat is reserved."
              : "Request received."}
          </h2>
          <p className="text-sm text-[#A5A1A0]">
            Booking Reference:{" "}
            <strong className="text-[#C6A574] font-mono tracking-wider">
              {confirmation.bookingRef}
            </strong>
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 text-sm">
          <div>
            <span className="eyebrow-label block mb-1">Service</span>
            <p className="text-[#F1EDE5]">{confirmation.serviceName}</p>
          </div>
          <div>
            <span className="eyebrow-label block mb-1">Artist</span>
            <p className="text-[#F1EDE5]">{confirmation.stylistName}</p>
          </div>
          <div>
            <span className="eyebrow-label block mb-1">Date &amp; Time</span>
            <p className="text-[#F1EDE5]">
              {formatInTimeZone(new Date(confirmation.startIso), settings.timezone, "EEE, MMM d, yyyy")}{" "}
              at {confirmation.slotLabel}
            </p>
          </div>
          <div>
            <span className="eyebrow-label block mb-1">Estimated Total</span>
            <p className="text-[#F1EDE5]">
              {formatCurrency(confirmation.priceMinor, confirmation.currency)}
            </p>
          </div>
        </div>

        {!confirmation.emailDelivered && (
          <div className="p-4 bg-[#D69E4E]/10 border border-[#D69E4E]/35 flex items-start gap-3 text-xs text-[#ECC078]">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              Your appointment is saved in our calendar, though email delivery is currently pending
              configuration or retry. Please bookmark your management link below.
            </span>
          </div>
        )}

        <div className="flex flex-wrap gap-3 pt-4 border-t border-white/10">
          <Link
            href={`/booking/manage/${confirmation.manageToken}`}
            className="inline-flex items-center gap-2 bg-[#C87940] hover:bg-[#D88A50] text-[#0A0A0C] px-6 py-3 text-xs uppercase tracking-[0.16em] font-semibold rounded-[2px]"
          >
            <span>Manage / Reschedule</span>
          </Link>

          <a
            href={`/api/bookings/manage/${confirmation.manageToken}/ics`}
            className="inline-flex items-center gap-2 border border-white/20 hover:border-[#C87940] text-[#F1EDE5] px-5 py-3 text-xs uppercase tracking-[0.16em] rounded-[2px]"
          >
            <Calendar className="h-3.5 w-3.5 text-[#C6A574]" aria-hidden="true" />
            <span>Add to Calendar</span>
          </a>

          <a
            href={whatsappSummary}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 border border-white/20 hover:border-[#C87940] text-[#F1EDE5] px-5 py-3 text-xs uppercase tracking-[0.16em] rounded-[2px]"
          >
            <MessageCircle className="h-3.5 w-3.5 text-[#C87940]" aria-hidden="true" />
            <span>WhatsApp Studio</span>
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-10">
      {/* Progress Bar */}
      <nav aria-label="Booking Steps" className="border-y border-white/10 py-4 overflow-x-auto">
        <ol className="flex items-center justify-between min-w-[540px] gap-2">
          {STEPS.map((s) => {
            const isActive = step === s.num;
            const isComplete = step > s.num;
            const canJump =
              s.num === 1 ||
              (s.num === 2 && Boolean(selectedServiceId)) ||
              (s.num === 3 && Boolean(selectedServiceId)) ||
              (s.num === 4 && Boolean(selectedServiceId && selectedDateStr)) ||
              (s.num === 5 && Boolean(selectedServiceId && selectedDateStr && selectedSlot));

            return (
              <li key={s.num} className="flex items-center gap-2.5">
                <button
                  type="button"
                  disabled={!canJump}
                  onClick={() => canJump && setStep(s.num)}
                  className={cn(
                    "inline-flex items-center gap-2 text-xs uppercase tracking-[0.16em] transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-40",
                    isActive
                      ? "text-[#C87940] font-semibold"
                      : isComplete
                        ? "text-[#F1EDE5]"
                        : "text-[#726E6D]"
                  )}
                >
                  <span
                    className={cn(
                      "h-6 w-6 rounded-full border flex items-center justify-center text-[10px]",
                      isActive
                        ? "border-[#C87940] bg-[#C87940] text-[#0A0A0C]"
                        : isComplete
                          ? "border-[#C6A574] text-[#C6A574]"
                          : "border-white/15 text-[#726E6D]"
                    )}
                  >
                    {isComplete ? <Check className="h-3 w-3" /> : s.num}
                  </span>
                  <span>{s.label}</span>
                </button>
              </li>
            );
          })}
        </ol>
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <div className="lg:col-span-8 bg-[#141418] border border-white/12 p-6 sm:p-8">
          {/* STEP 1: SERVICE */}
          {step === 1 && (
            <div className="space-y-6">
              <div>
                <span className="eyebrow-label block mb-1">Step 01</span>
                <h2 className="font-display text-3xl text-[#F1EDE5]">Choose Your Ritual</h2>
              </div>

              <div className="grid grid-cols-1 gap-4">
                {services.map((service) => {
                  const active = selectedServiceId === service.id;
                  const price =
                    service.discountedPriceMinor !== null &&
                    service.discountedPriceMinor < service.priceMinor
                      ? service.discountedPriceMinor
                      : service.priceMinor;

                  return (
                    <button
                      key={service.id}
                      type="button"
                      onClick={() => {
                        setSelectedServiceId(service.id);
                        setSelectedStylistId("any");
                        setSelectedSlot(null);
                        setStep(2);
                      }}
                      className={cn(
                        "w-full text-left p-5 border transition-colors cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-4",
                        active
                          ? "bg-[#19191E] border-[#C87940]"
                          : "bg-[#0F0F13] border-white/10 hover:border-white/25"
                      )}
                    >
                      <div className="space-y-1.5">
                        <span className="text-[10px] uppercase tracking-[0.18em] text-[#C6A574]">
                          {service.categoryName}
                        </span>
                        <h3 className="font-display text-2xl text-[#F1EDE5]">{service.name}</h3>
                        <p className="text-sm text-[#A5A1A0] line-clamp-2 max-w-xl">
                          {service.description}
                        </p>
                      </div>
                      <div className="sm:text-right shrink-0 space-y-1">
                        <p className="text-base font-medium text-[#F1EDE5]">
                          {formatCurrency(price, settings.currency)}
                        </p>
                        <p className="text-xs text-[#A5A1A0]">
                          {formatDuration(service.durationMinutes)}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* STEP 2: STYLIST */}
          {step === 2 && (
            <div className="space-y-6">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <span className="eyebrow-label block mb-1">Step 02</span>
                  <h2 className="font-display text-3xl text-[#F1EDE5]">Select Your Artist</h2>
                </div>
                <Button variant="ghost" size="sm" onClick={() => setStep(1)}>
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>Change Service</span>
                </Button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedStylistId("any");
                    setSelectedSlot(null);
                    setStep(3);
                  }}
                  className={cn(
                    "text-left p-5 border transition-colors cursor-pointer space-y-2",
                    selectedStylistId === "any"
                      ? "bg-[#19191E] border-[#C87940]"
                      : "bg-[#0F0F13] border-white/10 hover:border-white/25"
                  )}
                >
                  <div className="flex items-center justify-between">
                    <Sparkles className="h-4 w-4 text-[#C87940]" aria-hidden="true" />
                    <Badge variant="champagne">Fastest Availability</Badge>
                  </div>
                  <h3 className="font-display text-2xl text-[#F1EDE5]">Any Available Artist</h3>
                  <p className="text-xs text-[#A5A1A0] leading-relaxed">
                    Shows all open studio slots across artists qualified for{" "}
                    {selectedService?.name}.
                  </p>
                </button>

                {qualifiedStylists.map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => {
                      setSelectedStylistId(st.id);
                      setSelectedSlot(null);
                      setStep(3);
                    }}
                    className={cn(
                      "text-left p-5 border transition-colors cursor-pointer space-y-2",
                      selectedStylistId === st.id
                        ? "bg-[#19191E] border-[#C87940]"
                        : "bg-[#0F0F13] border-white/10 hover:border-white/25"
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <UserCheck className="h-4 w-4 text-[#C6A574]" aria-hidden="true" />
                      {st.nextAvailableLabel && (
                        <span className="text-[10px] uppercase tracking-[0.14em] text-[#6ED29D]">
                          {st.nextAvailableLabel}
                        </span>
                      )}
                    </div>
                    <h3 className="font-display text-2xl text-[#F1EDE5]">{st.name}</h3>
                    <p className="text-xs text-[#A5A1A0]">{st.role}</p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* STEP 3: DATE */}
          {step === 3 && (
            <div className="space-y-6">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <span className="eyebrow-label block mb-1">Step 03</span>
                  <h2 className="font-display text-3xl text-[#F1EDE5]">Choose a Date</h2>
                  <p className="text-xs text-[#A5A1A0] mt-1">
                    Studio local timezone: {settings.timezone}
                  </p>
                </div>
                <Button variant="ghost" size="sm" onClick={() => setStep(2)}>
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>Back</span>
                </Button>
              </div>

              <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-6 gap-2.5">
                {calendarDates.map((d) => {
                  const dateStr = formatInTimeZone(d, settings.timezone, "yyyy-MM-dd");
                  const dayOfWeek = d.getDay();
                  const isClosed = closedDaySet.has(dayOfWeek);
                  const isSelected = selectedDateStr === dateStr;
                  const isToday = isSameDay(d, new Date());

                  return (
                    <button
                      key={dateStr}
                      type="button"
                      disabled={isClosed}
                      onClick={() => {
                        setSelectedDateStr(dateStr);
                        setStep(4);
                      }}
                      className={cn(
                        "p-3 border text-center transition-colors cursor-pointer rounded-[2px]",
                        "disabled:opacity-30 disabled:cursor-not-allowed",
                        isSelected
                          ? "bg-[#C87940] text-[#0A0A0C] border-[#C87940] font-semibold"
                          : "bg-[#0F0F13] text-[#F1EDE5] border-white/12 hover:border-[#C6A574]"
                      )}
                    >
                      <span className="block text-[10px] uppercase tracking-[0.14em] opacity-75">
                        {isToday ? "Today" : format(d, "EEE")}
                      </span>
                      <span className="block font-display text-2xl my-0.5">{format(d, "d")}</span>
                      <span className="block text-[10px] uppercase tracking-[0.12em] opacity-75">
                        {isClosed ? "Closed" : format(d, "MMM")}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* STEP 4: TIME SLOT */}
          {step === 4 && (
            <div className="space-y-6">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <span className="eyebrow-label block mb-1">Step 04</span>
                  <h2 className="font-display text-3xl text-[#F1EDE5]">Select an Open Time</h2>
                  <p className="text-xs text-[#A5A1A0] mt-1">
                    Showing genuine live availability for {selectedDateStr} ({settings.timezone})
                  </p>
                </div>
                <Button variant="ghost" size="sm" onClick={() => setStep(3)}>
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>Change Date</span>
                </Button>
              </div>

              {slotsLoading ? (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {Array.from({ length: 8 }).map((_, i) => (
                    <Skeleton key={i} className="h-12 w-full" />
                  ))}
                </div>
              ) : slots.length === 0 ? (
                <div className="p-8 border border-white/10 bg-[#0F0F13] text-center space-y-3">
                  <p className="font-display text-2xl text-[#F1EDE5]">No Open Slots Remaining</p>
                  <p className="text-sm text-[#A5A1A0]">
                    {slotsClosedReason ||
                      "All qualifying slots on this date are booked or outside studio notice windows."}
                  </p>
                  <Button variant="outline" size="sm" onClick={() => setStep(3)}>
                    Choose Another Date
                  </Button>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                  {slots.map((slot) => {
                    const active = selectedSlot?.startIso === slot.startIso;
                    return (
                      <button
                        key={slot.startIso}
                        type="button"
                        onClick={() => {
                          setSelectedSlot(slot);
                          setStep(5);
                        }}
                        className={cn(
                          "py-3.5 px-4 border text-sm font-medium transition-colors cursor-pointer rounded-[2px]",
                          active
                            ? "bg-[#C87940] text-[#0A0A0C] border-[#C87940]"
                            : "bg-[#0F0F13] text-[#F1EDE5] border-white/15 hover:border-[#C6A574]"
                        )}
                      >
                        {slot.displayLabel}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* STEP 5: CUSTOMER DETAILS */}
          {step === 5 && (
            <div className="space-y-6">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <span className="eyebrow-label block mb-1">Step 05</span>
                  <h2 className="font-display text-3xl text-[#F1EDE5]">Guest Details</h2>
                </div>
                <Button variant="ghost" size="sm" onClick={() => setStep(4)}>
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>Change Time</span>
                </Button>
              </div>

              <div className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <Label htmlFor="bk-fullName" required>
                      Full Name
                    </Label>
                    <Input
                      id="bk-fullName"
                      placeholder="Aarav Sharma"
                      error={errors.fullName?.message}
                      {...register("fullName")}
                    />
                    <FieldError message={errors.fullName?.message} />
                  </div>
                  <div>
                    <Label htmlFor="bk-email" required>
                      Email Address
                    </Label>
                    <Input
                      id="bk-email"
                      type="email"
                      placeholder="aarav@example.com"
                      error={errors.email?.message}
                      {...register("email")}
                    />
                    <FieldError message={errors.email?.message} />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <Label htmlFor="bk-phone" required>
                      Phone Number
                    </Label>
                    <Input
                      id="bk-phone"
                      type="tel"
                      placeholder="+91 98200 12345"
                      error={errors.phone?.message}
                      {...register("phone")}
                    />
                    <FieldError message={errors.phone?.message} />
                  </div>
                  <div>
                    <Label htmlFor="bk-contact">Preferred Contact</Label>
                    <Select id="bk-contact" {...register("preferredContact")}>
                      <option value="EMAIL">Email</option>
                      <option value="WHATSAPP">WhatsApp</option>
                      <option value="PHONE">Phone Call</option>
                    </Select>
                  </div>
                </div>

                <div>
                  <Label htmlFor="bk-notes">Consultation Notes (Optional)</Label>
                  <Textarea
                    id="bk-notes"
                    placeholder="Share hair goals, sensitivity notes, or reference ideas..."
                    error={errors.notes?.message}
                    {...register("notes")}
                  />
                  <FieldError message={errors.notes?.message} />
                </div>

                {canPayOnline && (
                  <div className="p-4 bg-[#0F0F13] border border-white/12 space-y-3">
                    <Label className="mb-1">Payment Option</Label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <label className="flex items-center gap-3 p-3 border border-white/12 cursor-pointer">
                        <input
                          type="radio"
                          value="ONLINE"
                          {...register("paymentChoice")}
                          className="accent-[#C87940]"
                        />
                        <span className="text-xs text-[#F1EDE5]">
                          {settings.paymentMode === "FULL_PAYMENT"
                            ? "Pay Full Amount Online"
                            : `Pay ${settings.depositPercentage}% Deposit Online`}
                        </span>
                      </label>
                      <label className="flex items-center gap-3 p-3 border border-white/12 cursor-pointer">
                        <input
                          type="radio"
                          value="PAY_AT_SALON"
                          {...register("paymentChoice")}
                          className="accent-[#C87940]"
                        />
                        <span className="text-xs text-[#F1EDE5]">Pay at Studio</span>
                      </label>
                    </div>
                  </div>
                )}

                <div className="p-4 bg-[#0F0F13] border border-white/10 space-y-3">
                  <p className="text-xs text-[#A5A1A0] leading-relaxed">
                    <strong className="text-[#C6A574]">Booking &amp; Cancellation Policy:</strong>{" "}
                    {settings.cancellationPolicy} {settings.lateArrivalPolicy}
                  </p>
                  <label className="flex items-start gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      className="mt-0.5 h-4 w-4 accent-[#C87940]"
                      {...register("acceptedPolicy")}
                    />
                    <span className="text-xs text-[#F1EDE5]">
                      I have read and accept the studio booking, cancellation, and arrival policies.
                    </span>
                  </label>
                  <FieldError message={errors.acceptedPolicy?.message} />
                </div>

                <div className="flex justify-end">
                  <Button
                    type="button"
                    variant="primary"
                    size="lg"
                    onClick={async () => {
                      const ok = await trigger();
                      if (ok) setStep(6);
                    }}
                  >
                    <span>Review Reservation</span>
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>
          )}

          {/* STEP 6: REVIEW */}
          {step === 6 && selectedService && selectedSlot && (
            <div className="space-y-6">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <span className="eyebrow-label block mb-1">Step 06</span>
                  <h2 className="font-display text-3xl text-[#F1EDE5]">Review &amp; Confirm</h2>
                </div>
                <Button variant="ghost" size="sm" onClick={() => setStep(5)}>
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>Edit Details</span>
                </Button>
              </div>

              <div className="divide-y divide-white/10 border-y border-white/10 text-sm">
                <div className="py-3.5 flex justify-between gap-4">
                  <span className="text-[#A5A1A0]">Service</span>
                  <span className="text-[#F1EDE5] text-right">{selectedService.name}</span>
                </div>
                <div className="py-3.5 flex justify-between gap-4">
                  <span className="text-[#A5A1A0]">Artist</span>
                  <span className="text-[#F1EDE5] text-right">
                    {selectedStylistObj ? selectedStylistObj.name : "First Available Qualified Artist"}
                  </span>
                </div>
                <div className="py-3.5 flex justify-between gap-4">
                  <span className="text-[#A5A1A0]">Date &amp; Time</span>
                  <span className="text-[#F1EDE5] text-right">
                    {selectedDateStr} · {selectedSlot.displayLabel} ({settings.timezone})
                  </span>
                </div>
                <div className="py-3.5 flex justify-between gap-4">
                  <span className="text-[#A5A1A0]">Guest</span>
                  <span className="text-[#F1EDE5] text-right">
                    {customerValues.fullName} · {customerValues.email}
                  </span>
                </div>
                <div className="py-3.5 flex justify-between gap-4">
                  <span className="text-[#A5A1A0]">Service Total</span>
                  <span className="text-[#F1EDE5] font-medium">
                    {formatCurrency(effectivePriceMinor, settings.currency)}
                  </span>
                </div>
                {depositDueNowMinor > 0 && (
                  <div className="py-3.5 flex justify-between gap-4">
                    <span className="text-[#C6A574]">Due Online Now</span>
                    <span className="text-[#C87940] font-semibold">
                      {formatCurrency(depositDueNowMinor, settings.currency)}
                    </span>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="text-xs uppercase tracking-[0.16em] text-[#A5A1A0] hover:text-[#F1EDE5] cursor-pointer"
                >
                  Modify Selections
                </button>
                <Button
                  type="button"
                  variant="primary"
                  size="lg"
                  isLoading={submitting}
                  loadingText="Securing Time..."
                  onClick={handleConfirmBooking}
                >
                  {depositDueNowMinor > 0 ? "Proceed to Payment" : "Confirm Reservation"}
                </Button>
              </div>
            </div>
          )}
        </div>

        {/* Live Summary Sidebar */}
        <aside className="lg:col-span-4 bg-[#19191E] border border-white/12 p-6 space-y-5 lg:sticky lg:top-28">
          <span className="eyebrow-label block">Reservation Summary</span>
          {selectedService ? (
            <div className="space-y-4">
              <div>
                <p className="font-display text-2xl text-[#F1EDE5]">{selectedService.name}</p>
                <p className="text-xs text-[#A5A1A0] mt-1 flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-[#C6A574]" aria-hidden="true" />
                  <span>{formatDuration(selectedService.durationMinutes)}</span>
                </p>
              </div>

              <div className="pt-4 border-t border-white/10 space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-[#A5A1A0]">Artist</span>
                  <span className="text-[#F1EDE5]">
                    {selectedStylistObj ? selectedStylistObj.name : "Any Available"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#A5A1A0]">Date</span>
                  <span className="text-[#F1EDE5]">{selectedDateStr || "Not selected"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#A5A1A0]">Time</span>
                  <span className="text-[#F1EDE5]">
                    {selectedSlot ? selectedSlot.displayLabel : "Not selected"}
                  </span>
                </div>
              </div>

              <div className="pt-4 border-t border-white/10 flex items-baseline justify-between">
                <span className="text-xs uppercase tracking-[0.16em] text-[#A5A1A0]">Total</span>
                <span className="font-display text-3xl text-[#F1EDE5]">
                  {formatCurrency(effectivePriceMinor, settings.currency)}
                </span>
              </div>
            </div>
          ) : (
            <p className="text-sm text-[#A5A1A0] leading-relaxed">
              Select a grooming ritual to view live artist availability and session pricing.
            </p>
          )}
        </aside>
      </div>
    </div>
  );
}
