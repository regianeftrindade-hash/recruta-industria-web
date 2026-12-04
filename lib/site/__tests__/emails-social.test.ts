import { afterEach, describe, expect, it } from "vitest";
import {
  DEFAULT_EMAIL_BILLING,
  DEFAULT_EMAIL_CONTACT,
  DEFAULT_EMAIL_PRIVACY,
  DEFAULT_EMAIL_SUPPORT,
  LEGACY_EMAILS,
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
  it("usa fallbacks @recruitind.com", () => {
    delete process.env.EMAIL_FROM;
    delete process.env.EMAIL_CONTACT;
    delete process.env.EMAIL_SUPPORT;
    delete process.env.EMAIL_BILLING;
    delete process.env.EMAIL_PRIVACY;
    delete process.env.NEXT_PUBLIC_EMAIL_CONTACT;
    delete process.env.NEXT_PUBLIC_EMAIL_SUPPORT;
    delete process.env.SUPPORT_EMAIL;
    delete process.env.CONTACT_EMAIL;
    const emails = siteEmails();
    expect(emails.contact).toBe(DEFAULT_EMAIL_CONTACT);
    expect(emails.support).toBe(DEFAULT_EMAIL_SUPPORT);
    expect(emails.privacy).toBe(DEFAULT_EMAIL_PRIVACY);
    expect(emails.billing).toBe(DEFAULT_EMAIL_BILLING);
    expect(emails.contact).toContain("recruitind.com");
    expect(emails.adminAlias).toBe("admin@recruitind.com");
  });

  it("mantém endereços legados BR só como constantes de rollback", () => {
    expect(LEGACY_EMAILS.contact).toBe("contato@recrutaindustria.com");
    expect(PROPOSED_RECRUITIND_EMAILS.contact).toBe("contact@recruitind.com");
    expect(PROPOSED_RECRUITIND_EMAILS.privacy).toBe("privacy@recruitind.com");
  });

  it("aceita overrides por ambiente (incl. legado BR)", () => {
    process.env.EMAIL_SUPPORT = "suporte@recrutaindustria.com";
    process.env.EMAIL_CONTACT = "contato@recrutaindustria.com";
    const emails = siteEmails();
    expect(emails.support).toBe("suporte@recrutaindustria.com");
    expect(emails.contact).toBe("contato@recrutaindustria.com");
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
