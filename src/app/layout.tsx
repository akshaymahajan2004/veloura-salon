import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Manrope } from "next/font/google";
import { Toaster } from "sonner";
import { BRAND_DEFAULTS } from "@/lib/config/site";
import "./globals.css";

const cormorant = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  style: ["normal", "italic"],
  display: "swap",
});

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(BRAND_DEFAULTS.siteUrl),
  title: {
    default: `${BRAND_DEFAULTS.name} | Luxury Hair Studio & Grooming Atelier`,
    template: `%s | ${BRAND_DEFAULTS.name}`,
  },
  description:
    "Precision architectural haircutting, bespoke colour artistry, and tailored grooming rituals in an intimate luxury studio.",
  openGraph: {
    type: "website",
    siteName: BRAND_DEFAULTS.name,
    title: `${BRAND_DEFAULTS.name} | Luxury Hair Studio & Grooming Atelier`,
    description:
      "Precision architectural haircutting, bespoke colour artistry, and tailored grooming rituals in an intimate luxury studio.",
    images: [
      {
        url: "/images/hero-studio.jpg",
        width: 1200,
        height: 675,
        alt: `${BRAND_DEFAULTS.name} grooming atelier interior`,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `${BRAND_DEFAULTS.name} | Luxury Hair Studio & Grooming Atelier`,
    description:
      "Precision architectural haircutting, bespoke colour artistry, and tailored grooming rituals.",
    images: ["/images/hero-studio.jpg"],
  },
};

export const viewport: Viewport = {
  themeColor: "#0A0A0C",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${cormorant.variable} ${manrope.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#0A0A0C] text-[#F1EDE5] selection:bg-[#C87940]/30">
        {children}
        <Toaster
          theme="dark"
          position="bottom-right"
          toastOptions={{
            style: {
              background: "#19191E",
              border: "1px solid rgba(255,255,255,0.14)",
              color: "#F1EDE5",
              borderRadius: "2px",
            },
          }}
        />
      </body>
    </html>
  );
}
