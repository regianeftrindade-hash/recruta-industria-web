import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

describe("security headers (next.config.js)", () => {
  const source = readFileSync(resolve(process.cwd(), "next.config.js"), "utf8");

  it("define headers críticos de segurança", () => {
    expect(source).toContain("X-Content-Type-Options");
    expect(source).toContain("nosniff");
    expect(source).toContain("X-Frame-Options");
    expect(source).toContain("DENY");
    expect(source).toContain("Referrer-Policy");
    expect(source).toContain("Strict-Transport-Security");
    expect(source).toContain("Permissions-Policy");
    expect(source).toContain("Cross-Origin-Opener-Policy");
  });

  it("expõe headers PWA e alias legado manifest.json → webmanifest", () => {
    expect(source).toContain("/manifest.webmanifest");
    expect(source).toContain("/manifest.json");
    expect(source).toMatch(
      /source:\s*"\/manifest\.json"[\s\S]*?destination:\s*"\/manifest\.webmanifest"/,
    );
    expect(source).not.toMatch(
      /source:\s*"\/manifest\.webmanifest"[\s\S]*?destination:\s*"\/manifest\.json"/,
    );
  });
});
