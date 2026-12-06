import { SUPPORTED_LOCALES } from "@/lib/i18n/locales";
import {
  DEFAULT_PUBLIC_SITE_ORIGIN,
  indexableSiteOrigin,
} from "@/lib/site/origin";

/**
 * Estratégia SEO: uma URL por recurso; idioma via cookie / Accept-Language.
 * Gera mapa hreflang (12 locales + x-default) apontando para a mesma URL.
 * Origem = canônica configurada (nunca NEXTAUTH_URL de preview).
 */
export function absoluteSiteUrl(path: string): string {
  const site = indexableSiteOrigin();
  if (!path || path === "/") return `${site}/`;
  return path.startsWith("http") ? path : `${site}${path.startsWith("/") ? path : `/${path}`}`;
}

export function languageAlternates(path: string): Record<string, string> {
  const url = absoluteSiteUrl(path);
  const languages: Record<string, string> = { "x-default": url };
  for (const locale of SUPPORTED_LOCALES) {
    languages[locale] = url;
  }
  return languages;
}

/** Alternates relativos (metadata Next.js `alternates.languages`). */
export function languageAlternatesRelative(path = "/"): Record<string, string> {
  const normalized = !path || path === "/" ? "/" : path.startsWith("/") ? path : `/${path}`;
  const languages: Record<string, string> = { "x-default": normalized };
  for (const locale of SUPPORTED_LOCALES) {
    languages[locale] = normalized;
  }
  return languages;
}

/**
 * Constante de fallback (domínio atual). Preferir `getSeoSiteOrigin()` /
 * `absoluteSiteUrl()` para refletir o ambiente em runtime.
 */
export const SEO_SITE_ORIGIN = DEFAULT_PUBLIC_SITE_ORIGIN;
