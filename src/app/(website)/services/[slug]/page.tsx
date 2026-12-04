import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight, Clock, Sparkles } from "lucide-react";
import { getPublicBusinessSettings, getPublicServiceBySlug } from "@/lib/db/public-queries";
import { formatCurrency, formatDuration } from "@/lib/utils/format";
import { BRAND_DEFAULTS } from "@/lib/config/site";
import { Badge } from "@/components/ui/badge";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const data = await getPublicServiceBySlug(slug);
  if (!data) return { title: "Service Not Found" };
  return {
    title: data.service.name,
    description: data.service.description,
    alternates: { canonical: `/services/${slug}` },
  };
}

export default async function ServiceDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [data, settings] = await Promise.all([
    getPublicServiceBySlug(slug),
    getPublicBusinessSettings(),
  ]);

  if (!data) notFound();

  const { service, recommendedStylists } = data;
  const effectivePrice =
    service.discountedPriceMinor !== null && service.discountedPriceMinor < service.priceMinor
      ? service.discountedPriceMinor
      : service.priceMinor;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Service",
    name: service.name,
    description: service.description,
    provider: {
      "@type": "HairSalon",
      name: settings.salonName,
      url: BRAND_DEFAULTS.siteUrl,
    },
  };

  return (
    <div className="pt-28 pb-24">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <div className="editorial-container space-y-14">
        <Link
          href="/services"
          className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-[#A5A1A0] hover:text-[#F1EDE5]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Services</span>
        </Link>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-6 relative aspect-[4/5] border border-white/12 bg-[#141418] overflow-hidden">
            <Image
              src={service.imageUrl || "/images/brand-craft.jpg"}
              alt={service.name}
              fill
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover"
              priority
            />
          </div>

          <div className="lg:col-span-6 space-y-8">
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <Badge variant="champagne">{service.categoryName}</Badge>
                {service.isFeatured && <Badge variant="copper">Signature</Badge>}
              </div>
              <h1 className="display-section text-[#F1EDE5]">{service.name}</h1>
              <p className="text-base text-[#A5A1A0] leading-relaxed">{service.description}</p>
            </div>

            <div className="grid grid-cols-2 gap-5 p-6 bg-[#141418] border border-white/12">
              <div>
                <span className="eyebrow-label block mb-1">Duration</span>
                <p className="text-lg text-[#F1EDE5] flex items-center gap-2">
                  <Clock className="h-4 w-4 text-[#C6A574]" />
                  {formatDuration(service.durationMinutes)}
                </p>
              </div>
              <div>
                <span className="eyebrow-label block mb-1">Rate</span>
                <p className="text-lg text-[#F1EDE5]">
                  {formatCurrency(effectivePrice, settings.currency)}
                </p>
              </div>
            </div>

            {service.inclusions.length > 0 && (
              <div className="space-y-3">
                <h2 className="eyebrow-label">Included in This Ritual</h2>
                <ul className="space-y-2.5">
                  {service.inclusions.map((item) => (
                    <li key={item} className="flex items-start gap-3 text-sm text-[#F1EDE5]">
                      <Sparkles className="h-4 w-4 text-[#C87940] shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {recommendedStylists.length > 0 && (
              <div className="space-y-3 pt-4 border-t border-white/10">
                <h2 className="eyebrow-label">Qualified Studio Artists</h2>
                <div className="flex flex-wrap gap-3">
                  {recommendedStylists.map((st) => (
                    <Link
                      key={st.id}
                      href={`/booking?service=${service.slug}&stylist=${st.slug}`}
                      className="px-4 py-2.5 bg-[#19191E] border border-white/12 hover:border-[#C87940] text-xs text-[#F1EDE5] transition-colors"
                    >
                      {st.name} · <span className="text-[#A5A1A0]">{st.role}</span>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {service.bookingEnabled && (
              <div className="pt-2">
                <Link
                  href={`/booking?service=${service.slug}`}
                  className="inline-flex items-center gap-2.5 bg-[#C87940] hover:bg-[#D88A50] text-[#0A0A0C] px-8 py-4 text-xs uppercase tracking-[0.18em] font-semibold rounded-[2px]"
                >
                  <span>Book This Service</span>
                  <ArrowUpRight className="h-4 w-4" />
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
