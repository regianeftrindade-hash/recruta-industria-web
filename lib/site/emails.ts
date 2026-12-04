/**
 * Endereços institucionais e transacionais — RecruitInd.
 *
 * Fallbacks = caixas @recruitind.com (ativar só após DNS/MX/SMTP).
 * Endereços legados BR ficam em LEGACY_* para documentação/rollback.
 *
 * admin@recruitind.com é identidade de login administrativo (allowlist),
 * distinta do contato público (contact@) e do suporte (support@).
 */

export const DEFAULT_EMAIL_CONTACT = "contact@recruitind.com";
export const DEFAULT_EMAIL_SUPPORT = "support@recruitind.com";
export const DEFAULT_EMAIL_BILLING = "billing@recruitind.com";
export const DEFAULT_EMAIL_PRIVACY = "privacy@recruitind.com";
/** Alias da caixa usada no From da inbox admin (não misturar com contact@). */
export const DEFAULT_EMAIL_ADMIN_ALIAS = "admin@recruitind.com";

/** Caixas legadas (Hostinger BR) — rollback / referência histórica. */
export const LEGACY_EMAILS = {
  contact: "contato@recrutaindustria.com",
  support: "suporte@recrutaindustria.com",
  adminAlias: "recrutamento@recrutaindustria.com",
} as const;

/**
 * @deprecated Use DEFAULT_EMAIL_* — mantido para testes/docs que ainda referenciam o nome.
 */
export const PROPOSED_RECRUITIND_EMAILS = {
  contact: DEFAULT_EMAIL_CONTACT,
  support: DEFAULT_EMAIL_SUPPORT,
  noReply: "no-reply@recruitind.com",
  billing: DEFAULT_EMAIL_BILLING,
  privacy: DEFAULT_EMAIL_PRIVACY,
  admin: DEFAULT_EMAIL_ADMIN_ALIAS,
} as const;

function readEnvEmail(
  env: NodeJS.ProcessEnv,
  keys: string[],
  fallback: string,
): string {
  for (const key of keys) {
    const value = String(env[key] || "").trim();
    if (value.includes("@")) return value;
  }
  return fallback;
}

export type SiteEmails = {
  /** Remetente preferencial (cabeçalho). Envelope SMTP continua em SMTP_USER. */
  from: string;
  replyTo: string;
  support: string;
  contact: string;
  billing: string;
  privacy: string;
  adminAlias: string;
};

export function siteEmails(env: NodeJS.ProcessEnv = process.env): SiteEmails {
  const contact = readEnvEmail(
    env,
    ["NEXT_PUBLIC_EMAIL_CONTACT", "EMAIL_CONTACT", "CONTACT_EMAIL"],
    DEFAULT_EMAIL_CONTACT,
  );
  const support = readEnvEmail(
    env,
    ["NEXT_PUBLIC_EMAIL_SUPPORT", "EMAIL_SUPPORT", "SUPPORT_EMAIL"],
    DEFAULT_EMAIL_SUPPORT,
  );
  const billing = readEnvEmail(
    env,
    ["NEXT_PUBLIC_EMAIL_BILLING", "EMAIL_BILLING"],
    DEFAULT_EMAIL_BILLING,
  );
  const privacy = readEnvEmail(
    env,
    ["NEXT_PUBLIC_EMAIL_PRIVACY", "EMAIL_PRIVACY"],
    DEFAULT_EMAIL_PRIVACY,
  );
  const adminAlias = readEnvEmail(
    env,
    ["EMAIL_ADMIN_ALIAS", "ADMIN_MAILBOX_ALIAS"],
    DEFAULT_EMAIL_ADMIN_ALIAS,
  );
  const from = readEnvEmail(
    env,
    ["EMAIL_FROM", "SMTP_FROM"],
    contact,
  );
  const replyTo = readEnvEmail(
    env,
    ["EMAIL_REPLY_TO"],
    contact,
  );

  return { from, replyTo, support, contact, billing, privacy, adminAlias };
}
