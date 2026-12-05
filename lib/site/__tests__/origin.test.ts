import { afterEach, describe, expect, it } from "vitest";
import {
  DEFAULT_PUBLIC_SITE_ORIGIN,
  LEGACY_PUBLIC_SITE_ORIGIN,
  PREPARED_INTERNATIONAL_SITE_ORIGIN,
  getSeoSiteOrigin,
  indexableSiteOrigin,
  isLegacyPublicOriginActive,
  isPreparedInternationalOriginActive,
  resolveConfiguredSiteOrigin,
  resolveOperationalSiteOrigin,
  resolvePublicSiteOrigin,
  siteApexHostname,
} from "@/lib/site/origin";

const ORIGINAL = { ...process.env };

afterEach(() => {
  for (const key of Object.keys(process.env)) {
    if (!(key in ORIGINAL)) delete process.env[key];
  }
  Object.assign(process.env, ORIGINAL);
});

describe("origem canônica / SEO", () => {
  it("usa www.recruitind.com como fallback canônico", () => {
    delete process.env.NEXT_PUBLIC_SITE_ORIGIN;
    delete process.env.SITE_ORIGIN;
    delete process.env.APP_URL;
    delete process.env.NEXTAUTH_URL;
    expect(resolvePublicSiteOrigin()).toBe(DEFAULT_PUBLIC_SITE_ORIGIN);
    expect(getSeoSiteOrigin()).toBe(DEFAULT_PUBLIC_SITE_ORIGIN);
    expect(resolveConfiguredSiteOrigin()).toBe(DEFAULT_PUBLIC_SITE_ORIGIN);
    expect(DEFAULT_PUBLIC_SITE_ORIGIN).toBe("https://www.recruitind.com");
    expect(isLegacyPublicOriginActive()).toBe(false);
    expect(isPreparedInternationalOriginActive()).toBe(true);
  });

  it("permite pin do domínio legado via env (transição/rollback)", () => {
    process.env.NEXT_PUBLIC_SITE_ORIGIN = LEGACY_PUBLIC_SITE_ORIGIN;
    expect(resolvePublicSiteOrigin()).toBe(LEGACY_PUBLIC_SITE_ORIGIN);
    expect(getSeoSiteOrigin()).toBe(LEGACY_PUBLIC_SITE_ORIGIN);
    expect(isLegacyPublicOriginActive()).toBe(true);
    expect(isPreparedInternationalOriginActive()).toBe(false);
    expect(PREPARED_INTERNATIONAL_SITE_ORIGIN).toContain("recruitind.com");
    expect(indexableSiteOrigin()).toBe(DEFAULT_PUBLIC_SITE_ORIGIN);
  });

  it("respeita NEXT_PUBLIC_SITE_ORIGIN quando configurada", () => {
    process.env.NEXT_PUBLIC_SITE_ORIGIN = "https://www.recruitind.com";
    expect(resolvePublicSiteOrigin()).toBe("https://www.recruitind.com");
    expect(getSeoSiteOrigin()).toBe("https://www.recruitind.com");
    expect(isPreparedInternationalOriginActive()).toBe(true);
    expect(siteApexHostname()).toBe("recruitind.com");
  });

  it("SEO não aponta para preview via NEXTAUTH_URL", () => {
    delete process.env.NEXT_PUBLIC_SITE_ORIGIN;
    delete process.env.SITE_ORIGIN;
    delete process.env.APP_URL;
    process.env.NEXTAUTH_URL = "https://recruta-industria-preview-stripe.vercel.app";
    process.env.VERCEL_ENV = "preview";
    expect(getSeoSiteOrigin()).toBe(DEFAULT_PUBLIC_SITE_ORIGIN);
    expect(resolveConfiguredSiteOrigin()).toBe(DEFAULT_PUBLIC_SITE_ORIGIN);
    expect(resolvePublicSiteOrigin()).toBe(DEFAULT_PUBLIC_SITE_ORIGIN);
    expect(getSeoSiteOrigin()).toBe(resolveConfiguredSiteOrigin());
  });
});

describe("origem operacional (e-mail / reset / checkout)", () => {
  it("em Preview usa NEXTAUTH_URL estável", () => {
    delete process.env.NEXT_PUBLIC_SITE_ORIGIN;
    delete process.env.SITE_ORIGIN;
    delete process.env.APP_URL;
    process.env.VERCEL_ENV = "preview";
    process.env.NEXTAUTH_URL = "https://recruta-industria-preview-stripe.vercel.app";
    expect(resolveOperationalSiteOrigin()).toBe(
      "https://recruta-industria-preview-stripe.vercel.app",
    );
  });

  it("em Production ignora NEXTAUTH_URL errado e usa canônico", () => {
    delete process.env.NEXT_PUBLIC_SITE_ORIGIN;
    delete process.env.SITE_ORIGIN;
    delete process.env.APP_URL;
    process.env.VERCEL_ENV = "production";
    process.env.NEXTAUTH_URL = "https://something-else.vercel.app";
    expect(resolveOperationalSiteOrigin()).toBe(DEFAULT_PUBLIC_SITE_ORIGIN);
  });

  it("em local sem NEXTAUTH usa localhost", () => {
    delete process.env.NEXT_PUBLIC_SITE_ORIGIN;
    delete process.env.SITE_ORIGIN;
    delete process.env.APP_URL;
    delete process.env.NEXTAUTH_URL;
    delete process.env.VERCEL_ENV;
    delete process.env.VERCEL;
    process.env.NODE_ENV = "test";
    expect(resolveOperationalSiteOrigin()).toBe("http://localhost:3000");
  });
});
