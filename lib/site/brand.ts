/**
 * Identidade de marca — transição Recruta Indústria → RecruitInd.
 *
 * Nome jurídico / controladora permanece em `@/lib/legal/controller-identity`
 * e NÃO deve ser misturado com a marca comercial.
 */

/** Marca brasileira em uso durante a transição. */
export const BRAND_LOCAL_NAME = "Recruta Indústria";

/** Marca internacional alvo. */
export const BRAND_INTERNATIONAL_NAME = "RecruitInd";

/** Posicionamento internacional (marketing). */
export const BRAND_INTERNATIONAL_TAGLINE = "Global Industrial Recruitment Platform";

/** Nome curto para PWA / atalhos. */
export const BRAND_SHORT_NAME = "Recruta";

/**
 * Marca ativa na UI/metadados.
 * Durante a transição o padrão continua sendo a marca local.
 * Troca explícita só via NEXT_PUBLIC_BRAND_NAME.
 */
export function activeBrandName(env: NodeJS.ProcessEnv = process.env): string {
  const configured = String(env.NEXT_PUBLIC_BRAND_NAME || "").trim();
  if (configured) return configured;
  return BRAND_LOCAL_NAME;
}

/** Nome curto PWA — configurável sem alterar o padrão. */
export function activeBrandShortName(env: NodeJS.ProcessEnv = process.env): string {
  const configured = String(env.NEXT_PUBLIC_BRAND_SHORT_NAME || "").trim();
  if (configured) return configured;
  return BRAND_SHORT_NAME;
}

/** Cabeçalho From de e-mails: "Marca <email>". */
export function brandFromHeader(email: string, env: NodeJS.ProcessEnv = process.env): string {
  const address = String(email || "").trim();
  return `"${activeBrandName(env)}" <${address}>`;
}
