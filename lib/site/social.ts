/**
 * Perfis oficiais de redes sociais.
 *
 * Campos vazios por padrão — não inventar URLs. sameAs do JSON-LD só inclui
 * links não vazios quando a proprietária fornecer os oficiais.
 */

export type SiteSocialProfiles = {
  youtube: string;
  x: string;
  linkedin: string;
  instagram: string;
  facebook: string;
};

function readUrl(env: NodeJS.ProcessEnv, key: string): string {
  const value = String(env[key] || "").trim();
  if (!value) return "";
  try {
    const url = new URL(value);
    if (url.protocol !== "http:" && url.protocol !== "https:") return "";
    return url.toString().replace(/\/$/, "");
  } catch {
    return "";
  }
}

export function siteSocialProfiles(env: NodeJS.ProcessEnv = process.env): SiteSocialProfiles {
  return {
    youtube: readUrl(env, "NEXT_PUBLIC_SOCIAL_YOUTUBE"),
    x: readUrl(env, "NEXT_PUBLIC_SOCIAL_X"),
    linkedin: readUrl(env, "NEXT_PUBLIC_SOCIAL_LINKEDIN"),
    instagram: readUrl(env, "NEXT_PUBLIC_SOCIAL_INSTAGRAM"),
    facebook: readUrl(env, "NEXT_PUBLIC_SOCIAL_FACEBOOK"),
  };
}

/** Lista sameAs para Organization JSON-LD (somente URLs reais). */
export function organizationSameAs(env: NodeJS.ProcessEnv = process.env): string[] {
  const profiles = siteSocialProfiles(env);
  return Object.values(profiles).filter(Boolean);
}

/** True se há ao menos um perfil oficial configurado. */
export function hasConfiguredSocialProfiles(env: NodeJS.ProcessEnv = process.env): boolean {
  return organizationSameAs(env).length > 0;
}
