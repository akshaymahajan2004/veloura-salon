import type { Metadata } from "next";
import {
  getPublicArticles,
  getPublicBusinessSettings,
  getPublicGallery,
  getPublicPackages,
  getPublicServices,
  getPublicStylists,
  getPublicTestimonials,
  getPublicTransformations,
  getSalonBusinessHours,
} from "@/lib/db/public-queries";
import { BRAND_DEFAULTS } from "@/lib/config/site";
import { HeroSection } from "@/components/sections/hero-section";
import { BrandStorySection } from "@/components/sections/brand-story-section";
import { ServicesSection } from "@/components/sections/services-section";
import { WhyChooseSection } from "@/components/sections/why-choose-section";
import { StylistsSection } from "@/components/sections/stylists-section";
import { TransformationSlider } from "@/components/sections/transformation-slider";
import { GallerySection } from "@/components/sections/gallery-section";
import { PricingSection } from "@/components/sections/pricing-section";
import { JournalSection } from "@/components/sections/journal-section";
import { TestimonialsSection } from "@/components/sections/testimonials-section";
import { ContactSection } from "@/components/sections/contact-section";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getPublicBusinessSettings();
  return {
    title: `${settings.salonName} | Luxury Hair Salon & Grooming Atelier`,
    description: settings.tagline,
    alternates: { canonical: "/" },
  };
}

export default async function HomePage() {
  const [
    settings,
    hours,
    services,
    stylists,
    transformations,
    gallery,
    packages,
    articles,
    testimonials,
  ] = await Promise.all([
    getPublicBusinessSettings(),
    getSalonBusinessHours(),
    getPublicServices(),
    getPublicStylists(true),
    getPublicTransformations(),
    getPublicGallery(6),
    getPublicPackages(),
    getPublicArticles(3),
    getPublicTestimonials(),
  ]);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "HairSalon",
    name: settings.salonName,
    description: settings.tagline,
    url: BRAND_DEFAULTS.siteUrl,
    telephone: settings.phone,
    email: settings.email,
    address: {
      "@type": "PostalAddress",
      streetAddress: settings.address,
    },
    image: `${BRAND_DEFAULTS.siteUrl}/images/hero-studio.jpg`,
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <HeroSection salonName={settings.salonName} tagline={settings.tagline} />
      <BrandStorySection salonName={settings.salonName} />
      <ServicesSection services={services} currency={settings.currency} />
      <WhyChooseSection />
      <StylistsSection stylists={stylists} />
      <TransformationSlider transformations={transformations} />
      <GallerySection items={gallery} showViewAllLink />
      <PricingSection packages={packages} services={services} currency={settings.currency} />
      <JournalSection articles={articles} />
      <TestimonialsSection testimonials={testimonials} />
      <ContactSection settings={settings} hours={hours} />
    </>
  );
}
