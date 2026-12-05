/**
 * Origem pública do site — única fonte para canônicos, hreflang, OG, PWA e links.
 *
 * Padrão canônico: https://www.recruitind.com
 * Domínio legado brasileiro permanece em LEGACY_* para transição/rollback e
 * allowedPublicOrigins (links internos ainda válidos durante o cutover).
 *
 * Em Production, até DNS/TLS do domínio novo estarem prontos, pinne
 * SITE_ORIGIN / NEXT_PUBLIC_SITE_ORIGIN no domínio legado.
 */

/** Domínio público canônico (RecruitInd). */
export const DEFAULT_PUBLIC_SITE_ORIGIN = "https://www.recruitind.com";

/** Apex do domínio canônico (redirect www). */
export const DEFAULT_PUBLIC_SITE_APEX = "recruitind.com";

/**
 * Domínio legado brasileiro (transição ~30 dias / rollback).
 * Não é o fallback de SEO — só entra via env explícita.
 */
export const LEGACY_PUBLIC_SITE_ORIGIN = "https://www.recrutaindustria.com";

export const LEGACY_PUBLIC_SITE_APEX = "recrutaindustria.com";

/** Alias histórico do alvo internacional (agora igual ao default). */
export const PREPARED_INTERNATIONAL_SITE_ORIGIN = DEFAULT_PUBLIC_SITE_ORIGIN;

export const PREPARED_INTERNATIONAL_SITE_APEX = DEFAULT_PUBLIC_SITE_APEX;

function cleanOrigin(raw: string | undefined | null): string | null {
  const value = String(raw || "").trim().replace(/\/$/, "");
  if (!value) return null;
  try {
    const url = new URL(value.includes("://") ? value : `https://${value}`);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    if (!url.hostname) return null;
    return `${url.protocol}//${url.host}`;
  } catch {
    return null;
  }
}

function isLocalhostOrigin(origin: string): boolean {
  return /localhost|127\.0\.0\.1/i.test(origin);
}

/**
 * Origem canônica de marca (SEO, sitemap, robots, JSON-LD, vagas públicas, PWA).
 * Ignora NEXTAUTH_URL — preview aliases NÃO entram em canônicos.
 */
export function resolveConfiguredSiteOrigin(env: NodeJS.ProcessEnv = process.env): string {
  const candidates = [
    env.NEXT_PUBLIC_SITE_ORIGIN,
    env.SITE_ORIGIN,
    env.APP_URL,
  ];
  for (const candidate of candidates) {
    const origin = cleanOrigin(candidate);
    if (origin) return origin;
  }
  return DEFAULT_PUBLIC_SITE_ORIGIN;
}

/** Alias SEO — sempre a origem canônica configurada (nunca preview via NEXTAUTH). */
export function getSeoSiteOrigin(env: NodeJS.ProcessEnv = process.env): string {
  return resolveConfiguredSiteOrigin(env);
}

/**
 * Origem que pode ir para o Google (canonical, sitemap, hreflang, vaga pública).
 * Um pin de rollback no domínio antigo não pode virar URL canônica.
 */
export function indexableSiteOrigin(env: NodeJS.ProcessEnv = process.env): string {
  const origin = getSeoSiteOrigin(env);
  try {
    const host = new URL(origin).hostname.toLowerCase();
    if (host === LEGACY_PUBLIC_SITE_APEX || host.endsWith(`.${LEGACY_PUBLIC_SITE_APEX}`)) {
      return DEFAULT_PUBLIC_SITE_ORIGIN;
    }
  } catch {
    return DEFAULT_PUBLIC_SITE_ORIGIN;
  }
  return origin;
}

/**
 * Origem pública de marca. Mesma regra do canônico — NEXTAUTH_URL não desvia SEO/vagas.
 * Preferir este helper (ou getSeoSiteOrigin) em links absolutos públicos.
 */
export function resolvePublicSiteOrigin(env: NodeJS.ProcessEnv = process.env): string {
  return resolveConfiguredSiteOrigin(env);
}

/**
 * Origem operacional para links de e-mail / reset / callbacks.
 * Production → canônico. Preview → NEXTAUTH_URL estável se houver. Local → NEXTAUTH ou host.
 */
export function resolveOperationalSiteOrigin(
  env: NodeJS.ProcessEnv = process.env,
  requestHost?: { host?: string | null; proto?: string | null } | null,
): string {
  const configured = resolveConfiguredSiteOrigin(env);
  const vercelEnv = String(env.VERCEL_ENV || "").trim();

  if (vercelEnv === "production") return configured;

  if (vercelEnv === "preview") {
    const auth = cleanOrigin(env.NEXTAUTH_URL);
    if (auth && !isLocalhostOrigin(auth)) return auth;
    return configured;
  }

  const auth = cleanOrigin(env.NEXTAUTH_URL);
  if (auth) return auth;

  const host = String(requestHost?.host || "").split(":")[0].trim();
  if (host) {
    const proto = String(requestHost?.proto || "http").trim() || "http";
    const fromRequest = cleanOrigin(`${proto}://${host}`);
    if (fromRequest) return fromRequest;
  }

  // Dev local sem NEXTAUTH: não força o domínio canônico de produção.
  if (String(env.NODE_ENV || "").trim() !== "production" && env.VERCEL !== "1") {
    return "http://localhost:3000";
  }

  return configured;
}

export function siteHostname(env: NodeJS.ProcessEnv = process.env): string {
  try {
    return new URL(resolveConfiguredSiteOrigin(env)).hostname;
  } catch {
    return "www.recruitind.com";
  }
}

/** Apex correspondente à origem canônica (remove www.). */
export function siteApexHostname(env: NodeJS.ProcessEnv = process.env): string {
  return siteHostname(env).replace(/^www\./i, "");
}

/** Origens aceitas para validar links internos (canônico + legado + ativo). */
export function allowedPublicOrigins(env: NodeJS.ProcessEnv = process.env): string[] {
  const active = resolveConfiguredSiteOrigin(env);
  const set = new Set<string>([
    DEFAULT_PUBLIC_SITE_ORIGIN,
    LEGACY_PUBLIC_SITE_ORIGIN,
    active,
  ]);
  return [...set];
}

/** True se a origem ativa ainda é o domínio brasileiro legado. */
export function isLegacyPublicOriginActive(env: NodeJS.ProcessEnv = process.env): boolean {
  const active = resolveConfiguredSiteOrigin(env).toLowerCase();
  return (
    active === LEGACY_PUBLIC_SITE_ORIGIN.toLowerCase()
    || active === `https://${LEGACY_PUBLIC_SITE_APEX}`.toLowerCase()
  );
}

/** True se recruitind.com está ativo (default ou via env). */
export function isPreparedInternationalOriginActive(env: NodeJS.ProcessEnv = process.env): boolean {
  const active = resolveConfiguredSiteOrigin(env).toLowerCase();
  return (
    active === DEFAULT_PUBLIC_SITE_ORIGIN.toLowerCase()
    || active === `https://${DEFAULT_PUBLIC_SITE_APEX}`.toLowerCase()
  );
}
