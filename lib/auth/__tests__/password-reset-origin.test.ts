import { afterEach, describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { appBaseUrl } from "@/app/api/auth/password-reset/route";
import {
  DEFAULT_PUBLIC_SITE_ORIGIN,
  LEGACY_PUBLIC_SITE_ORIGIN,
} from "@/lib/site/origin";

const ORIGINAL = { ...process.env };

afterEach(() => {
  for (const key of Object.keys(process.env)) {
    if (!(key in ORIGINAL)) delete process.env[key];
  }
  Object.assign(process.env, ORIGINAL);
});

function requestWithHost(host: string, proto = "https"): NextRequest {
  return new NextRequest("https://example.invalid/api/auth/password-reset", {
    method: "POST",
    headers: {
      host,
      "x-forwarded-host": host,
      "x-forwarded-proto": proto,
    },
  });
}

describe("password-reset appBaseUrl", () => {
  it("em Production usa origem canônica central", () => {
    delete process.env.NEXT_PUBLIC_SITE_ORIGIN;
    delete process.env.SITE_ORIGIN;
    delete process.env.APP_URL;
    process.env.VERCEL_ENV = "production";
    process.env.NEXTAUTH_URL = "https://something-else.vercel.app";
    expect(appBaseUrl(requestWithHost("evil.example"))).toBe(DEFAULT_PUBLIC_SITE_ORIGIN);
    expect(DEFAULT_PUBLIC_SITE_ORIGIN).toContain("recruitind.com");
  });

  it("em Preview preserva alias NEXTAUTH estável", () => {
    delete process.env.NEXT_PUBLIC_SITE_ORIGIN;
    delete process.env.SITE_ORIGIN;
    delete process.env.APP_URL;
    process.env.VERCEL_ENV = "preview";
    process.env.NEXTAUTH_URL = "https://recruta-industria-preview-stripe.vercel.app";
    expect(appBaseUrl(requestWithHost("ephemeral-xyz.vercel.app"))).toBe(
      "https://recruta-industria-preview-stripe.vercel.app",
    );
  });

  it("respeita pin do domínio legado via SITE_ORIGIN", () => {
    process.env.SITE_ORIGIN = LEGACY_PUBLIC_SITE_ORIGIN;
    process.env.VERCEL_ENV = "production";
    expect(appBaseUrl(requestWithHost("www.recruitind.com"))).toBe(
      LEGACY_PUBLIC_SITE_ORIGIN,
    );
  });
});
