/**
 * Origem pública do site — única fonte para canônicos, hreflang, OG, PWA e links.
 *
 * Domínio atual permanece o padrão. recruitind.com fica preparado, mas só entra
 * em vigor se SITE_ORIGIN / NEXT_PUBLIC_SITE_ORIGIN for definido explicitamente.
 */

/** Domínio público em produção hoje (fallback seguro). */
export const DEFAULT_PUBLIC_SITE_ORIGIN = "https://www.recrutaindustria.com";

/** Apex do domínio atual (redirect www). */
export const DEFAULT_PUBLIC_SITE_APEX = "recrutaindustria.com";

/**
 * Domínio internacional preparado para a migração futura.
 * NÃO usar como fallback — ativação só via variável de ambiente.
 */
export const PREPARED_INTERNATIONAL_SITE_ORIGIN = "https://www.recruitind.com";

export const PREPARED_INTERNATIONAL_SITE_APEX = "recruitind.com";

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

/**
 * Origem canônica configurada (ignora NEXTAUTH_URL).
 * Usada para fixar auth/canônicos em Production sem ecoar um NEXTAUTH_URL errado.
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

/**
 * Resolve a origem pública por ambiente.
 * Ordem: NEXT_PUBLIC_SITE_ORIGIN → SITE_ORIGIN → APP_URL → NEXTAUTH_URL (não-localhost) → default.
 */
export function resolvePublicSiteOrigin(env: NodeJS.ProcessEnv = process.env): string {
  const configured = resolveConfiguredSiteOrigin(env);
  if (configured !== DEFAULT_PUBLIC_SITE_ORIGIN) return configured;

  // Sem SITE_ORIGIN explícito: tenta NEXTAUTH_URL estável (preview/alias).
  if (
    !env.NEXT_PUBLIC_SITE_ORIGIN
    && !env.SITE_ORIGIN
    && !env.APP_URL
  ) {
    const auth = cleanOrigin(env.NEXTAUTH_URL);
    if (auth && !/localhost|127\.0\.0\.1/i.test(auth)) return auth;
  }

  return configured;
}

/** Alias SEO — mesma origem pública. */
export function getSeoSiteOrigin(env: NodeJS.ProcessEnv = process.env): string {
  return resolvePublicSiteOrigin(env);
}

export function siteHostname(env: NodeJS.ProcessEnv = process.env): string {
  try {
    return new URL(resolvePublicSiteOrigin(env)).hostname;
  } catch {
    return "www.recrutaindustria.com";
  }
}

/** Apex correspondente à origem ativa (remove www.). */
export function siteApexHostname(env: NodeJS.ProcessEnv = process.env): string {
  return siteHostname(env).replace(/^www\./i, "");
}

/** Origens aceitas para validar links internos (default + ativo). */
export function allowedPublicOrigins(env: NodeJS.ProcessEnv = process.env): string[] {
  const active = resolvePublicSiteOrigin(env);
  const set = new Set<string>([DEFAULT_PUBLIC_SITE_ORIGIN, active]);
  return [...set];
}

/** True se a origem ativa ainda é o domínio brasileiro atual. */
export function isLegacyPublicOriginActive(env: NodeJS.ProcessEnv = process.env): boolean {
  return resolvePublicSiteOrigin(env) === DEFAULT_PUBLIC_SITE_ORIGIN;
}

/** True se recruitind.com foi ativado explicitamente via env. */
export function isPreparedInternationalOriginActive(env: NodeJS.ProcessEnv = process.env): boolean {
  const active = resolvePublicSiteOrigin(env).toLowerCase();
  return (
    active === PREPARED_INTERNATIONAL_SITE_ORIGIN.toLowerCase()
    || active === `https://${PREPARED_INTERNATIONAL_SITE_APEX}`.toLowerCase()
  );
}
