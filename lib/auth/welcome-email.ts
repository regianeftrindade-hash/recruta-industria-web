import { sendEmailDetailed } from "@/lib/infra/email";
import { resolveLocale, type SupportedLocale } from "@/lib/i18n/locales";
import { t } from "@/lib/i18n/translate";
import type { MessageKey } from "@/lib/i18n/messages/pt-BR";
import { emailHomeUrl } from "@/lib/notifications/email-home-link";
import { renderMailDocument } from "@/lib/professional/proposal-email";
import type { CompanyVerificationStatus } from "@/lib/company/company-verification";

/**
 * E-mail de boas-vindas enviado uma única vez, na criação real da conta
 * (cadastro de profissional ou de empresa). Reenvio, complemento de perfil
 * e atualização de cadastro não chamam este módulo.
 */

export type WelcomeEmailContent = { subject: string; html: string; text: string };

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function fill(template: string, vars: Record<string, string>): string {
  return template.replace(/\{([a-zA-Z]+)\}/g, (_match, key: string) => vars[key] ?? "");
}

function text(key: MessageKey, locale: SupportedLocale, vars: Record<string, string> = {}): string {
  return fill(t(key, locale), vars);
}

/** Mesmo padrão visual dos e-mails de atividade (título dourado, botão e rodapé). */
function welcomeShell(locale: SupportedLocale, title: string, bodyHtml: string, homeUrl: string): string {
  return renderMailDocument(
    locale,
    title,
    `${bodyHtml}
  <p style="margin-top: 24px;"><a href="${escapeHtml(homeUrl)}" style="display: inline-block; background: #b8860b; color: #fff; padding: 10px 20px; text-decoration: none; border-radius: 4px;">${escapeHtml(text("mail.welcome.cta", locale))}</a></p>
  <p style="font-size: 12px; color: #666; margin-top: 32px;">${escapeHtml(text("mail.welcome.footer", locale))}</p>`,
  );
}

export function renderProfessionalWelcomeEmail(input: {
  locale?: string | null;
  recipientName: string;
  homeUrl: string;
}): WelcomeEmailContent {
  const locale = resolveLocale(input.locale);
  const name = input.recipientName.trim() || text("mail.fallback.professional", locale);
  const body = `<p>${escapeHtml(text("mail.welcome.professional.hello", locale, { name }))}</p>
       <p>${escapeHtml(text("mail.welcome.professional.body", locale))}</p>
       <p>${escapeHtml(text("mail.welcome.professional.next", locale))}</p>`;
  return {
    subject: text("mail.welcome.professional.subject", locale),
    html: welcomeShell(locale, text("mail.welcome.professional.title", locale), body, input.homeUrl),
    text: text("mail.welcome.professional.text", locale, { name, url: input.homeUrl }),
  };
}

/**
 * Empresa: enquanto o status não for VERIFIED (padrão PENDING no cadastro),
 * o texto diz apenas que o cadastro foi recebido e está em análise.
 */
export function renderCompanyWelcomeEmail(input: {
  locale?: string | null;
  recipientName: string;
  companyName: string;
  verificationStatus: CompanyVerificationStatus | string | null | undefined;
  homeUrl: string;
}): WelcomeEmailContent {
  const locale = resolveLocale(input.locale);
  const name = input.recipientName.trim() || input.companyName.trim();
  const company = input.companyName.trim() || text("mail.fallback.company", locale);
  const verified = input.verificationStatus === "VERIFIED";
  const vars = { name, company, url: input.homeUrl };
  const paragraphs = verified
    ? [text("mail.welcome.company.verifiedBody", locale, vars)]
    : [
        text("mail.welcome.company.pendingBody", locale, vars),
        text("mail.welcome.company.pendingNext", locale, vars),
      ];
  const body = `<p>${escapeHtml(text("mail.welcome.company.hello", locale, vars))}</p>
       ${paragraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join("\n       ")}`;
  return {
    subject: text("mail.welcome.company.subject", locale),
    html: welcomeShell(locale, text("mail.welcome.company.title", locale), body, input.homeUrl),
    text: text(verified ? "mail.welcome.company.verifiedText" : "mail.welcome.company.pendingText", locale, vars),
  };
}

export type WelcomeEmailResult = "sent" | "failed" | "skipped_duplicate";

/** Guarda de processo: a mesma conta não recebe duas boas-vindas na mesma instância. */
const welcomedUserIds = new Set<string>();

/** Só para testes. */
export function __resetWelcomeEmailGuardForTests(): void {
  welcomedUserIds.clear();
}

export type WelcomeEmailInput =
  | {
      kind: "professional";
      userId: string;
      to: string;
      locale?: string | null;
      recipientName: string;
    }
  | {
      kind: "company";
      userId: string;
      to: string;
      locale?: string | null;
      recipientName: string;
      companyName: string;
      verificationStatus: CompanyVerificationStatus | string | null | undefined;
    };

/**
 * Envia as boas-vindas e nunca lança: a falha de SMTP não pode desfazer o cadastro.
 * O log não inclui e-mail, senha, token nem corpo da mensagem.
 */
export async function sendWelcomeEmail(input: WelcomeEmailInput): Promise<WelcomeEmailResult> {
  if (welcomedUserIds.has(input.userId)) return "skipped_duplicate";
  welcomedUserIds.add(input.userId);

  try {
    const homeUrl = emailHomeUrl();
    const content =
      input.kind === "professional"
        ? renderProfessionalWelcomeEmail({ locale: input.locale, recipientName: input.recipientName, homeUrl })
        : renderCompanyWelcomeEmail({
            locale: input.locale,
            recipientName: input.recipientName,
            companyName: input.companyName,
            verificationStatus: input.verificationStatus,
            homeUrl,
          });
    const result = await sendEmailDetailed({ to: input.to, ...content });
    if (result.ok) return "sent";
    console.error("[welcome-email] envio não concluído", {
      kind: input.kind,
      userId: input.userId,
      reason: result.error ?? "unknown",
    });
    return "failed";
  } catch (error) {
    console.error("[welcome-email] erro ao enviar", {
      kind: input.kind,
      userId: input.userId,
      reason: error instanceof Error ? error.name : "unknown",
    });
    return "failed";
  }
}
