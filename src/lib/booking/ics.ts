interface IcsInput {
  bookingRef: string;
  salonName: string;
  serviceName: string;
  stylistName: string;
  address: string;
  startAt: Date;
  endAt: Date;
  description?: string;
}

function formatIcsUtc(date: Date): string {
  return date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
}

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\n/g, "\\n")
    .replace(/,/g, "\\,")
    .replace(/;/g, "\\;");
}

export function generateAppointmentIcs(input: IcsInput): string {
  const nowStamp = formatIcsUtc(new Date());
  const startStamp = formatIcsUtc(input.startAt);
  const endStamp = formatIcsUtc(input.endAt);

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Veloura//Salon Booking Platform//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${escapeIcsText(input.bookingRef)}@veloura.studio`,
    `DTSTAMP:${nowStamp}`,
    `DTSTART:${startStamp}`,
    `DTEND:${endStamp}`,
    `SUMMARY:${escapeIcsText(`${input.serviceName} — ${input.salonName}`)}`,
    `LOCATION:${escapeIcsText(input.address)}`,
    `DESCRIPTION:${escapeIcsText(
      `Reference: ${input.bookingRef}\nStylist: ${input.stylistName}${
        input.description ? `\n${input.description}` : ""
      }`
    )}`,
    "STATUS:CONFIRMED",
    "END:VEVENT",
    "END:VCALENDAR",
  ];

  return lines.join("\r\n");
}

