import { getBoundLocale } from "@/lib/i18n/active-locale";
import { lookupForeignMessage } from "@/lib/i18n/foreign-catalog-registry";
import { brazilOnlyDocumentMessages } from "@/lib/i18n/messages/brazil-only-document";
import { messagesPtBR, type MessageKey } from "@/lib/i18n/messages/pt-BR";
import { DEFAULT_LOCALE, resolveLocale } from "@/lib/i18n/locales";

/**
 * Tradução da interface.
 *
 * Catálogos estrangeiros (en + 10 JSON) vivem só no servidor
 * (`foreign-catalogs.server.ts`). No cliente, o layout hidrata o idioma ativo
 * via `hydrateForeignCatalog` — assim a home não baixa ~2 MB de i18n.
 */
export function translate(key: MessageKey, locale?: string | null): string {
  const requested =
    locale == null || locale === "" ? getBoundLocale() : resolveLocale(locale);
  if (requested !== DEFAULT_LOCALE) {
    const foreign =
      lookupForeignMessage(requested, key)
      ?? brazilOnlyDocumentMessages[requested]?.[key];
    if (foreign) return foreign;
  }
  return messagesPtBR[key];
}

export const t = translate;
