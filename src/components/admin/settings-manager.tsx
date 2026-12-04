"use client";

import * as React from "react";
import { toast } from "sonner";
import { RefreshCw, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Label, Select, Textarea } from "@/components/ui/input";

const DAY_LABELS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

interface SettingsState {
  salonName: string;
  tagline: string;
  address: string;
  phone: string;
  whatsappNumber: string;
  email: string;
  instagramUrl: string;
  googleMapsUrl: string;
  timezone: string;
  currency: string;
  slotIntervalMinutes: number;
  defaultBufferMinutes: number;
  minNoticeMinutes: number;
  maxAdvanceDays: number;
  cancellationWindowHours: number;
  rescheduleWindowHours: number;
  pendingExpirationMinutes: number;
  bookingConfirmationMode: "AUTO_CONFIRM" | "MANUAL_APPROVAL";
  onlinePaymentsEnabled: boolean;
  paymentMode: "PAY_AT_SALON" | "DEPOSIT" | "FULL_PAYMENT";
  depositPercentage: number;
  reminder24hEnabled: boolean;
  reminder2hEnabled: boolean;
  cancellationPolicy: string;
  reschedulingPolicy: string;
  lateArrivalPolicy: string;
  depositPolicy: string;
  noShowPolicy: string;
}

interface HourRow {
  dayOfWeek: number;
  isOpen: boolean;
  openTime: string;
  closeTime: string;
}

interface HolidayRow {
  id: string;
  dateStr: string;
  name: string;
  isClosed: boolean;
}

interface EmailLogRow {
  id: string;
  recipientEmail: string;
  templateType: string;
  subject: string;
  status: string;
  attempts: number;
  errorMessage: string | null;
  createdAt: string;
}

