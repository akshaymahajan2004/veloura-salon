"use client";

import * as React from "react";
import { formatInTimeZone } from "date-fns-tz";
import { toast } from "sonner";
import { Plus, Search } from "lucide-react";
import { formatCurrency } from "@/lib/utils/format";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { EmptyState } from "@/components/ui/empty-state";
import type { AvailableSlot } from "@/types";

interface BookingRow {
  id: string;
  bookingRef: string;
  status: string;
  startAt: string;
  endAt: string;
  priceMinor: number;
  currency: string;
  notes: string | null;
  internalNotes: string | null;
  customer: { fullName: string; email: string; phone: string };
  service: { id: string; name: string };
  stylist: { id: string; name: string };
}

interface OptionItem {
  id: string;
  name: string;
}

interface BookingsManagerProps {
  timezone: string;
  services: OptionItem[];
  stylists: OptionItem[];
}

export function BookingsManager({ timezone, services, stylists }: BookingsManagerProps) {
  const [bookings, setBookings] = React.useState<BookingRow[]>([]);
  const [total, setTotal] = React.useState(0);
  const [page, setPage] = React.useState(1);
  const [loading, setLoading] = React.useState(true);

  const [search, setSearch] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState("");
  const [stylistFilter, setStylistFilter] = React.useState("");
  const [serviceFilter, setServiceFilter] = React.useState("");

  const [selected, setSelected] = React.useState<BookingRow | null>(null);
  const [internalNotesDraft, setInternalNotesDraft] = React.useState("");
  const [saving, setSaving] = React.useState(false);

  // Manual Booking Modal
  const [manualOpen, setManualOpen] = React.useState(false);
  const [mServiceId, setMServiceId] = React.useState(services[0]?.id ?? "");
  const [mStylistId, setMStylistId] = React.useState(stylists[0]?.id ?? "");
  const [mDate, setMDate] = React.useState(() =>
    formatInTimeZone(new Date(), timezone, "yyyy-MM-dd")
  );
  const [mSlots, setMSlots] = React.useState<AvailableSlot[]>([]);
  const [mStartIso, setMStartIso] = React.useState("");
  const [mName, setMName] = React.useState("");
  const [mEmail, setMEmail] = React.useState("");
  const [mPhone, setMPhone] = React.useState("");

  const loadBookings = React.useCallback(async () => {
    try {
      const qs = new URLSearchParams();
      qs.set("page", String(page));
      qs.set("limit", "20");
      if (search.trim()) qs.set("search", search.trim());
      if (statusFilter) qs.set("status", statusFilter);
      if (stylistFilter) qs.set("stylistId", stylistFilter);
      if (serviceFilter) qs.set("serviceId", serviceFilter);

      const res = await fetch(`/api/admin/bookings?${qs.toString()}`);
      const data = (await res.json()) as { bookings?: BookingRow[]; total?: number };
      setBookings(data.bookings ?? []);
      setTotal(data.total ?? 0);
    } catch {
      toast.error("Failed to load bookings.");
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter, stylistFilter, serviceFilter]);

  React.useEffect(() => {
    let active = true;
    (async () => {
      try {
        const qs = new URLSearchParams();
        qs.set("page", String(page));
        qs.set("limit", "20");
        if (search.trim()) qs.set("search", search.trim());
        if (statusFilter) qs.set("status", statusFilter);
        if (stylistFilter) qs.set("stylistId", stylistFilter);
        if (serviceFilter) qs.set("serviceId", serviceFilter);

        const res = await fetch(`/api/admin/bookings?${qs.toString()}`);
        const data = (await res.json()) as { bookings?: BookingRow[]; total?: number };
        if (!active) return;
        setBookings(data.bookings ?? []);
        setTotal(data.total ?? 0);
      } catch {
        if (active) toast.error("Failed to load bookings.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [page, search, statusFilter, stylistFilter, serviceFilter]);

  React.useEffect(() => {
    if (!manualOpen || !mServiceId || !mDate) return;
    const run = async () => {
      const res = await fetch(
        `/api/availability?serviceId=${encodeURIComponent(mServiceId)}&stylistId=${encodeURIComponent(
          mStylistId || "any"
        )}&date=${encodeURIComponent(mDate)}`
      );
      const data = (await res.json()) as { slots?: AvailableSlot[] };
      setMSlots(data.slots ?? []);
      setMStartIso(data.slots?.[0]?.startIso ?? "");
    };
    void run();
  }, [manualOpen, mServiceId, mStylistId, mDate]);

  const updateBooking = async (
    id: string,
    payload: { status?: string; internalNotes?: string },
    confirmMsg?: string
  ) => {
    if (confirmMsg && !window.confirm(confirmMsg)) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/bookings/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { error?: string; appointment?: BookingRow };
      if (!res.ok) {
        toast.error(data.error || "Update failed.");
        return;
      }
      toast.success("Appointment updated.");
      if (data.appointment) {
        setSelected(data.appointment);
      }
      await loadBookings();
    } finally {
      setSaving(false);
    }
  };

  const handleManualCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mStartIso) {
      toast.error("Please choose an open time slot.");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/admin/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          serviceId: mServiceId,
          stylistId: mStylistId || "any",
          date: mDate,
          startIso: mStartIso,
          fullName: mName,
          email: mEmail,
          phone: mPhone,
        }),
      });
      const data = (await res.json()) as { error?: string; bookingRef?: string };
      if (!res.ok) {
        toast.error(data.error || "Failed to create booking.");
        return;
      }
      toast.success(`Manual booking ${data.bookingRef} created.`);
      setManualOpen(false);
      setMName("");
      setMEmail("");
      setMPhone("");
      await loadBookings();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-6">
        <div>
          <span className="eyebrow-label block">Reservations</span>
          <h1 className="font-display text-4xl text-[#F1EDE5] mt-1">Booking Ledger</h1>
        </div>
        <Button variant="primary" onClick={() => setManualOpen(true)}>
          <Plus className="h-4 w-4" />
          <span>New Manual Booking</span>
        </Button>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative">
          <Search className="h-4 w-4 text-[#726E6D] absolute left-3 top-3.5" />
          <Input
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            placeholder="Search guest or ref..."
            className="pl-9"
          />
        </div>
        <Select
          value={statusFilter}
          onChange={(e) => {
            setPage(1);
            setStatusFilter(e.target.value);
          }}
        >
          <option value="">All Statuses</option>
          <option value="PENDING">Pending</option>
          <option value="CONFIRMED">Confirmed</option>
          <option value="COMPLETED">Completed</option>
          <option value="CANCELLED">Cancelled</option>
          <option value="NO_SHOW">No Show</option>
          <option value="REJECTED">Rejected</option>
        </Select>
        <Select
          value={stylistFilter}
          onChange={(e) => {
            setPage(1);
            setStylistFilter(e.target.value);
          }}
        >
          <option value="">All Artists</option>
          {stylists.map((st) => (
            <option key={st.id} value={st.id}>
              {st.name}
            </option>
          ))}
        </Select>
        <Select
          value={serviceFilter}
          onChange={(e) => {
            setPage(1);
            setServiceFilter(e.target.value);
          }}
        >
          <option value="">All Services</option>
          {services.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </Select>
      </div>

      {loading ? (
        <div className="p-8 bg-[#141418] border border-white/12 text-sm text-[#A5A1A0]">
          Loading reservations...
        </div>
      ) : bookings.length === 0 ? (
        <EmptyState
          title="No Matching Bookings"
          description="Try clearing filters or create a manual reservation."
        />
      ) : (
        <div className="bg-[#141418] border border-white/12 divide-y divide-white/10">
          {bookings.map((b) => (
            <div
              key={b.id}
              className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-white/[0.02]"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="font-mono text-xs text-[#C6A574]">{b.bookingRef}</span>
                  <Badge
                    variant={
                      b.status === "CONFIRMED" || b.status === "COMPLETED"
                        ? "success"
                        : b.status === "CANCELLED" || b.status === "REJECTED"
                          ? "error"
                          : "warning"
                    }
                  >
                    {b.status}
                  </Badge>
                  <span className="text-xs text-[#A5A1A0]">
                    {formatInTimeZone(new Date(b.startAt), timezone, "MMM d, yyyy · h:mm a")}
                  </span>
                </div>
                <p className="text-base font-medium text-[#F1EDE5]">
                  {b.customer.fullName} — {b.service.name}
                </p>
                <p className="text-xs text-[#A5A1A0]">
                  Artist: {b.stylist.name} · {b.customer.phone} · {b.customer.email}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm text-[#F1EDE5] mr-2">
                  {formatCurrency(b.priceMinor, b.currency)}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setSelected(b);
                    setInternalNotesDraft(b.internalNotes || "");
                  }}
                >
                  Inspect / Manage
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {total > 20 && (
        <div className="flex items-center justify-between text-xs text-[#A5A1A0]">
          <span>
            Showing page {page} ({total} total)
          </span>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
            >
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={page * 20 >= total}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      )}

      {/* Inspect / Status Modal */}
      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected ? `Booking ${selected.bookingRef}` : undefined}
        description={selected?.customer.fullName}
      >
        {selected && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4 text-sm bg-[#19191E] p-4 border border-white/10">
              <div>
                <span className="eyebrow-label block">Service</span>
                <p className="text-[#F1EDE5] mt-1">{selected.service.name}</p>
              </div>
              <div>
                <span className="eyebrow-label block">Artist</span>
                <p className="text-[#F1EDE5] mt-1">{selected.stylist.name}</p>
              </div>
              <div>
                <span className="eyebrow-label block">When</span>
                <p className="text-[#F1EDE5] mt-1">
                  {formatInTimeZone(new Date(selected.startAt), timezone, "EEE, MMM d · h:mm a")}
                </p>
              </div>
              <div>
                <span className="eyebrow-label block">Guest Contact</span>
                <p className="text-[#F1EDE5] mt-1">{selected.customer.phone}</p>
              </div>
            </div>

            {selected.notes && (
              <div className="text-xs text-[#D5CFC6] p-3 border border-white/10 bg-[#0F0F13]">
                <strong className="text-[#C6A574]">Guest Note:</strong> {selected.notes}
              </div>
            )}

            <div>
              <Label htmlFor="admin-internal-notes">Internal Studio Notes</Label>
              <Textarea
                id="admin-internal-notes"
                value={internalNotesDraft}
                onChange={(e) => setInternalNotesDraft(e.target.value)}
                placeholder="Formula notes, preferences, reception instructions..."
              />
              <div className="mt-2">
                <Button
                  variant="secondary"
                  size="sm"
                  isLoading={saving}
                  onClick={() => updateBooking(selected.id, { internalNotes: internalNotesDraft })}
                >
                  Save Notes
                </Button>
              </div>
            </div>

            <div className="pt-4 border-t border-white/10 space-y-3">
              <span className="eyebrow-label block">Update Status</span>
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="primary"
                  size="sm"
                  isLoading={saving}
                  onClick={() => updateBooking(selected.id, { status: "CONFIRMED" })}
                >
                  Confirm
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  isLoading={saving}
                  onClick={() => updateBooking(selected.id, { status: "COMPLETED" })}
                >
                  Mark Completed
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  isLoading={saving}
                  onClick={() =>
                    updateBooking(
                      selected.id,
                      { status: "NO_SHOW" },
                      "Mark this appointment as a No-Show?"
                    )
                  }
                >
                  No-Show
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  isLoading={saving}
                  onClick={() =>
                    updateBooking(
                      selected.id,
                      { status: "CANCELLED" },
                      "Cancel this appointment and send cancellation email to guest?"
                    )
                  }
                >
                  Cancel &amp; Notify
                </Button>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Manual Booking Modal */}
      <Modal
        open={manualOpen}
        onClose={() => setManualOpen(false)}
        title="Create Manual Appointment"
        description="Checks real stylist schedule and conflict locks before saving."
      >
        <form onSubmit={handleManualCreate} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label>Service</Label>
              <Select value={mServiceId} onChange={(e) => setMServiceId(e.target.value)}>
                {services.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label>Artist</Label>
              <Select value={mStylistId} onChange={(e) => setMStylistId(e.target.value)}>
                <option value="any">Any Available</option>
                {stylists.map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.name}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label>Date</Label>
              <Input type="date" value={mDate} onChange={(e) => setMDate(e.target.value)} />
            </div>
            <div>
              <Label>Open Time Slot</Label>
              <Select value={mStartIso} onChange={(e) => setMStartIso(e.target.value)}>
                {mSlots.length === 0 ? (
                  <option value="">No slots available</option>
                ) : (
                  mSlots.map((s) => (
                    <option key={s.startIso} value={s.startIso}>
                      {s.displayLabel}
                    </option>
                  ))
                )}
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <Label required>Guest Name</Label>
              <Input required value={mName} onChange={(e) => setMName(e.target.value)} />
            </div>
            <div>
              <Label required>Email</Label>
              <Input
                required
                type="email"
                value={mEmail}
                onChange={(e) => setMEmail(e.target.value)}
              />
            </div>
            <div>
              <Label required>Phone</Label>
              <Input required value={mPhone} onChange={(e) => setMPhone(e.target.value)} />
            </div>
          </div>

          <Button type="submit" variant="primary" isLoading={saving} className="w-full">
            Save Reservation
          </Button>
        </form>
      </Modal>
    </div>
  );
}
