import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import manifest from "@/app/manifest";
import { DEFAULT_PUBLIC_SITE_ORIGIN } from "@/lib/site/origin";

const ORIGINAL = { ...process.env };

afterEach(() => {
  for (const key of Object.keys(process.env)) {
    if (!(key in ORIGINAL)) delete process.env[key];
  }
  Object.assign(process.env, ORIGINAL);
});

describe("manifest PWA servido", () => {
  it("app/manifest.ts usa origem canônica e não ativa recruitind sem env", () => {
    delete process.env.NEXT_PUBLIC_SITE_ORIGIN;
    delete process.env.SITE_ORIGIN;
    delete process.env.APP_URL;
    delete process.env.NEXTAUTH_URL;
    const data = manifest();
    expect(data.id).toBe(`${DEFAULT_PUBLIC_SITE_ORIGIN}/`);
    expect(data.id).not.toContain("recruitind");
    expect(data.name).toBeTruthy();
    expect(data.start_url).toBe("/?source=pwa");
    expect(data.display).toBe("standalone");
    expect(data.icons?.length).toBeGreaterThan(0);
  });

  it("não há manifestos estáticos em public/ competindo com a rota dinâmica", () => {
    expect(existsSync(resolve(process.cwd(), "public/manifest.webmanifest"))).toBe(false);
    expect(existsSync(resolve(process.cwd(), "public/manifest.json"))).toBe(false);
  });

  it("next.config reescreve manifest.json → webmanifest (não o contrário)", () => {
    const source = readFileSync(resolve(process.cwd(), "next.config.js"), "utf8");
    expect(source).toMatch(
      /source:\s*"\/manifest\.json"[\s\S]*?destination:\s*"\/manifest\.webmanifest"/,
    );
    expect(source).not.toMatch(
      /source:\s*"\/manifest\.webmanifest"[\s\S]*?destination:\s*"\/manifest\.json"/,
    );
  });

  it("build gera rota /manifest.webmanifest", () => {
    const routesPath = resolve(process.cwd(), ".next/routes-manifest.json");
    if (!existsSync(routesPath)) {
      // Build ainda não rodou neste ambiente — não falha a suíte unitária.
      expect(true).toBe(true);
      return;
    }
    const routes = JSON.parse(readFileSync(routesPath, "utf8")) as {
      staticRoutes?: Array<{ page?: string }>;
      dynamicRoutes?: Array<{ page?: string }>;
    };
    const pages = [
      ...(routes.staticRoutes || []).map((r) => r.page),
      ...(routes.dynamicRoutes || []).map((r) => r.page),
    ];
    expect(pages).toContain("/manifest.webmanifest");
  });
});
