import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { messagesPtBR, type MessageKey } from "@/lib/i18n/messages/pt-BR";
import { messagesEn as enCore } from "@/lib/i18n/messages/en";
import { surfacesEn } from "@/lib/i18n/messages/surfaces.en";
import { internalEn } from "@/lib/i18n/messages/internal.en";
import { restEn } from "@/lib/i18n/messages/rest.en";
import { fixEn } from "@/lib/i18n/messages/fix.en";
import { SUPPORTED_LOCALES } from "@/lib/i18n/locales";
import { t } from "@/lib/i18n/translate";

const messagesEn = { ...enCore, ...surfacesEn, ...internalEn, ...restEn, ...fixEn };

const JOBS_FILTER_KEYS = [
  "surface.jobs.keyword",
  "surface.jobs.role",
  "surface.jobs.rolePlaceholder",
  "surface.jobs.segment",
  "surface.jobs.allSegments",
  "surface.jobs.country",
  "surface.jobs.state",
  "surface.jobs.city",
  "surface.jobs.search",
  "surface.jobs.clear",
] as const satisfies readonly MessageKey[];

function loadCatalog(locale: string): Partial<Record<MessageKey, string>> {
  if (locale === "pt-BR") return messagesPtBR;
  if (locale === "en") return messagesEn;
  return JSON.parse(
    readFileSync(resolve(__dirname, `../messages/catalogs/${locale}.json`), "utf8"),
  ) as Partial<Record<MessageKey, string>>;
}

describe("filtros de vagas — i18n nos 12 idiomas", () => {
  it("mantém rótulos de cargo/segmento/localização traduzidos e não vazios", () => {
    const missing: string[] = [];
    for (const locale of SUPPORTED_LOCALES) {
      const catalog = loadCatalog(locale);
      for (const key of JOBS_FILTER_KEYS) {
        const value = (catalog[key] || "").trim();
        if (!value) missing.push(`${locale}:${key}`);
      }
    }
    expect(missing).toEqual([]);
  });

  it("não deixa cargo/segmento iguais ao pt-BR em en e ar", () => {
    expect(t("surface.jobs.role", "en")).not.toBe(t("surface.jobs.role", "pt-BR"));
    expect(t("surface.jobs.segment", "en")).not.toBe(t("surface.jobs.segment", "pt-BR"));
    expect(t("surface.jobs.role", "ar")).not.toBe(t("surface.jobs.role", "pt-BR"));
    expect(t("surface.jobs.allSegments", "ar")).not.toBe(t("surface.jobs.allSegments", "pt-BR"));
  });
});