export function SettingsManager({
  razorpayConfigured,
  resendConfigured,
}: {
  razorpayConfigured: boolean;
  resendConfigured: boolean;
}) {
  const [settings, setSettings] = React.useState<SettingsState | null>(null);
  const [hours, setHours] = React.useState<HourRow[]>([]);
  const [holidays, setHolidays] = React.useState<HolidayRow[]>([]);
  const [emails, setEmails] = React.useState<EmailLogRow[]>([]);
  const [saving, setSaving] = React.useState(false);

  const [holidayDate, setHolidayDate] = React.useState("");
  const [holidayName, setHolidayName] = React.useState("");

  const loadAll = React.useCallback(async () => {
    const [sRes, eRes] = await Promise.all([
      fetch("/api/admin/settings"),
      fetch("/api/admin/emails"),
    ]);
    const sData = (await sRes.json()) as {
      settings?: SettingsState;
      hours?: HourRow[];
      holidays?: HolidayRow[];
    };
    const eData = (await eRes.json()) as { notifications?: EmailLogRow[] };
    if (sData.settings) {
      setSettings({
        ...sData.settings,
        instagramUrl: sData.settings.instagramUrl || "",
        googleMapsUrl: sData.settings.googleMapsUrl || "",
      });
    }
    setHours(sData.hours ?? []);
    setHolidays(sData.holidays ?? []);
    setEmails(eData.notifications ?? []);
  }, []);

  React.useEffect(() => {
    let active = true;
    (async () => {
      const [sRes, eRes] = await Promise.all([
        fetch("/api/admin/settings"),
        fetch("/api/admin/emails"),
      ]);
      const sData = (await sRes.json()) as {
        settings?: SettingsState;
        hours?: HourRow[];
        holidays?: HolidayRow[];
      };
      const eData = (await eRes.json()) as { notifications?: EmailLogRow[] };
      if (!active) return;
      if (sData.settings) {
        setSettings({
          ...sData.settings,
          instagramUrl: sData.settings.instagramUrl || "",
          googleMapsUrl: sData.settings.googleMapsUrl || "",
        });
      }
      setHours(sData.hours ?? []);
      setHolidays(sData.holidays ?? []);
      setEmails(eData.notifications ?? []);
    })();
    return () => {
      active = false;
    };
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    setSaving(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          settings: {
            ...settings,
            instagramUrl: settings.instagramUrl.trim() || null,
            googleMapsUrl: settings.googleMapsUrl.trim() || null,
          },
          hours,
        }),
      });
      if (!res.ok) {
        toast.error("Failed to update business settings.");
        return;
      }
      toast.success("Business settings saved.");
    } finally {
      setSaving(false);
    }
  };

  const handleAddHoliday = async () => {
    if (!holidayDate || !holidayName.trim()) return;
    const res = await fetch("/api/admin/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        addHoliday: { dateStr: holidayDate, name: holidayName.trim(), isClosed: true },
      }),
    });
    if (res.ok) {
      toast.success("Holiday added.");
      setHolidayDate("");
      setHolidayName("");
      await loadAll();
    }
  };

  const handleRemoveHoliday = async (id: string) => {
    await fetch("/api/admin/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ removeHolidayId: id }),
    });
    await loadAll();
  };

  const handleRetryEmail = async (id: string) => {
    const res = await fetch("/api/admin/emails", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ notificationId: id }),
    });
    const data = (await res.json()) as { delivered?: boolean; error?: string };
    if (data.delivered) {
      toast.success("Email delivered.");
    } else {
      toast.error(data.error || "Retry failed.");
    }
    await loadAll();
  };

  if (!settings) {
    return <p className="text-sm text-[#A5A1A0]">Loading studio configuration...</p>;
  }

  return (
    <div className="space-y-10">
      <div className="border-b border-white/10 pb-6">
        <span className="eyebrow-label block">Configuration</span>
        <h1 className="font-display text-4xl text-[#F1EDE5] mt-1">
          Studio Settings, Hours &amp; Email Queue
        </h1>
      </div>

      <form onSubmit={handleSave} className="space-y-8">
        {/* Brand & Contact */}
        <section className="p-6 bg-[#141418] border border-white/12 space-y-5">
          <h2 className="font-display text-2xl text-[#F1EDE5]">Brand &amp; Location</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label>Salon Name</Label>
              <Input
                value={settings.salonName}
                onChange={(e) => setSettings({ ...settings, salonName: e.target.value })}
              />
            </div>
            <div>
              <Label>Notification Email</Label>
              <Input
                type="email"
                value={settings.email}
                onChange={(e) => setSettings({ ...settings, email: e.target.value })}
              />
            </div>
            <div>
              <Label>Phone</Label>
              <Input
                value={settings.phone}
                onChange={(e) => setSettings({ ...settings, phone: e.target.value })}
              />
            </div>
            <div>
              <Label>WhatsApp Number (digits only)</Label>
              <Input
                value={settings.whatsappNumber}
                onChange={(e) => setSettings({ ...settings, whatsappNumber: e.target.value })}
              />
            </div>
          </div>
          <div>
            <Label>Tagline</Label>
            <Input
              value={settings.tagline}
              onChange={(e) => setSettings({ ...settings, tagline: e.target.value })}
            />
          </div>
          <div>
            <Label>Address</Label>
            <Input
              value={settings.address}
              onChange={(e) => setSettings({ ...settings, address: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label>Google Maps URL</Label>
              <Input
                value={settings.googleMapsUrl}
                onChange={(e) => setSettings({ ...settings, googleMapsUrl: e.target.value })}
              />
            </div>
            <div>
              <Label>Instagram URL</Label>
              <Input
                value={settings.instagramUrl}
                onChange={(e) => setSettings({ ...settings, instagramUrl: e.target.value })}
              />
            </div>
          </div>
        </section>

        {/* Booking Engine Rules */}
        <section className="p-6 bg-[#141418] border border-white/12 space-y-5">
          <h2 className="font-display text-2xl text-[#F1EDE5]">Booking Engine &amp; Payments</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div>
              <Label>Timezone</Label>
              <Input
                value={settings.timezone}
                onChange={(e) => setSettings({ ...settings, timezone: e.target.value })}
              />
            </div>
            <div>
              <Label>Currency (ISO)</Label>
              <Input
                value={settings.currency}
                onChange={(e) => setSettings({ ...settings, currency: e.target.value.toUpperCase() })}
              />
            </div>
            <div>
              <Label>Slot Interval (min)</Label>
              <Input
                type="number"
                value={settings.slotIntervalMinutes}
                onChange={(e) =>
                  setSettings({ ...settings, slotIntervalMinutes: Number(e.target.value) })
                }
              />
            </div>
            <div>
              <Label>Default Buffer (min)</Label>
              <Input
                type="number"
                value={settings.defaultBufferMinutes}
                onChange={(e) =>
                  setSettings({ ...settings, defaultBufferMinutes: Number(e.target.value) })
                }
              />
            </div>
            <div>
              <Label>Min Notice (min)</Label>
              <Input
                type="number"
                value={settings.minNoticeMinutes}
                onChange={(e) =>
                  setSettings({ ...settings, minNoticeMinutes: Number(e.target.value) })
                }
              />
            </div>
            <div>
              <Label>Max Advance (days)</Label>
              <Input
                type="number"
                value={settings.maxAdvanceDays}
                onChange={(e) =>
                  setSettings({ ...settings, maxAdvanceDays: Number(e.target.value) })
                }
              />
            </div>
            <div>
              <Label>Cancel Window (hrs)</Label>
              <Input
                type="number"
                value={settings.cancellationWindowHours}
                onChange={(e) =>
                  setSettings({ ...settings, cancellationWindowHours: Number(e.target.value) })
                }
              />
            </div>
            <div>
              <Label>Reschedule Window (hrs)</Label>
              <Input
                type="number"
                value={settings.rescheduleWindowHours}
                onChange={(e) =>
                  setSettings({ ...settings, rescheduleWindowHours: Number(e.target.value) })
                }
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <Label>Confirmation Mode</Label>
              <Select
                value={settings.bookingConfirmationMode}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    bookingConfirmationMode: e.target.value as "AUTO_CONFIRM" | "MANUAL_APPROVAL",
                  })
                }
              >
                <option value="AUTO_CONFIRM">Auto-Confirm Slots</option>
                <option value="MANUAL_APPROVAL">Manual Desk Approval</option>
              </Select>
            </div>
            <div>
              <Label>Payment Mode</Label>
              <Select
                value={settings.paymentMode}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    paymentMode: e.target.value as "PAY_AT_SALON" | "DEPOSIT" | "FULL_PAYMENT",
                  })
                }
              >
                <option value="PAY_AT_SALON">Pay at Salon</option>
                <option value="DEPOSIT">Booking Deposit</option>
                <option value="FULL_PAYMENT">Full Online Payment</option>
              </Select>
            </div>
            <div>
              <Label>Deposit %</Label>
              <Input
                type="number"
                value={settings.depositPercentage}
                onChange={(e) =>
                  setSettings({ ...settings, depositPercentage: Number(e.target.value) })
                }
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs pt-2">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.onlinePaymentsEnabled}
                onChange={(e) =>
                  setSettings({ ...settings, onlinePaymentsEnabled: e.target.checked })
                }
                className="accent-[#C87940]"
              />
              <span>
                Enable Online Payments{" "}
                {!razorpayConfigured && "(Razorpay keys missing in env — Pay at Salon stays active)"}
              </span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.reminder24hEnabled}
                onChange={(e) =>
                  setSettings({ ...settings, reminder24hEnabled: e.target.checked })
                }
                className="accent-[#C87940]"
              />
              <span>24h Email Reminders</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.reminder2hEnabled}
                onChange={(e) =>
                  setSettings({ ...settings, reminder2hEnabled: e.target.checked })
                }
                className="accent-[#C87940]"
              />
              <span>2h Email Reminders</span>
            </label>
          </div>
        </section>

        {/* Opening Hours */}
        <section className="p-6 bg-[#141418] border border-white/12 space-y-4">
          <h2 className="font-display text-2xl text-[#F1EDE5]">Studio Opening Hours</h2>
          <div className="space-y-2">
            {hours.map((h, idx) => (
              <div
                key={h.dayOfWeek}
                className="grid grid-cols-2 sm:grid-cols-4 items-center gap-3 p-3 bg-[#19191E] border border-white/10 text-xs"
              >
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={h.isOpen}
                    onChange={(e) =>
                      setHours((prev) =>
                        prev.map((row, i) =>
                          i === idx ? { ...row, isOpen: e.target.checked } : row
                        )
                      )
                    }
                    className="accent-[#C87940]"
                  />
                  <span>{DAY_LABELS[h.dayOfWeek]}</span>
                </label>
                <Input
                  type="time"
                  disabled={!h.isOpen}
                  value={h.openTime}
                  onChange={(e) =>
                    setHours((prev) =>
                      prev.map((row, i) => (i === idx ? { ...row, openTime: e.target.value } : row))
                    )
                  }
                  className="h-9 text-xs"
                />
                <Input
                  type="time"
                  disabled={!h.isOpen}
                  value={h.closeTime}
                  onChange={(e) =>
                    setHours((prev) =>
                      prev.map((row, i) =>
                        i === idx ? { ...row, closeTime: e.target.value } : row
                      )
                    )
                  }
                  className="h-9 text-xs"
                />
                <span className="text-right text-[#A5A1A0]">{h.isOpen ? "Open" : "Closed"}</span>
              </div>
            ))}
          </div>
        </section>

        {/* Editable Policies */}
        <section className="p-6 bg-[#141418] border border-white/12 space-y-4">
          <h2 className="font-display text-2xl text-[#F1EDE5]">Customer Policies</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label>Cancellation Policy</Label>
              <Textarea
                value={settings.cancellationPolicy}
                onChange={(e) => setSettings({ ...settings, cancellationPolicy: e.target.value })}
              />
            </div>
            <div>
              <Label>Rescheduling Policy</Label>
              <Textarea
                value={settings.reschedulingPolicy}
                onChange={(e) => setSettings({ ...settings, reschedulingPolicy: e.target.value })}
              />
            </div>
            <div>
              <Label>Late Arrival Policy</Label>
              <Textarea
                value={settings.lateArrivalPolicy}
                onChange={(e) => setSettings({ ...settings, lateArrivalPolicy: e.target.value })}
              />
            </div>
            <div>
              <Label>Deposit Policy</Label>
              <Textarea
                value={settings.depositPolicy}
                onChange={(e) => setSettings({ ...settings, depositPolicy: e.target.value })}
              />
            </div>
          </div>
        </section>

        <Button type="submit" variant="primary" size="lg" isLoading={saving}>
          Save All Settings
        </Button>
      </form>

      {/* Studio Holidays */}
      <section className="p-6 bg-[#141418] border border-white/12 space-y-4">
        <h2 className="font-display text-2xl text-[#F1EDE5]">Studio Holidays &amp; Closures</h2>
        <div className="flex flex-col sm:flex-row gap-3">
          <Input
            type="date"
            value={holidayDate}
            onChange={(e) => setHolidayDate(e.target.value)}
            className="sm:w-48"
          />
          <Input
            placeholder="Holiday Name (e.g. Diwali Closure)"
            value={holidayName}
            onChange={(e) => setHolidayName(e.target.value)}
          />
          <Button variant="secondary" onClick={handleAddHoliday}>
            Add Closure
          </Button>
        </div>

        {holidays.length > 0 && (
          <div className="divide-y divide-white/10 border-t border-white/10 pt-2">
            {holidays.map((h) => (
              <div key={h.id} className="py-2.5 flex items-center justify-between text-sm">
                <span>
                  <strong className="text-[#C6A574] font-mono mr-3">{h.dateStr}</strong>
                  {h.name}
                </span>
                <button
                  type="button"
                  onClick={() => handleRemoveHoliday(h.id)}
                  className="text-[#E57B79] cursor-pointer"
                  aria-label="Remove holiday"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Email Notification Queue */}
      <section className="p-6 bg-[#141418] border border-white/12 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-2xl text-[#F1EDE5]">Email Delivery Log</h2>
            <p className="text-xs text-[#A5A1A0] mt-1">
              Resend Status:{" "}
              {resendConfigured ? "Configured" : "RESEND_API_KEY missing (emails queued)"}
            </p>
          </div>
        </div>

        {emails.length === 0 ? (
          <p className="text-sm text-[#A5A1A0]">No transactional emails logged yet.</p>
        ) : (
          <div className="divide-y divide-white/10">
            {emails.map((em) => (
              <div
                key={em.id}
                className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Badge
                      variant={
                        em.status === "SENT" ? "success" : em.status === "FAILED" ? "error" : "warning"
                      }
                    >
                      {em.status}
                    </Badge>
                    <span className="text-[#C6A574]">{em.templateType}</span>
                    <span className="text-[#A5A1A0]">→ {em.recipientEmail}</span>
                  </div>
                  <p className="text-[#F1EDE5]">{em.subject}</p>
                  {em.errorMessage && <p className="text-[#E57B79]">{em.errorMessage}</p>}
                </div>
                {em.status === "FAILED" && (
                  <Button variant="outline" size="sm" onClick={() => handleRetryEmail(em.id)}>
                    <RefreshCw className="h-3.5 w-3.5" />
                    <span>Retry</span>
                  </Button>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
