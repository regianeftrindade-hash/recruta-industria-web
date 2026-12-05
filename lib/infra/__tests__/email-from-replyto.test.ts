import { afterEach, describe, expect, it } from "vitest";
import {
  getRecrutaSupportEmail,
  resolveSmtpFromHeader,
  resolveSmtpReplyTo,
} from "@/lib/infra/email";
import { DEFAULT_EMAIL_ADMIN_ALIAS, DEFAULT_EMAIL_CONTACT } from "@/lib/site/emails";

const ORIGINAL = { ...process.env };

afterEach(() => {
  for (const key of Object.keys(process.env)) {
    if (!(key in ORIGINAL)) delete process.env[key];
  }
  Object.assign(process.env, ORIGINAL);
});

describe("From / Reply-To centralizados", () => {
  it("From efetivo alinha EMAIL_FROM ao SMTP_USER (Hostinger)", () => {
    const from = resolveSmtpFromHeader({
      SMTP_USER: "contact@recruitind.com",
      EMAIL_FROM: "RecruitInd <contact@recruitind.com>",
    } as NodeJS.ProcessEnv);
    expect(from.toLowerCase()).toContain("contact@recruitind.com");
  });

  it("From rejeita endereço diferente do SMTP_USER e força a caixa autenticada", () => {
    const from = resolveSmtpFromHeader({
      SMTP_USER: "contact@recruitind.com",
      EMAIL_FROM: "RecruitInd <no-reply@recruitind.com>",
    } as NodeJS.ProcessEnv);
    expect(from.toLowerCase()).toContain("contact@recruitind.com");
    expect(from.toLowerCase()).not.toContain("no-reply@");
  });

  it("Reply-To usa EMAIL_REPLY_TO quando configurado", () => {
    process.env.EMAIL_REPLY_TO = "support@recruitind.com";
    expect(resolveSmtpReplyTo(undefined)).toBe("support@recruitind.com");
  });

  it("Reply-To do caller sobrescreve o central", () => {
    process.env.EMAIL_REPLY_TO = "support@recruitind.com";
    expect(resolveSmtpReplyTo("empresa@cliente.com")).toBe("empresa@cliente.com");
  });

  it("Reply-To fallback é o contato padrão RecruitInd", () => {
    delete process.env.EMAIL_REPLY_TO;
    delete process.env.EMAIL_CONTACT;
    delete process.env.NEXT_PUBLIC_EMAIL_CONTACT;
    delete process.env.CONTACT_EMAIL;
    expect(resolveSmtpReplyTo(undefined)).toBe(DEFAULT_EMAIL_CONTACT);
    expect(resolveSmtpReplyTo(undefined)).toBe("contact@recruitind.com");
  });

  it("Reply-To padrão não devolve a caixa antiga", () => {
    process.env.EMAIL_REPLY_TO = "contato@recrutaindustria.com";
    expect(resolveSmtpReplyTo(undefined)).toBe("contact@recruitind.com");
    expect(resolveSmtpReplyTo("empresa@cliente.com")).toBe("empresa@cliente.com");
  });

  it("contato da empresa vai para admin@ mesmo com SMTP e contato antigos", () => {
    process.env.SMTP_USER = "contato@recrutaindustria.com";
    process.env.CONTACT_EMAIL = "contato@recrutaindustria.com";
    process.env.SUPPORT_EMAIL = "suporte@recrutaindustria.com";
    process.env.EMAIL_CONTACT = "contato@recrutaindustria.com";
    process.env.EMAIL_ADMIN_ALIAS = "recrutamento@recrutaindustria.com";
    expect(getRecrutaSupportEmail()).toBe(DEFAULT_EMAIL_ADMIN_ALIAS);
    expect(getRecrutaSupportEmail()).toBe("admin@recruitind.com");
  });

  it("alias admin no domínio novo é respeitado", () => {
    process.env.EMAIL_ADMIN_ALIAS = "admin@recruitind.com";
    expect(getRecrutaSupportEmail()).toBe("admin@recruitind.com");
  });
});
