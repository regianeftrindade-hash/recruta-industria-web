import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("writeSessionLocale", () => {
  it("reescreve tokens fatiados em vez de ignorar .0", () => {
    const source = readFileSync("lib/i18n/session-locale.ts", "utf8");
    expect(source).toContain("clearSessionCookies");
    expect(source).toContain("CHUNK_SIZE");
    expect(source).not.toMatch(/if \(request\.cookies\.get\(`\$\{name\}\.0`\)\) return/);
  });

  it("prioridade conta+cookie autenticada continua documentada no seletor", () => {
    const source = readFileSync("lib/i18n/interface-locale.ts", "utf8");
    expect(source).toContain("accountLocale");
    expect(source).toContain("cookieLocale");
  });
});
