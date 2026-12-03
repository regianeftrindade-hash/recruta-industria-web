import { afterEach, describe, expect, it } from "vitest";
import {
  DEFAULT_PUBLIC_SITE_ORIGIN,
  PREPARED_INTERNATIONAL_SITE_ORIGIN,
  isLegacyPublicOriginActive,
  isPreparedInternationalOriginActive,
  resolveConfiguredSiteOrigin,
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

describe("resolvePublicSiteOrigin", () => {
  it("usa o domínio atual como fallback seguro", () => {
    delete process.env.NEXT_PUBLIC_SITE_ORIGIN;
    delete process.env.SITE_ORIGIN;
    delete process.env.APP_URL;
    delete process.env.NEXTAUTH_URL;
    expect(resolvePublicSiteOrigin()).toBe(DEFAULT_PUBLIC_SITE_ORIGIN);
    expect(isLegacyPublicOriginActive()).toBe(true);
    expect(isPreparedInternationalOriginActive()).toBe(false);
  });

  it("não ativa recruitind.com sem env explícita", () => {
    delete process.env.NEXT_PUBLIC_SITE_ORIGIN;
    delete process.env.SITE_ORIGIN;
    expect(resolvePublicSiteOrigin()).not.toContain("recruitind");
    expect(PREPARED_INTERNATIONAL_SITE_ORIGIN).toContain("recruitind.com");
  });

  it("respeita NEXT_PUBLIC_SITE_ORIGIN quando configurada", () => {
    process.env.NEXT_PUBLIC_SITE_ORIGIN = "https://www.recruitind.com";
    expect(resolvePublicSiteOrigin()).toBe("https://www.recruitind.com");
    expect(isPreparedInternationalOriginActive()).toBe(true);
    expect(siteApexHostname()).toBe("recruitind.com");
  });

  it("ignora NEXTAUTH_URL em localhost e cai no default", () => {
    delete process.env.NEXT_PUBLIC_SITE_ORIGIN;
    delete process.env.SITE_ORIGIN;
    delete process.env.APP_URL;
    process.env.NEXTAUTH_URL = "http://localhost:3000";
    expect(resolvePublicSiteOrigin()).toBe(DEFAULT_PUBLIC_SITE_ORIGIN);
  });

  it("origem canônica de Production não ecoa NEXTAUTH_URL errado", () => {
    delete process.env.NEXT_PUBLIC_SITE_ORIGIN;
    delete process.env.SITE_ORIGIN;
    delete process.env.APP_URL;
    process.env.NEXTAUTH_URL = "https://something-else.vercel.app";
    expect(resolveConfiguredSiteOrigin()).toBe(DEFAULT_PUBLIC_SITE_ORIGIN);
  });
});
