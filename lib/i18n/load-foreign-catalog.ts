import type { ForeignCatalog } from "@/lib/i18n/foreign-catalog-registry";
import type { SupportedLocale } from "@/lib/i18n/locales";
import { brazilOnlyDocumentMessages } from "@/lib/i18n/messages/brazil-only-document";

/**
 * Carrega um único catálogo estrangeiro (code-split).
 * Usado no cliente via `use()` — não embute os 11 idiomas no JS inicial
 * nem serializa o JSON inteiro no payload RSC.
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
      base = {
        ...messagesEn,
        ...surfacesEn,
        ...completionMessagesEn,
        ...internalEn,
        ...restEn,
        ...fixEn,
      };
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

  const extra = brazilOnlyDocumentMessages[locale];
  return extra ? { ...base, ...extra } : base;
}
