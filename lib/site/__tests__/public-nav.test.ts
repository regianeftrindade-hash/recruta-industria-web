import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { messagesPtBR } from "@/lib/i18n/messages/pt-BR";
import { publicPagesMessagesEn } from "@/lib/i18n/messages/public-pages.en";
import { publicPagesMessagesPt } from "@/lib/i18n/messages/public-pages.pt";
import { PUBLIC_INFO_PATHS, PUBLIC_NAV_ITEMS } from "@/lib/site/public-nav";

const root = resolve(__dirname, "../../..");

function routeExists(href: string): boolean {
  const path = href.split("?")[0].split("#")[0];
  return existsSync(resolve(root, "app", path.replace(/^\//, ""), "page.tsx"));
}

describe("menu público", () => {
  it("todo item aponta para uma rota existente e tem texto em pt-BR", () => {
    for (const item of PUBLIC_NAV_ITEMS) {
      expect(routeExists(item.href), item.href).toBe(true);
      expect(messagesPtBR[item.labelKey], item.labelKey).toBeTruthy();
    }
  });

  it("inclui Como funciona, Sobre, FAQ, Contato e as duas landings", () => {
    const hrefs = PUBLIC_NAV_ITEMS.map((item) => item.href);
    for (const path of PUBLIC_INFO_PATHS) {
      expect(hrefs).toContain(path);
    }
  });

  it("cada página pública existe", () => {
    for (const path of PUBLIC_INFO_PATHS) {
      expect(routeExists(path), path).toBe(true);
    }
  });
});

describe("textos das páginas públicas", () => {
  it("pt-BR e en têm as mesmas chaves, sem texto vazio", () => {
    expect(Object.keys(publicPagesMessagesEn).sort()).toEqual(
      Object.keys(publicPagesMessagesPt).sort(),
    );
    for (const [key, value] of Object.entries(publicPagesMessagesPt)) {
      expect(value.trim(), key).not.toBe("");
      expect(publicPagesMessagesEn[key as keyof typeof publicPagesMessagesEn].trim(), key).not.toBe("");
    }
  });

  it("não cita preço em reais nem a marca antiga", () => {
    for (const [key, value] of Object.entries(publicPagesMessagesPt)) {
      expect(value, key).not.toMatch(/R\$\s*\d/);
      expect(value, key).not.toMatch(/Recruta Ind[uú]stria|Imperium/i);
    }
  });
});
