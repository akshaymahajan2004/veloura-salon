import Link from "next/link";
import { Instagram, MapPin, Phone, Mail, ArrowUpRight } from "lucide-react";
import type { BusinessHourItem, PublicBusinessSettings, PublicServiceItem } from "@/types";
import { buildWhatsAppUrl } from "@/lib/utils/format";

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

interface FooterProps {
  settings: PublicBusinessSettings;
  hours: BusinessHourItem[];
  services: PublicServiceItem[];
}

export function Footer({ settings, hours, services }: FooterProps) {
  const whatsappUrl = buildWhatsAppUrl(
    settings.whatsappNumber,
    `Hi, I'd like to inquire about an appointment at ${settings.salonName}.`
  );

  return (
    <footer className="border-t border-white/12 bg-[#0A0A0C] pt-16 pb-10">
      <div className="editorial-container">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-12 pb-14 border-b border-white/10">
          <div className="lg:col-span-4 space-y-5">
            <div className="flex items-center gap-3">
              <span className="h-2 w-2 rounded-full bg-[#C87940]" />
              <span className="font-display text-3xl tracking-[0.22em] uppercase text-[#F1EDE5]">
                {settings.salonName}
              </span>
            </div>
            <p className="text-sm text-[#A5A1A0] leading-relaxed max-w-sm">
              {settings.tagline}
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              {settings.instagramUrl && (
                <a
                  href={settings.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-3.5 py-2 border border-white/15 text-xs uppercase tracking-[0.14em] text-[#F1EDE5] hover:border-[#C87940] transition-colors"
                >
                  <Instagram className="h-3.5 w-3.5 text-[#C6A574]" />
                  <span>Instagram</span>
                </a>
              )}
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-3.5 py-2 border border-white/15 text-xs uppercase tracking-[0.14em] text-[#F1EDE5] hover:border-[#C87940] transition-colors"
              >
                <span>WhatsApp Desk</span>
                <ArrowUpRight className="h-3.5 w-3.5 text-[#C6A574]" />
              </a>
            </div>
          </div>

          <div className="lg:col-span-2 space-y-4">
            <h3 className="eyebrow-label">Navigation</h3>
            <ul className="space-y-2.5 text-sm text-[#A5A1A0]">
              <li>
                <Link href="/" className="hover:text-[#F1EDE5] transition-colors">
                  Home
                </Link>
              </li>
              <li>
                <Link href="/services" className="hover:text-[#F1EDE5] transition-colors">
                  Services
                </Link>
              </li>
              <li>
                <Link href="/stylists" className="hover:text-[#F1EDE5] transition-colors">
                  Our Artists
                </Link>
              </li>
              <li>
                <Link href="/gallery" className="hover:text-[#F1EDE5] transition-colors">
                  Gallery
                </Link>
              </li>
              <li>
                <Link href="/journal" className="hover:text-[#F1EDE5] transition-colors">
                  Grooming Journal
                </Link>
              </li>
              <li>
                <Link href="/booking" className="text-[#C87940] hover:text-[#D88A50] transition-colors">
                  Book Appointment
                </Link>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-3 space-y-4">
            <h3 className="eyebrow-label">Signature Services</h3>
            <ul className="space-y-2.5 text-sm text-[#A5A1A0]">
              {services.slice(0, 5).map((service) => (
                <li key={service.id}>
                  <Link
                    href={`/services/${service.slug}`}
                    className="hover:text-[#F1EDE5] transition-colors"
                  >
                    {service.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-3 space-y-4">
            <h3 className="eyebrow-label">Studio & Hours</h3>
            <div className="space-y-2.5 text-sm text-[#A5A1A0]">
              <p className="flex items-start gap-2.5">
                <MapPin className="h-4 w-4 text-[#C6A574] shrink-0 mt-0.5" />
                <span>{settings.address}</span>
              </p>
              <p className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 text-[#C6A574] shrink-0" />
                <a href={`tel:${settings.phone}`} className="hover:text-[#F1EDE5] transition-colors">
                  {settings.phone}
                </a>
              </p>
              <p className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 text-[#C6A574] shrink-0" />
                <a href={`mailto:${settings.email}`} className="hover:text-[#F1EDE5] transition-colors">
                  {settings.email}
                </a>
              </p>
            </div>
            {hours.length > 0 && (
              <div className="pt-2 border-t border-white/10 space-y-1 text-xs text-[#A5A1A0]">
                {hours.map((h) => (
                  <div key={h.dayOfWeek} className="flex justify-between">
                    <span>{DAY_NAMES[h.dayOfWeek]}</span>
                    <span className="text-[#F1EDE5]/85">
                      {h.isOpen ? `${h.openTime} – ${h.closeTime}` : "Closed"}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#726E6D]">
          <p>
            &copy; {new Date().getFullYear()} {settings.salonName}. All rights reserved.
          </p>
          <div className="flex flex-wrap items-center gap-6">
            <Link href="/privacy-policy" className="hover:text-[#A5A1A0] transition-colors">
              Privacy Policy
            </Link>
            <Link href="/terms" className="hover:text-[#A5A1A0] transition-colors">
              Terms & Conditions
            </Link>
            <Link href="/booking-policy" className="hover:text-[#A5A1A0] transition-colors">
              Booking Policy
            </Link>
            <Link href="/admin/login" className="hover:text-[#A5A1A0] transition-colors">
              Studio Desk
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
