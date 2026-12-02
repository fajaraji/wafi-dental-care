import type { Metadata } from "next";
import { getLocale } from "next-intl/server";
import "./globals.css";

export const dynamic = "force-dynamic";

const metadata: Metadata = {
  metadataBase: new URL("https://wafi-dental-care.fajaraji2515.workers.dev"),
  title: {
    default: "Wafi Dental Care | Condongcatur, Sleman",
    template: "%s | Wafi Dental Care",
  },
  description:
    "Lihat layanan, biaya yang tercantum, dan jadwal dokter Wafi Dental Care di Condongcatur, Sleman.",
  keywords: [
    "dokter gigi yogyakarta",
    "klinik gigi sleman",
    "behel gigi",
    "root canal",
    "implan gigi",
    "scaling",
    "cabut gigi",
    "dental clinic",
    "wafi dental care",
  ],
  alternates: {
    canonical: "https://wafi-dental-care.fajaraji2515.workers.dev",
    languages: {
      id: "https://wafi-dental-care.fajaraji2515.workers.dev/id",
      en: "https://wafi-dental-care.fajaraji2515.workers.dev/en",
    },
  },
  robots: { index: true, follow: true },
  openGraph: {
    type: "website",
    locale: "id_ID",
    alternateLocale: "en_US",
    siteName: "Wafi Dental Care",
    title: "Wafi Dental Care | Condongcatur, Sleman",
    description:
      "Layanan, biaya yang tercantum, dan jadwal dokter di Condongcatur, Sleman.",
    url: "https://wafi-dental-care.fajaraji2515.workers.dev",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "Wafi Dental Care - Klinik Gigi Yogyakarta",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Wafi Dental Care | Condongcatur, Sleman",
    description:
      "Layanan, biaya yang tercantum, dan jadwal dokter di Condongcatur, Sleman.",
    images: ["/og-image.png"],
  },
  category: "Healthcare",
};

export async function generateMetadata(): Promise<Metadata> {
  if (await getLocale() !== "en") return metadata;
  const description = "Find dental services, listed prices, and dentists’ practice hours at Wafi Dental Care in Condongcatur, Sleman.";
  return {
    ...metadata,
    description,
    openGraph: { ...metadata.openGraph, locale: "en_US", alternateLocale: "id_ID", description },
    twitter: { ...metadata.twitter, description },
  };
}

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "Dentist",
  name: "Wafi Dental Care",
  image: "https://wafi-dental-care.fajaraji2515.workers.dev/logo.png",
  "@id": "https://wafi-dental-care.fajaraji2515.workers.dev",
  url: "https://wafi-dental-care.fajaraji2515.workers.dev",
  telephone: "+6287726652023",
  priceRange: "Rp500,000 - Rp15,000,000",
  address: {
    "@type": "PostalAddress",
    streetAddress: "Jl. Nusa Indah No. 233H, Condongcatur",
    addressLocality: "Sleman",
    addressRegion: "DI Yogyakarta",
    postalCode: "55283",
    addressCountry: "ID",
  },
  geo: {
    "@type": "GeoCoordinates",
    latitude: -7.7582,
    longitude: 110.3782,
  },
  openingHoursSpecification: {
    "@type": "OpeningHoursSpecification",
    dayOfWeek: [
      "Monday",
      "Tuesday",
      "Wednesday",
      "Thursday",
      "Friday",
      "Saturday",
      "Sunday",
    ],
    opens: "08:00",
    closes: "21:00",
  },
  sameAs: [
    "https://instagram.com/wafidentalcare",
    "https://facebook.com/wafidentalcare",
  ],
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const locale = await getLocale();
  return (
    <html
      lang={locale}
      suppressHydrationWarning
    >
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
