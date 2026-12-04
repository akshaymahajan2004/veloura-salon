"use client";

import { MessageCircle } from "lucide-react";
import { buildWhatsAppUrl } from "@/lib/utils/format";

interface WhatsAppFloatingProps {
  whatsappNumber: string;
  salonName: string;
}

export function WhatsAppFloating({ whatsappNumber, salonName }: WhatsAppFloatingProps) {
  if (!whatsappNumber) return null;

  const url = buildWhatsAppUrl(
    whatsappNumber,
    `Hi, I'd like to book an appointment at ${salonName}. Could you please help me?`
  );

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Chat with ${salonName} on WhatsApp`}
      className="fixed bottom-5 right-5 z-30 inline-flex items-center gap-2.5 bg-[#19191E]/95 backdrop-blur-md border border-white/15 hover:border-[#C87940] text-[#F1EDE5] px-4 py-3 rounded-full shadow-2xl transition-all duration-200 hover:-translate-y-0.5"
    >
      <MessageCircle className="h-4 w-4 text-[#C87940]" aria-hidden="true" />
      <span className="hidden sm:inline text-xs uppercase tracking-[0.14em] font-medium">
        Concierge
      </span>
    </a>
  );
}
