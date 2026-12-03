import { describe, expect, it } from "vitest";
import { bindLocale } from "@/lib/i18n/active-locale";
import { t } from "@/lib/i18n/translate";
import { SUPPORTED_LOCALES } from "@/lib/i18n/locales";

describe("meta description SEO length", () => {
  it("pt-BR fica abaixo do alerta de 146 caracteres", () => {
    bindLocale("pt-BR");
    const description = t("seo.site.description", "pt-BR");
    expect(description.length).toBeLessThan(146);
    expect(description.length).toBeGreaterThan(80);
  });

  it("descrições dos 12 idiomas permanecem úteis e sob controle", () => {
    for (const locale of SUPPORTED_LOCALES) {
      const description = t("seo.site.description", locale);
      expect(description.trim().length, locale).toBeGreaterThan(20);
      // Soft cap para snippets; não inventar truncamento por idioma.
      expect(description.length, locale).toBeLessThanOrEqual(160);
    }
  });
});
