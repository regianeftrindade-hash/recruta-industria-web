import {
  assembleEnCatalog,
  withBrazilOnly,
} from "@/lib/i18n/assemble-foreign-catalog";
import type { ForeignCatalog } from "@/lib/i18n/foreign-catalog-registry";
import type { SupportedLocale } from "@/lib/i18n/locales";

/**
 * Carrega um único catálogo estrangeiro (code-split no cliente; await no servidor).
 * Fonte de conteúdo = os mesmos módulos que `foreign-catalogs.server.ts`.
 * Não embute os 11 idiomas no JS inicial.
 */
export async function loadForeignCatalog(
  locale: SupportedLocale,
): Promise<ForeignCatalog | null> {
  if (locale === "pt-BR") return null;

  let base: ForeignCatalog;
  switch (locale) {
    case "en": {
      const [
        { messagesEn },
        { surfacesEn },
        { completionMessagesEn },
        { internalEn },
        { restEn },
        { fixEn },
      ] = await Promise.all([
        import("@/lib/i18n/messages/en"),
        import("@/lib/i18n/messages/surfaces.en"),
        import("@/lib/i18n/messages/completion.en"),
        import("@/lib/i18n/messages/internal.en"),
        import("@/lib/i18n/messages/rest.en"),
        import("@/lib/i18n/messages/fix.en"),
      ]);
      base = assembleEnCatalog({
        messagesEn,
        surfacesEn,
        completionMessagesEn,
        internalEn,
        restEn,
        fixEn,
      });
      break;
    }
    case "es":
      base = (await import("@/lib/i18n/messages/catalogs/es.json")).default as ForeignCatalog;
      break;
    case "fr":
      base = (await import("@/lib/i18n/messages/catalogs/fr.json")).default as ForeignCatalog;
      break;
    case "de":
      base = (await import("@/lib/i18n/messages/catalogs/de.json")).default as ForeignCatalog;
      break;
    case "it":
      base = (await import("@/lib/i18n/messages/catalogs/it.json")).default as ForeignCatalog;
      break;
    case "pt-PT":
      base = (await import("@/lib/i18n/messages/catalogs/pt-PT.json")).default as ForeignCatalog;
      break;
    case "zh-CN":
      base = (await import("@/lib/i18n/messages/catalogs/zh-CN.json")).default as ForeignCatalog;
      break;
    case "ja":
      base = (await import("@/lib/i18n/messages/catalogs/ja.json")).default as ForeignCatalog;
      break;
    case "ko":
      base = (await import("@/lib/i18n/messages/catalogs/ko.json")).default as ForeignCatalog;
      break;
    case "ar":
      base = (await import("@/lib/i18n/messages/catalogs/ar.json")).default as ForeignCatalog;
      break;
    case "hi":
      base = (await import("@/lib/i18n/messages/catalogs/hi.json")).default as ForeignCatalog;
      break;
    default:
      return null;
  }

  return withBrazilOnly(locale, base);
}
