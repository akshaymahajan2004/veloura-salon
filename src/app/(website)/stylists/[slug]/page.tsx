import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight, CalendarCheck, Instagram } from "lucide-react";
import { getPublicBusinessSettings, getPublicStylistBySlug } from "@/lib/db/public-queries";
import { formatCurrency, formatDuration } from "@/lib/utils/format";
import { Badge } from "@/components/ui/badge";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const data = await getPublicStylistBySlug(slug);
  if (!data) return { title: "Artist Not Found" };
  return {
    title: `${data.stylist.name} — ${data.stylist.role}`,
    description: data.stylist.bio,
    alternates: { canonical: `/stylists/${slug}` },
  };
}

export default async function StylistDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [data, settings] = await Promise.all([
    getPublicStylistBySlug(slug),
    getPublicBusinessSettings(),
  ]);

  if (!data) notFound();
  const { stylist, services } = data;

  return (
    <div className="pt-28 pb-24">
      <div className="editorial-container space-y-12">
        <Link
          href="/stylists"
          className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-[#A5A1A0] hover:text-[#F1EDE5]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>All Artists</span>
        </Link>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-5 relative aspect-[3/4] border border-white/12 bg-[#141418] overflow-hidden">
            <Image
              src={stylist.portraitUrl || "/images/stylist-arjun.jpg"}
              alt={stylist.name}
              fill
              sizes="(max-width: 1024px) 100vw, 42vw"
              className="object-cover"
              priority
            />
          </div>

          <div className="lg:col-span-7 space-y-8">
            <div className="space-y-3">
              {stylist.nextAvailableLabel && (
                <Badge variant={stylist.isAvailableToday ? "success" : "default"}>
                  <CalendarCheck className="h-3 w-3" />
                  <span>Next Opening: {stylist.nextAvailableLabel}</span>
                </Badge>
              )}
              <h1 className="display-section text-[#F1EDE5]">{stylist.name}</h1>
              <p className="text-xs uppercase tracking-[0.2em] text-[#C6A574]">{stylist.role}</p>
              {stylist.experienceLabel && (
                <p className="text-xs text-[#A5A1A0]">{stylist.experienceLabel}</p>
              )}
            </div>

            <p className="text-base text-[#D5CFC6] leading-relaxed">{stylist.bio}</p>

            {stylist.specializations.length > 0 && (
              <div className="space-y-3">
                <h2 className="eyebrow-label">Specializations</h2>
                <div className="flex flex-wrap gap-2">
                  {stylist.specializations.map((spec) => (
                    <span
                      key={spec}
                      className="px-3.5 py-1.5 text-xs uppercase tracking-[0.14em] bg-[#141418] border border-white/12 text-[#F1EDE5]"
                    >
                      {spec}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-4">
              <Link
                href={`/booking?stylist=${stylist.slug}`}
                className="inline-flex items-center gap-2 bg-[#C87940] hover:bg-[#D88A50] text-[#0A0A0C] px-7 py-3.5 text-xs uppercase tracking-[0.18em] font-semibold rounded-[2px]"
              >
                <span>Book with {stylist.name.split(" ")[0]}</span>
                <ArrowUpRight className="h-4 w-4" />
              </Link>
              {stylist.instagramUrl && (
                <a
                  href={stylist.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 border border-white/20 hover:border-[#C87940] px-5 py-3.5 text-xs uppercase tracking-[0.16em] text-[#F1EDE5]"
                >
                  <Instagram className="h-3.5 w-3.5 text-[#C6A574]" />
                  <span>Instagram</span>
                </a>
              )}
            </div>

            {services.length > 0 && (
              <div className="pt-6 border-t border-white/10 space-y-4">
                <h2 className="eyebrow-label">Services Offered</h2>
                <div className="divide-y divide-white/10 border-y border-white/10">
                  {services.map((s) => (
                    <div
                      key={s.id}
                      className="py-4 flex items-center justify-between gap-4 text-sm"
                    >
                      <div>
                        <p className="font-display text-xl text-[#F1EDE5]">{s.name}</p>
                        <p className="text-xs text-[#A5A1A0]">{formatDuration(s.durationMinutes)}</p>
                      </div>
                      <div className="flex items-center gap-4">
                        <span className="text-[#F1EDE5]">
                          {formatCurrency(s.discountedPriceMinor ?? s.priceMinor, settings.currency)}
                        </span>
                        <Link
                          href={`/booking?service=${s.slug}&stylist=${stylist.slug}`}
                          className="text-xs uppercase tracking-[0.16em] text-[#C87940] hover:text-[#D88A50]"
                        >
                          Reserve
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
