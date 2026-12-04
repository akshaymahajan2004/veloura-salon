export interface BrandDefaults {
  name: string;
  tagline: string;
  phone: string;
  whatsapp: string;
  email: string;
  address: string;
  mapsUrl: string;
  siteUrl: string;
  timezone: string;
  currency: string;
  instagramUrl: string;
}

export const BRAND_DEFAULTS: BrandDefaults = {
  name: process.env.NEXT_PUBLIC_SALON_NAME || "Veloura",
  tagline: "Precision grooming. Personal style. An experience worth coming back for.",
  phone: process.env.NEXT_PUBLIC_SALON_PHONE || "+91 98200 00000",
  whatsapp: process.env.NEXT_PUBLIC_SALON_WHATSAPP || "919820000000",
  email: process.env.SALON_NOTIFICATION_EMAIL || "concierge@veloura.example.com",
  address:
    process.env.NEXT_PUBLIC_SALON_ADDRESS ||
    "42 Altamount Road, Cumballa Hill, Mumbai 400026",
  mapsUrl:
    process.env.NEXT_PUBLIC_GOOGLE_MAPS_URL ||
    "https://maps.google.com/?q=Altamount+Road+Mumbai",
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
  timezone: "Asia/Kolkata",
  currency: "INR",
  instagramUrl: "https://instagram.com",
};

