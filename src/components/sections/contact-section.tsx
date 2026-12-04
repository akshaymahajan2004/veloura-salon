"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { MapPin, Phone, Mail, ArrowUpRight, MessageCircle } from "lucide-react";
import type { BusinessHourItem, PublicBusinessSettings } from "@/types";
import { contactSchema } from "@/lib/validation/schemas";
import { buildWhatsAppUrl } from "@/lib/utils/format";
import { Reveal } from "@/components/animations/motion-primitives";
import { Button } from "@/components/ui/button";
import { FieldError, Input, Label, Textarea } from "@/components/ui/input";
import { z } from "zod";

type ContactFormValues = z.infer<typeof contactSchema>;

const DAY_LABELS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

interface ContactSectionProps {
  settings: PublicBusinessSettings;
  hours: BusinessHourItem[];
}

export function ContactSection({ settings, hours }: ContactSectionProps) {
  const [submitted, setSubmitted] = React.useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ContactFormValues>({
    resolver: zodResolver(contactSchema),
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      subject: "",
      message: "",
      website: "",
    },
  });

  const onSubmit = async (values: ContactFormValues) => {
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = (await response.json()) as { error?: string; message?: string };
      if (!response.ok) {
        toast.error(data.error || "Unable to send your message.");
        return;
      }
      setSubmitted(true);
      reset();
      toast.success(data.message || "Inquiry sent cleanly.");
    } catch {
      toast.error("Network error while sending inquiry.");
    }
  };

  const whatsappUrl = buildWhatsAppUrl(
    settings.whatsappNumber,
    `Hi, I have an inquiry regarding ${settings.salonName}.`
  );

  return (
    <section id="contact" className="py-24 sm:py-32 border-t border-white/10 bg-[#141418]">
      <div className="editorial-container">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16">
          <Reveal className="lg:col-span-5 space-y-8">
            <div className="space-y-4">
              <span className="eyebrow-label block">10 / Visit the Atelier</span>
              <h2 className="display-section text-[#F1EDE5]">
                Private appointments,
                <br />
                <span className="italic text-[#C6A574]">concierge attention.</span>
              </h2>
              <p className="text-sm sm:text-base text-[#A5A1A0] leading-relaxed">
                Reach out for bespoke bridal or group grooming sessions, editorial bookings, or
                consultation questions.
              </p>
            </div>

            <div className="space-y-4 pt-2 border-t border-white/10 text-sm">
              <div className="flex items-start gap-3">
                <MapPin className="h-4 w-4 text-[#C87940] shrink-0 mt-1" aria-hidden="true" />
                <div>
                  <p className="text-[#F1EDE5]">{settings.address}</p>
                  {settings.googleMapsUrl && (
                    <a
                      href={settings.googleMapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 mt-1 text-xs uppercase tracking-[0.16em] text-[#C6A574] hover:text-[#F1EDE5]"
                    >
                      <span>Get Directions</span>
                      <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                    </a>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-3">
                <Phone className="h-4 w-4 text-[#C87940] shrink-0" aria-hidden="true" />
                <a href={`tel:${settings.phone}`} className="text-[#F1EDE5] hover:text-[#C87940]">
                  {settings.phone}
                </a>
              </div>

              <div className="flex items-center gap-3">
                <Mail className="h-4 w-4 text-[#C87940] shrink-0" aria-hidden="true" />
                <a href={`mailto:${settings.email}`} className="text-[#F1EDE5] hover:text-[#C87940]">
                  {settings.email}
                </a>
              </div>
            </div>

            {hours.length > 0 && (
              <div className="p-5 bg-[#19191E] border border-white/10 space-y-2.5">
                <h3 className="eyebrow-label">Studio Hours</h3>
                <div className="space-y-1.5 text-xs">
                  {hours.map((h) => (
                    <div key={h.dayOfWeek} className="flex justify-between">
                      <span className="text-[#A5A1A0]">{DAY_LABELS[h.dayOfWeek]}</span>
                      <span className="text-[#F1EDE5]">
                        {h.isOpen ? `${h.openTime} – ${h.closeTime}` : "Closed"}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex flex-wrap gap-3">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 border border-white/20 hover:border-[#C87940] px-5 py-3 text-xs uppercase tracking-[0.16em] text-[#F1EDE5] transition-colors"
              >
                <MessageCircle className="h-4 w-4 text-[#C87940]" aria-hidden="true" />
                <span>WhatsApp Concierge</span>
              </a>
            </div>
          </Reveal>

          <Reveal delay={0.1} className="lg:col-span-7">
            <div className="bg-[#19191E] border border-white/12 p-7 sm:p-10">
              <h3 className="font-display text-3xl text-[#F1EDE5] mb-2">Send an Inquiry</h3>
              <p className="text-sm text-[#A5A1A0] mb-8">
                Our studio concierge responds promptly during operating hours.
              </p>

              {submitted ? (
                <div className="p-6 border border-[#45A373]/40 bg-[#45A373]/10 space-y-3">
                  <h4 className="font-display text-2xl text-[#F1EDE5]">Inquiry Received</h4>
                  <p className="text-sm text-[#D5CFC6]">
                    Thank you for writing to {settings.salonName}. A member of our team will get
                    back to you shortly.
                  </p>
                  <Button variant="outline" size="sm" onClick={() => setSubmitted(false)}>
                    Send Another Message
                  </Button>
                </div>
              ) : (
                <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
                  {/* Honeypot field hidden from screen readers and keyboard */}
                  <input
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    aria-hidden="true"
                    className="hidden"
                    {...register("website")}
                  />

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <Label htmlFor="contact-name" required>
                        Full Name
                      </Label>
                      <Input
                        id="contact-name"
                        placeholder="Your name"
                        error={errors.name?.message}
                        {...register("name")}
                      />
                      <FieldError message={errors.name?.message} />
                    </div>
                    <div>
                      <Label htmlFor="contact-email" required>
                        Email
                      </Label>
                      <Input
                        id="contact-email"
                        type="email"
                        placeholder="you@example.com"
                        error={errors.email?.message}
                        {...register("email")}
                      />
                      <FieldError message={errors.email?.message} />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <Label htmlFor="contact-phone">Phone (Optional)</Label>
                      <Input
                        id="contact-phone"
                        type="tel"
                        placeholder="+91 98200 00000"
                        error={errors.phone?.message}
                        {...register("phone")}
                      />
                      <FieldError message={errors.phone?.message} />
                    </div>
                    <div>
                      <Label htmlFor="contact-subject" required>
                        Subject
                      </Label>
                      <Input
                        id="contact-subject"
                        placeholder="Consultation / Event / Question"
                        error={errors.subject?.message}
                        {...register("subject")}
                      />
                      <FieldError message={errors.subject?.message} />
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="contact-message" required>
                      Message
                    </Label>
                    <Textarea
                      id="contact-message"
                      placeholder="How can our studio assist you?"
                      error={errors.message?.message}
                      {...register("message")}
                    />
                    <FieldError message={errors.message?.message} />
                  </div>

                  <Button type="submit" variant="primary" size="lg" isLoading={isSubmitting}>
                    Send Message
                  </Button>
                </form>
              )}
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
