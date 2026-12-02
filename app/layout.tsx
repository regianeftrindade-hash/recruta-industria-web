import React from "react";
import type { Metadata, Viewport } from "next";
import "@/lib/i18n/active-locale.server";
import { bindLocale } from "@/lib/i18n/active-locale";
import { htmlLang, textDirection, type SupportedLocale } from "@/lib/i18n/locales";
import { resolveInterfaceLocale } from "@/lib/i18n/resolve-interface-locale";
import { loadForeignCatalog } from "@/lib/i18n/load-foreign-catalog";
import { t } from "@/lib/i18n/translate";
import { Geist, Geist_Mono, Oswald } from "next/font/google";
import "./globals.css";
import ServiceWorkerRegister from "@/components/app-shell/ServiceWorkerRegister";
import ManifestInjector from "@/components/app-shell/ManifestInjector";
import SiteVisitTracker from "@/components/app-shell/SiteVisitTracker";
import { InstallPromptProvider } from "@/components/pwa/InstallPromptProvider";
import GoogleAdsLoader from "@/components/analytics/GoogleAdsLoader";
import CookieConsentBanner from "@/components/privacy/CookieConsentBanner";
import Providers from "./providers";
import SiteEmailFooter from "@/components/shared/SiteEmailFooter";
import SiteLocaleBar from "@/components/i18n/SiteLocaleBar";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap",
  preload: true,
  adjustFontFallback: true,
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
  preload: false,
  adjustFontFallback: true,
});

const oswald = Oswald({
  variable: "--font-oswald",
  subsets: ["latin"],
  weight: ["600", "700"],
  display: "swap",
  preload: false,
  adjustFontFallback: true,
});

export async function generateMetadata(): Promise<Metadata> {
  const locale = await resolveInterfaceLocale();
  const titleDefault = t("seo.site.titleDefault", locale);
  const description = t("seo.site.description", locale);
  const ogDescription = t("seo.site.ogDescription", locale);
  const twitterDescription = t("seo.site.twitterDescription", locale);
  const ogLocale = locale === "pt-BR" ? "pt_BR" : locale.replace("-", "_");

  return {
    metadataBase: new URL("https://www.recrutaindustria.com"),
    title: {
      default: titleDefault,
      template: t("seo.site.titleTemplate", locale),
    },
    description,
    applicationName: "Recruta Indústria",
    keywords: [
      "recrutamento industrial",
      "vagas indústria",
      "profissional industrial",
      "soldador",
      "CNC",
      "chão de fábrica",
      "Recruta Indústria",
    ],
    authors: [{ name: "Recruta Indústria" }],
    creator: "Recruta Indústria",
    publisher: "Recruta Indústria",
    alternates: {
      canonical: "/",
      // Mesma URL para todos os idiomas (preferência em cookie / Accept-Language; sem prefixo de rota).
      languages: {
        "pt-BR": "/",
        en: "/",
        es: "/",
        fr: "/",
        de: "/",
        it: "/",
        "pt-PT": "/",
        "zh-CN": "/",
        ja: "/",
        ko: "/",
        ar: "/",
        hi: "/",
        "x-default": "/",
      },
    },
    openGraph: {
      type: "website",
      locale: ogLocale,
      url: "https://www.recrutaindustria.com/",
      siteName: "Recruta Indústria",
      title: titleDefault,
      description: ogDescription,
      images: [
        {
          url: "/logo-recruta.png?v=20261201b",
          width: 1225,
          height: 499,
          alt: "RecruitInd",
        },
      ],
    },
    twitter: {
      // Logo existente não é card 1.91:1 — `summary` evita inventar asset social.
      card: "summary",
      title: titleDefault,
      description: twitterDescription,
      images: ["/logo-recruta.png?v=20261201b"],
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-image-preview": "large",
        "max-snippet": -1,
      },
    },
    manifest: "/manifest.webmanifest",
    icons: {
      icon: [
        { url: "/favicon-ri.ico", sizes: "48x48" },
        { url: "/icons/ri-16.png", sizes: "16x16", type: "image/png" },
        { url: "/icons/ri-32.png", sizes: "32x32", type: "image/png" },
        { url: "/icons/ri-192.png", sizes: "192x192", type: "image/png" },
        { url: "/icons/ri-512.png", sizes: "512x512", type: "image/png" },
      ],
      apple: [{ url: "/icons/ri-apple-touch.png", sizes: "180x180", type: "image/png" }],
      shortcut: ["/icons/ri-192.png"],
    },
    appleWebApp: {
      capable: true,
      statusBarStyle: "black-translucent",
      title: "Recruta Indústria",
    },
    formatDetection: {
      telephone: false,
    },
    other: {
      "format-detection": "telephone=no, date=no, email=no, address=no",
      "apple-mobile-web-app-capable": "yes",
      "apple-mobile-web-app-status-bar-style": "black-translucent",
      "apple-mobile-web-app-title": "Recruta Indústria",
    },
  };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
  themeColor: "#3A3A3A",
};

async function resolveUiLocale(): Promise<SupportedLocale> {
  return resolveInterfaceLocale();
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const locale = await resolveUiLocale();
  bindLocale(locale);
  // Um idioma só — hidrata o cliente sem Suspense/tela vazia; JS inicial continua sem os 11 JSON.
  const foreignCatalog = await loadForeignCatalog(locale);
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": "https://www.recrutaindustria.com/#organization",
        name: "Recruta Indústria",
        url: "https://www.recrutaindustria.com/",
        logo: "https://www.recrutaindustria.com/logo-recruta.png?v=20261201b",
        email: "contato@recrutaindustria.com",
        description: t("seo.site.description", locale),
        contactPoint: [
          {
            "@type": "ContactPoint",
            contactType: "customer support",
            email: "contato@recrutaindustria.com",
            availableLanguage: [
              "pt-BR",
              "en",
              "es",
              "fr",
              "de",
              "it",
              "pt-PT",
              "zh-CN",
              "ja",
              "ko",
              "ar",
              "hi",
            ],
          },
        ],
        areaServed: [
          { "@type": "Country", name: "Brazil" },
          { "@type": "Place", name: "International" },
        ],
      },
      {
        "@type": "WebSite",
        "@id": "https://www.recrutaindustria.com/#website",
        url: "https://www.recrutaindustria.com/",
        name: "Recruta Indústria",
        description: t("seo.site.description", locale),
        publisher: { "@id": "https://www.recrutaindustria.com/#organization" },
        inLanguage: locale,
        potentialAction: {
          "@type": "SearchAction",
          target: {
            "@type": "EntryPoint",
            urlTemplate: "https://www.recrutaindustria.com/vagas?q={search_term_string}",
          },
          "query-input": "required name=search_term_string",
        },
      },
    ],
  };

  return (
    <html lang={htmlLang(locale)} dir={textDirection(locale)}>
      <body className={`${geistSans.variable} ${geistMono.variable} ${oswald.variable}`}>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <GoogleAdsLoader />
        <ManifestInjector />
        <ServiceWorkerRegister />
        <Providers locale={locale} foreignCatalog={foreignCatalog}>
          <InstallPromptProvider>
            <SiteVisitTracker />
            <SiteLocaleBar locale={locale} />
            {children}
            <SiteEmailFooter />
            <CookieConsentBanner />
          </InstallPromptProvider>
        </Providers>
      </body>
    </html>
  );
}
