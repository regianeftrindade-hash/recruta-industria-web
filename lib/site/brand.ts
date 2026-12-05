/**
 * Identidade de marca — RecruitInd (marca comercial internacional).
 *
 * Nome jurídico / controladora permanece em `@/lib/legal/controller-identity`
 * e NÃO deve ser misturado com a marca comercial.
 */

/** Marca comercial ativa (padrão). */
export const BRAND_INTERNATIONAL_NAME = "RecruitInd";

/** Nome legado brasileiro (rollback / textos históricos). */
export const BRAND_LOCAL_NAME = "Recruta Indústria";

/** Posicionamento internacional (marketing). */
export const BRAND_INTERNATIONAL_TAGLINE = "Global Industrial Recruitment Platform";

/** Nome curto para PWA / atalhos. */
export const BRAND_SHORT_NAME = "RecruitInd";

/** Nome curto legado. */
export const BRAND_LOCAL_SHORT_NAME = "Recruta";

/** Cache do símbolo oficial no favicon e nos ícones PWA. Não altera o logotipo. */
export const SYMBOL_ASSET_VERSION = "20261205a";

/**
 * Marca ativa na UI/metadados.
 * Padrão = RecruitInd. Override via NEXT_PUBLIC_BRAND_NAME.
 */
export function activeBrandName(env: NodeJS.ProcessEnv = process.env): string {
  const configured = String(env.NEXT_PUBLIC_BRAND_NAME || "").trim();
  if (configured) return configured;
  return BRAND_INTERNATIONAL_NAME;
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
