import type { MetadataRoute } from "next";
import { BRAND_DEFAULTS } from "@/lib/config/site";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = BRAND_DEFAULTS.siteUrl.replace(/\/$/, "");
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/admin", "/api", "/booking/manage"],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
