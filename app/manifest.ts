import type { MetadataRoute } from "next";
import {
  BRAND_INTERNATIONAL_NAME,
  SYMBOL_ASSET_VERSION,
  activeBrandName,
  activeBrandShortName,
} from "@/lib/site/brand";
import { resolvePublicSiteOrigin } from "@/lib/site/origin";

/**
 * Manifest PWA dinâmico — origem canônica e marca por ambiente.
 * Fonte única de `/manifest.webmanifest` (e alias `/manifest.json` via rewrite).
 */
export default function manifest(): MetadataRoute.Manifest {
  const origin = resolvePublicSiteOrigin();
  const brand = activeBrandName();
  return {
    id: `${origin}/`,
    name: brand,
    short_name: activeBrandShortName(),
    description: "Plataforma de recrutamento para a indústria",
    start_url: "/?source=pwa",
    scope: "/",
    display: "standalone",
    orientation: "any",
    background_color: "#3A3A3A",
    theme_color: "#3A3A3A",
    lang: "pt-BR",
    dir: "ltr",
    categories: ["business", "productivity"],
    prefer_related_applications: false,
    icons: [
      {
        src: `/icons/ri-192.png?v=${SYMBOL_ASSET_VERSION}`,
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: `/icons/ri-512.png?v=${SYMBOL_ASSET_VERSION}`,
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: `/icons/ri-512-maskable.png?v=${SYMBOL_ASSET_VERSION}`,
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
    shortcuts: [
      {
        name: "Painel profissional",
        short_name: "Profissional",
        url: "/professional/dashboard",
        icons: [{ src: `/icons/ri-192.png?v=${SYMBOL_ASSET_VERSION}`, sizes: "192x192", type: "image/png" }],
      },
      {
        name: "Painel empresa",
        short_name: "Empresa",
        url: "/company/dashboard-empresa",
        icons: [{ src: `/icons/ri-192.png?v=${SYMBOL_ASSET_VERSION}`, sizes: "192x192", type: "image/png" }],
      },
      {
        name: `Baixar aplicativo`,
        short_name: "Instalar",
        url: "/baixar-app",
        icons: [{ src: `/icons/ri-192.png?v=${SYMBOL_ASSET_VERSION}`, sizes: "192x192", type: "image/png" }],
      },
    ],
  };
}

/** Fallback documentado alinhado à marca comercial padrão. */
export const MANIFEST_FALLBACK_BRAND = BRAND_INTERNATIONAL_NAME;
