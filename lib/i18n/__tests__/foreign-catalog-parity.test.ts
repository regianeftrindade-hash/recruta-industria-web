import { describe, expect, it } from "vitest";
import "@/lib/i18n/active-locale.server";
import { getForeignCatalog } from "@/lib/i18n/foreign-catalogs.server";
import { loadForeignCatalog } from "@/lib/i18n/load-foreign-catalog";
import { SUPPORTED_LOCALES } from "@/lib/i18n/locales";
import { t } from "@/lib/i18n/translate";
import {
  hydrateForeignCatalog,
  getHydratedForeignCatalog,
} from "@/lib/i18n/foreign-catalog-registry";

const FOREIGN = SUPPORTED_LOCALES.filter((locale) => locale !== "pt-BR");

describe("paridade server × loadForeignCatalog", () => {
  it("monta o mesmo conteúdo para os 11 idiomas estrangeiros", async () => {
    for (const locale of FOREIGN) {
      const fromServer = getForeignCatalog(locale);
      const fromLoader = await loadForeignCatalog(locale);
      expect(fromServer, locale).toBeTruthy();
      expect(fromLoader, locale).toBeTruthy();
      expect(Object.keys(fromLoader!).sort()).toEqual(Object.keys(fromServer!).sort());
      // Amostra de chaves críticas (não comparar 2k+ strings inteiras a cada run)
      for (const key of [
        "registration.country.label",
        "surface.jobs.title",
        "locale.switchLabel",
      ] as const) {
        expect(fromLoader![key], `${locale}:${key}`).toBe(fromServer![key]);
      }
    }
  });

  it("hidrata t() no cliente sem depender de Suspense", async () => {
    const catalog = await loadForeignCatalog("en");
    hydrateForeignCatalog("en", catalog);
    expect(getHydratedForeignCatalog()).toMatchObject({ locale: "en" });
    // Simula lookup client-side: força window
    const originalWindow = globalThis.window;
    // @ts-expect-error ambiente Node do vitest
    globalThis.window = globalThis;
    try {
      expect(t("registration.country.label", "en")).toBe("Country");
      expect(t("locale.switchLabel", "en")).toBeTruthy();
    } finally {
      if (originalWindow === undefined) {
        // @ts-expect-error cleanup
        delete globalThis.window;
      } else {
        globalThis.window = originalWindow;
      }
      hydrateForeignCatalog("pt-BR", null);
    }
  });
});
