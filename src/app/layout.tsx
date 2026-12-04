import type { Metadata } from "next";
import type { ReactNode } from "react";
import Header from "@/components/header";
import Footer from "@/components/footer";
import WhatsAppWidget from "@/components/whatsapp-widget";
import { CurrencyProvider } from "@/components/currency";
import { ToastProvider } from "@/components/toast";
import Preloader from "@/components/preloader";
import { getSiteSettings } from "@/lib/content";
import { getSiteUrl } from "@/lib/site-url";
import "./globals.css";
import "./site-updates.css";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const siteUrl = await getSiteUrl();
  return {
    title: { default: "EXTREME WORLD | Explore Beyond Limits", template: "%s | EXTREME WORLD" },
    description:
      "Discover authentic Hunza cultural tours, Northern Pakistan adventures and private journeys with EXTREME WORLD, rooted in Hunza.",
    keywords: [
      "Hunza Valley cultural tours",
      "Authentic Hunza experience",
      "Northern Pakistan tour packages",
      "Pakistan adventure tours",
      "Pakistan private guided tours",
      "Skardu and Hunza tours",
      "Cultural tourism in Pakistan",
      "Traditional Hunza food",
      "Pakistan mountain trekking",
    ],
    ...(siteUrl ? { metadataBase: new URL(siteUrl) } : {}),
    openGraph: {
      title: "EXTREME WORLD | Explore Beyond Limits",
      description: "Explore the mountains. Discover the culture. Connect with the people.",
      type: "website",
      ...(siteUrl ? { images: [{ url: "/images/hunza-hero.jpg", alt: "Hunza Valley in Northern Pakistan" }] } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: "EXTREME WORLD | Explore Beyond Limits",
      description: "Meaningful journeys through the mountains and culture of Northern Pakistan.",
      ...(siteUrl ? { images: ["/images/hunza-hero.jpg"] } : {}),
    },
  };
}

export default async function RootLayout({ children }: { children: ReactNode }) {
  const [settings, siteUrl] = await Promise.all([getSiteSettings(), getSiteUrl()]);
  const structured = {
    "@context": "https://schema.org",
    "@type": "TravelAgency",
    name: "EXTREME WORLD",
    description: "Cultural and adventure journeys in Northern Pakistan, rooted in Hunza.",
    areaServed: "Northern Pakistan",
    ...(siteUrl ? { url: siteUrl } : {}),
    ...(settings.email ? { email: settings.email } : {}),
    ...(settings.phone ? { telephone: settings.phone } : {}),
  };

  return (
    <html lang="en">
      <body>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(structured).replace(/</g, "\\u003c") }}
        />
        <Preloader logoUrl={settings.logoUrl} />
        <ToastProvider>
          <CurrencyProvider>
            <Header settings={settings} />
            <main>{children}</main>
            <Footer settings={settings} />
            <WhatsAppWidget />
          </CurrencyProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
