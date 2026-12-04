import type { MetadataRoute } from "next";
import { BRAND_DEFAULTS } from "@/lib/config/site";
import {
  getPublicArticles,
  getPublicServices,
  getPublicStylists,
} from "@/lib/db/public-queries";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = BRAND_DEFAULTS.siteUrl.replace(/\/$/, "");
  const staticRoutes = [
    "",
    "/services",
    "/stylists",
    "/gallery",
    "/booking",
    "/journal",
    "/contact",
    "/privacy-policy",
    "/terms",
    "/booking-policy",
  ].map((path) => ({
    url: `${baseUrl}${path}`,
    lastModified: new Date(),
  }));

  try {
    const [services, stylists, articles] = await Promise.all([
      getPublicServices(),
      getPublicStylists(false),
      getPublicArticles(),
    ]);

    return [
      ...staticRoutes,
      ...services.map((s) => ({ url: `${baseUrl}/services/${s.slug}`, lastModified: new Date() })),
      ...stylists.map((st) => ({ url: `${baseUrl}/stylists/${st.slug}`, lastModified: new Date() })),
      ...articles.map((a) => ({
        url: `${baseUrl}/journal/${a.slug}`,
        lastModified: a.publishedAt ? new Date(a.publishedAt) : new Date(),
      })),
    ];
  } catch {
    return staticRoutes;
  }
}
