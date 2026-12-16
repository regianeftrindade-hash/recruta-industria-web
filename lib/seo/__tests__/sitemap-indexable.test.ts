import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { PUBLIC_SITEMAP_PAGES } from "@/app/sitemap";
import robots from "@/app/robots";
import { PUBLIC_INFO_PATHS } from "@/lib/site/public-nav";

const REGISTER_PATHS = [
  "/professional/register",
  "/professional/cadastro",
  "/company/cadastro",
  "/company/register",
];

describe("sitemap público", () => {
  it("não lista cadastro e mantém home, vagas, app e termos", () => {
    const paths = PUBLIC_SITEMAP_PAGES.map((page) => page.path);
    for (const path of REGISTER_PATHS) {
      expect(paths).not.toContain(path);
    }
    expect(paths).toContain("/");
    expect(paths).toContain("/vagas");
    expect(paths).toContain("/baixar-app");
    for (const path of PUBLIC_INFO_PATHS) {
      expect(paths).toContain(path);
    }
    expect(paths).toContain("/termos/uso");
    expect(paths).toContain("/termos/privacidade");
    expect(paths.some((path) => path.startsWith("/login"))).toBe(false);
    expect(paths.some((path) => path.includes("dashboard"))).toBe(false);
    expect(paths.some((path) => path.includes("pagamento"))).toBe(false);
  });

  it("não bloqueia o cadastro no robots.txt", () => {
    const conf = robots();
    const rule = Array.isArray(conf.rules) ? conf.rules[0] : conf.rules;
    const disallow = (rule?.disallow || []) as string[];
    for (const path of REGISTER_PATHS) {
      expect(disallow).not.toContain(path);
      expect(disallow).not.toContain(`${path}/`);
    }
  });

  it("os layouts de cadastro pedem noindex, follow", () => {
    for (const file of [
      "app/professional/register/layout.tsx",
      "app/professional/cadastro/layout.tsx",
      "app/company/register/layout.tsx",
      "app/company/cadastro/layout.tsx",
    ]) {
      const source = readFileSync(resolve(process.cwd(), file), "utf8");
      expect(source).toContain("noindexFollow");
    }
    const directive = readFileSync(resolve(process.cwd(), "lib/seo/noindex.ts"), "utf8");
    expect(directive).toContain("index: false");
    expect(directive).toContain("follow: true");
    expect(directive).toContain("googleBot");
  });
});
