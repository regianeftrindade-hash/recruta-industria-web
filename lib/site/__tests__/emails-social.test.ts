import { afterEach, describe, expect, it } from "vitest";
import {
  DEFAULT_EMAIL_CONTACT,
  DEFAULT_EMAIL_SUPPORT,
  PROPOSED_RECRUITIND_EMAILS,
  siteEmails,
} from "@/lib/site/emails";
import { organizationSameAs, siteSocialProfiles } from "@/lib/site/social";

const ORIGINAL = { ...process.env };

afterEach(() => {
  for (const key of Object.keys(process.env)) {
    if (!(key in ORIGINAL)) delete process.env[key];
  }
  Object.assign(process.env, ORIGINAL);
});

describe("siteEmails", () => {
  it("mantém fallbacks Hostinger atuais", () => {
    delete process.env.EMAIL_FROM;
    delete process.env.EMAIL_CONTACT;
    delete process.env.EMAIL_SUPPORT;
    delete process.env.NEXT_PUBLIC_EMAIL_CONTACT;
    delete process.env.NEXT_PUBLIC_EMAIL_SUPPORT;
    delete process.env.SUPPORT_EMAIL;
    delete process.env.CONTACT_EMAIL;
    const emails = siteEmails();
    expect(emails.contact).toBe(DEFAULT_EMAIL_CONTACT);
    expect(emails.support).toBe(DEFAULT_EMAIL_SUPPORT);
    expect(emails.privacy).toBe(DEFAULT_EMAIL_CONTACT);
    expect(emails.billing).toBe(DEFAULT_EMAIL_CONTACT);
    expect(emails.contact).not.toContain("recruitind.com");
  });

  it("não usa propostas @recruitind.com como fallback", () => {
    const emails = siteEmails({});
    for (const value of Object.values(emails)) {
      expect(value).not.toMatch(/@recruitind\.com$/i);
    }
    expect(PROPOSED_RECRUITIND_EMAILS.contact).toBe("contact@recruitind.com");
  });

  it("aceita overrides por ambiente", () => {
    process.env.EMAIL_SUPPORT = "support@recruitind.com";
    process.env.EMAIL_CONTACT = "contact@recruitind.com";
    const emails = siteEmails();
    expect(emails.support).toBe("support@recruitind.com");
    expect(emails.contact).toBe("contact@recruitind.com");
  });
});

describe("siteSocialProfiles", () => {
  it("não inventa perfis quando env está vazia", () => {
    delete process.env.NEXT_PUBLIC_SOCIAL_YOUTUBE;
    delete process.env.NEXT_PUBLIC_SOCIAL_X;
    delete process.env.NEXT_PUBLIC_SOCIAL_LINKEDIN;
    delete process.env.NEXT_PUBLIC_SOCIAL_INSTAGRAM;
    delete process.env.NEXT_PUBLIC_SOCIAL_FACEBOOK;
    const profiles = siteSocialProfiles();
    expect(Object.values(profiles).every((v) => v === "")).toBe(true);
    expect(organizationSameAs()).toEqual([]);
  });

  it("inclui only URLs https válidas", () => {
    process.env.NEXT_PUBLIC_SOCIAL_LINKEDIN = "https://www.linkedin.com/company/recruitind";
    process.env.NEXT_PUBLIC_SOCIAL_X = "not-a-url";
    expect(organizationSameAs()).toEqual([
      "https://www.linkedin.com/company/recruitind",
    ]);
  });
});
