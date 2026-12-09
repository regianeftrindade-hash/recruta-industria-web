import { beforeEach, describe, expect, it, vi } from "vitest";

const { sendEmailDetailed } = vi.hoisted(() => ({ sendEmailDetailed: vi.fn() }));
vi.mock("@/lib/infra/email", () => ({ sendEmailDetailed }));

import {
  __resetWelcomeEmailGuardForTests,
  renderCompanyWelcomeEmail,
  renderProfessionalWelcomeEmail,
  sendWelcomeEmail,
} from "@/lib/auth/welcome-email";
import { SUPPORTED_LOCALES } from "@/lib/i18n/locales";
import { t } from "@/lib/i18n/translate";
import type { MessageKey } from "@/lib/i18n/messages/pt-BR";

const HOME = "https://www.recruitind.com/";
const APPROVAL_WORDS = /aprovad|verificad|approved|verified|aprobad|approuv|genehmigt|approvat|承認|批准|승인|معتمد|स्वीकृत/i;

const WELCOME_KEYS = [
  "mail.welcome.cta",
  "mail.welcome.footer",
  "mail.welcome.professional.subject",
  "mail.welcome.professional.title",
  "mail.welcome.professional.hello",
  "mail.welcome.professional.body",
  "mail.welcome.professional.next",
  "mail.welcome.professional.text",
  "mail.welcome.company.subject",
  "mail.welcome.company.title",
  "mail.welcome.company.hello",
  "mail.welcome.company.pendingBody",
  "mail.welcome.company.pendingNext",
  "mail.welcome.company.pendingText",
  "mail.welcome.company.verifiedBody",
  "mail.welcome.company.verifiedText",
] as const satisfies readonly MessageKey[];

describe("catálogo das boas-vindas", () => {
  it("tem as 16 chaves traduzidas nos 12 idiomas, com a marca RecruitInd", () => {
    const pt = WELCOME_KEYS.map((k) => t(k, "pt-BR"));
    for (const locale of SUPPORTED_LOCALES) {
      for (const [i, key] of WELCOME_KEYS.entries()) {
        const value = t(key, locale);
        expect(value, `${locale}:${key}`).toBeTruthy();
        if (locale !== "pt-BR" && !key.endsWith(".hello")) {
          expect(value, `${locale}:${key} não traduzido`).not.toBe(pt[i]);
        }
        expect(value).not.toMatch(/Recruta/);
      }
      expect(t("mail.welcome.professional.subject", locale)).toContain("RecruitInd");
    }
  });
});

describe("renderização", () => {
  it("profissional em inglês", () => {
    const mail = renderProfessionalWelcomeEmail({ locale: "en", recipientName: "Ana", homeUrl: HOME });
    expect(mail.subject).toBe("Welcome to RecruitInd");
    expect(mail.html).toContain('lang="en"');
    expect(mail.html).toContain("Hello, Ana!");
    expect(mail.html).toContain(HOME);
    expect(mail.text).toContain(HOME);
  });

  it("escapa HTML do nome", () => {
    const mail = renderProfessionalWelcomeEmail({ locale: "pt-BR", recipientName: "<b>x</b>", homeUrl: HOME });
    expect(mail.html).not.toContain("<b>x</b>");
    expect(mail.html).toContain("&lt;b&gt;");
  });

  it.each(SUPPORTED_LOCALES)("empresa pendente (%s) diz em análise e não fala em aprovação", (locale) => {
    const mail = renderCompanyWelcomeEmail({
      locale,
      recipientName: "Carlos",
      companyName: "Metal Teste",
      verificationStatus: "PENDING",
      homeUrl: HOME,
    });
    expect(mail.html).toContain(t("mail.welcome.company.pendingBody", locale).split("{company}")[0].trim().slice(0, 6));
    expect(mail.html).toContain("Metal Teste");
    expect(mail.html).not.toContain(t("mail.welcome.company.verifiedBody", locale).replace("{company}", "Metal Teste"));
    expect(`${mail.subject} ${mail.html} ${mail.text}`).not.toMatch(APPROVAL_WORDS);
  });

  it("empresa pendente em pt-BR", () => {
    const mail = renderCompanyWelcomeEmail({
      locale: "pt-BR",
      recipientName: "Carlos",
      companyName: "Metal Teste",
      verificationStatus: "PENDING",
      homeUrl: HOME,
    });
    expect(mail.subject).toBe("Recebemos o cadastro da sua empresa — RecruitInd");
    expect(mail.html).toContain("está em análise pela nossa equipe");
    expect(mail.text).toContain("está em análise");
  });

  it("status desconhecido ou REJECTED também usa o texto de análise", () => {
    for (const status of [null, undefined, "REJECTED", "qualquer"]) {
      const mail = renderCompanyWelcomeEmail({
        locale: "pt-BR",
        recipientName: "C",
        companyName: "E",
        verificationStatus: status,
        homeUrl: HOME,
      });
      expect(mail.html).toContain("em análise");
    }
  });
});

describe("sendWelcomeEmail", () => {
  beforeEach(() => {
    __resetWelcomeEmailGuardForTests();
    sendEmailDetailed.mockReset();
  });

  it("envia pelo SMTP existente sem sobrescrever o remetente (resolveSmtpFromHeader)", async () => {
    sendEmailDetailed.mockResolvedValue({ ok: true });
    const r = await sendWelcomeEmail({
      kind: "professional",
      userId: "u1",
      to: "pro@example.invalid",
      locale: "es",
      recipientName: "Ana",
    });
    expect(r).toBe("sent");
    expect(sendEmailDetailed).toHaveBeenCalledTimes(1);
    const arg = sendEmailDetailed.mock.calls[0][0];
    expect(arg.to).toBe("pro@example.invalid");
    expect(arg.fromHeader).toBeUndefined();
    expect(arg.subject).toBe("Bienvenido a RecruitInd");
  });

  it("falha do SMTP não lança e o log não contém o e-mail", async () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => undefined);
    sendEmailDetailed.mockRejectedValue(new Error("535 auth failed for pro@example.invalid pass=xyz"));
    const r = await sendWelcomeEmail({
      kind: "company",
      userId: "u2",
      to: "pro@example.invalid",
      recipientName: "C",
      companyName: "E",
      verificationStatus: "PENDING",
    });
    expect(r).toBe("failed");
    const logged = JSON.stringify(spy.mock.calls);
    expect(logged).not.toContain("pro@example.invalid");
    expect(logged).not.toContain("xyz");
    spy.mockRestore();
  });

  it("ok:false vira failed", async () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => undefined);
    sendEmailDetailed.mockResolvedValue({ ok: false, error: "SMTP não configurado" });
    const r = await sendWelcomeEmail({ kind: "professional", userId: "u3", to: "a@example.invalid", recipientName: "A" });
    expect(r).toBe("failed");
    spy.mockRestore();
  });

  it("não envia duas vezes para a mesma conta", async () => {
    sendEmailDetailed.mockResolvedValue({ ok: true });
    const input = { kind: "professional" as const, userId: "u4", to: "a@example.invalid", recipientName: "A" };
    expect(await sendWelcomeEmail(input)).toBe("sent");
    expect(await sendWelcomeEmail(input)).toBe("skipped_duplicate");
    expect(sendEmailDetailed).toHaveBeenCalledTimes(1);
  });
});
