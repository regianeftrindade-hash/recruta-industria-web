import { spawn, type ChildProcessWithoutNullStreams } from "node:child_process";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { DEFAULT_PUBLIC_SITE_ORIGIN } from "@/lib/site/origin";

const ROOT = process.cwd();
const HAS_BUILD = existsSync(resolve(ROOT, ".next/BUILD_ID"));
const PORT = 3457;

async function waitForServer(url: string, timeoutMs = 45000): Promise<void> {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url, { redirect: "manual" });
      if (res.status > 0) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`Servidor não subiu a tempo: ${url}`);
}

describe.runIf(HAS_BUILD)("manifest HTTP integration", () => {
  let child: ChildProcessWithoutNullStreams | null = null;

  beforeAll(async () => {
    const env = { ...process.env, PORT: String(PORT), NODE_ENV: "production" };
    // Força o default do código (ignora pin legado do ambiente da VM).
    delete env.NEXT_PUBLIC_SITE_ORIGIN;
    delete env.SITE_ORIGIN;
    delete env.APP_URL;
    child = spawn(
      process.execPath,
      [resolve(ROOT, "node_modules/next/dist/bin/next"), "start", "-p", String(PORT)],
      {
        cwd: ROOT,
        env,
        stdio: ["ignore", "pipe", "pipe"],
      },
    );
    await waitForServer(`http://127.0.0.1:${PORT}/robots.txt`);
  }, 60000);

  afterAll(async () => {
    if (!child) return;
    child.kill("SIGTERM");
    await new Promise((r) => setTimeout(r, 500));
    if (!child.killed) child.kill("SIGKILL");
  });

  it("GET /manifest.webmanifest devolve JSON PWA com origem canônica", async () => {
    const res = await fetch(`http://127.0.0.1:${PORT}/manifest.webmanifest`);
    expect(res.status).toBe(200);
    const contentType = res.headers.get("content-type") || "";
    expect(contentType).toMatch(/application\/(manifest\+json|json)/i);
    const body = (await res.json()) as { id?: string; name?: string; start_url?: string };
    expect(body.id).toBe(`${DEFAULT_PUBLIC_SITE_ORIGIN}/`);
    expect(body.id).toContain("recruitind.com");
    expect(body.start_url).toBe("/?source=pwa");
    expect(body.name).toBeTruthy();
  });

  it("GET /manifest.json alias aponta para o mesmo manifesto dinâmico", async () => {
    const res = await fetch(`http://127.0.0.1:${PORT}/manifest.json`);
    expect(res.status).toBe(200);
    const contentType = res.headers.get("content-type") || "";
    expect(contentType).toMatch(/application\/(manifest\+json|json)/i);
    const body = (await res.json()) as { id?: string; start_url?: string; display?: string };
    expect(body.id).toBe(`${DEFAULT_PUBLIC_SITE_ORIGIN}/`);
    expect(body.id).toContain("recruitind.com");
    expect(body.start_url).toBe("/?source=pwa");
    expect(body.display).toBe("standalone");
  });
});
