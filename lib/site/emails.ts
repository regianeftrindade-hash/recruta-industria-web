/**
 * Endereços institucionais e transacionais.
 *
 * Fallbacks = caixas Hostinger atuais. Endereços @recruitind.com são apenas
 * propostas documentadas — NÃO entram como fallback e NÃO devem ser usados
 * até caixas/DNS/aliases existirem e a proprietária autorizar a troca.
 */

export const DEFAULT_EMAIL_CONTACT = "contato@recrutaindustria.com";
export const DEFAULT_EMAIL_SUPPORT = "suporte@recrutaindustria.com";
export const DEFAULT_EMAIL_ADMIN_ALIAS = "recrutamento@recrutaindustria.com";

/**
 * Propostas futuras (inativas). Não usar em runtime sem validação operacional.
 * Mantidas só para documentação e checklists de migração.
 */
export const PROPOSED_RECRUITIND_EMAILS = {
  contact: "contact@recruitind.com",
  support: "support@recruitind.com",
  noReply: "no-reply@recruitind.com",
  billing: "billing@recruitind.com",
  privacy: "privacy@recruitind.com",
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
    contact,
  );
  const privacy = readEnvEmail(
    env,
    ["NEXT_PUBLIC_EMAIL_PRIVACY", "EMAIL_PRIVACY"],
    contact,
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
