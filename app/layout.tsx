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
import { languageAlternatesRelative, absoluteSiteUrl } from "@/lib/seo/language-alternates";
import {
  BRAND_INTERNATIONAL_NAME,
  BRAND_LOCAL_NAME,
  activeBrandName,
  activeBrandShortName,
  SYMBOL_ASSET_VERSION,
} from "@/lib/site/brand";
import { siteEmails } from "@/lib/site/emails";
import { indexableSiteOrigin } from "@/lib/site/origin";
import { organizationSameAs } from "@/lib/site/social";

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
  const brand = activeBrandName();
  const siteOrigin = indexableSiteOrigin();

  return {
    metadataBase: new URL(siteOrigin),
    title: {
      default: titleDefault,
      template: t("seo.site.titleTemplate", locale),
    },
    description,
    applicationName: brand,
    keywords: [
      "recrutamento industrial",
      "vagas indústria",
      "profissional industrial",
      "soldador",
      "CNC",
      "chão de fábrica",
      BRAND_LOCAL_NAME,
      BRAND_INTERNATIONAL_NAME,
    ],
    authors: [{ name: brand }],
    creator: brand,
    publisher: brand,
    alternates: {
      canonical: "/",
      // Mesma URL para todos os idiomas (cookie / Accept-Language; sem prefixo de rota).
      languages: languageAlternatesRelative("/"),
    },
    openGraph: {
      type: "website",
      locale: ogLocale,
      url: absoluteSiteUrl("/"),
      siteName: brand,
      title: titleDefault,
      description: ogDescription,
      images: [
        {
          url: "/logo-recruta.png?v=20261204q",
          width: 1225,
          height: 499,
          alt: BRAND_INTERNATIONAL_NAME,
        },
      ],
    },
    twitter: {
      // Logo existente não é card 1.91:1 — `summary` evita inventar asset social.
      card: "summary",
      title: titleDefault,
      description: twitterDescription,
      images: ["/logo-recruta.png?v=20261204q"],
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
        { url: `/favicon-ri.ico?v=${SYMBOL_ASSET_VERSION}`, sizes: "48x48" },
        { url: `/icons/ri-16.png?v=${SYMBOL_ASSET_VERSION}`, sizes: "16x16", type: "image/png" },
        { url: `/icons/ri-32.png?v=${SYMBOL_ASSET_VERSION}`, sizes: "32x32", type: "image/png" },
        { url: `/icons/ri-192.png?v=${SYMBOL_ASSET_VERSION}`, sizes: "192x192", type: "image/png" },
        { url: `/icons/ri-512.png?v=${SYMBOL_ASSET_VERSION}`, sizes: "512x512", type: "image/png" },
      ],
      apple: [{ url: `/icons/ri-apple-touch.png?v=${SYMBOL_ASSET_VERSION}`, sizes: "180x180", type: "image/png" }],
      shortcut: [`/icons/ri-192.png?v=${SYMBOL_ASSET_VERSION}`],
    },
    appleWebApp: {
      capable: true,
      statusBarStyle: "black-translucent",
      title: activeBrandShortName(),
    },
    formatDetection: {
      telephone: false,
    },
    other: {
      "format-detection": "telephone=no, date=no, email=no, address=no",
      "apple-mobile-web-app-capable": "yes",
      "apple-mobile-web-app-status-bar-style": "black-translucent",
      "apple-mobile-web-app-title": activeBrandShortName(),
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
  const siteOrigin = indexableSiteOrigin();
  const brand = activeBrandName();
  const emails = siteEmails();
  const sameAs = organizationSameAs();
  const organizationId = `${siteOrigin}/#organization`;
  const websiteId = `${siteOrigin}/#website`;
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": organizationId,
        name: brand,
        alternateName: [BRAND_LOCAL_NAME, BRAND_INTERNATIONAL_NAME].filter(
          (name, index, all) => name !== brand && all.indexOf(name) === index,
        ),
        url: absoluteSiteUrl("/"),
        logo: absoluteSiteUrl("/logo-recruta.png?v=20261204q"),
        email: emails.contact,
        description: t("seo.site.description", locale),
        ...(sameAs.length > 0 ? { sameAs } : {}),
        contactPoint: [
          {
            "@type": "ContactPoint",
            contactType: "customer support",
            email: emails.support || emails.contact,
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
        "@id": websiteId,
        url: absoluteSiteUrl("/"),
        name: brand,
        description: t("seo.site.description", locale),
        publisher: { "@id": organizationId },
        inLanguage: locale,
        potentialAction: {
          "@type": "SearchAction",
          target: {
            "@type": "EntryPoint",
            urlTemplate: `${siteOrigin}/vagas?q={search_term_string}`,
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
