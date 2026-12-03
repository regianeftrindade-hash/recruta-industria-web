import { afterEach, describe, expect, it } from "vitest";
import {
  resolveSmtpFromHeader,
  resolveSmtpReplyTo,
} from "@/lib/infra/email";
import { DEFAULT_EMAIL_CONTACT } from "@/lib/site/emails";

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
      SMTP_USER: "contato@recrutaindustria.com",
      EMAIL_FROM: "Recruta Indústria <contato@recrutaindustria.com>",
    } as NodeJS.ProcessEnv);
    expect(from.toLowerCase()).toContain("contato@recrutaindustria.com");
    expect(from).not.toContain("recruitind.com");
  });

  it("From rejeita endereço diferente do SMTP_USER e força a caixa autenticada", () => {
    const from = resolveSmtpFromHeader({
      SMTP_USER: "contato@recrutaindustria.com",
      EMAIL_FROM: "RecruitInd <no-reply@recruitind.com>",
    } as NodeJS.ProcessEnv);
    expect(from).toContain("contato@recrutaindustria.com");
    expect(from).not.toContain("recruitind.com");
  });

  it("Reply-To usa EMAIL_REPLY_TO quando configurado", () => {
    process.env.EMAIL_REPLY_TO = "suporte@recrutaindustria.com";
    expect(resolveSmtpReplyTo(undefined)).toBe("suporte@recrutaindustria.com");
  });

  it("Reply-To do caller sobrescreve o central", () => {
    process.env.EMAIL_REPLY_TO = "suporte@recrutaindustria.com";
    expect(resolveSmtpReplyTo("empresa@cliente.com")).toBe("empresa@cliente.com");
  });

  it("Reply-To fallback é o contato atual, nunca @recruitind.com", () => {
    delete process.env.EMAIL_REPLY_TO;
    delete process.env.EMAIL_CONTACT;
    delete process.env.NEXT_PUBLIC_EMAIL_CONTACT;
    delete process.env.CONTACT_EMAIL;
    expect(resolveSmtpReplyTo(undefined)).toBe(DEFAULT_EMAIL_CONTACT);
    expect(resolveSmtpReplyTo(undefined)).not.toMatch(/@recruitind\.com$/i);
  });
});
