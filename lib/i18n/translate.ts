import { getBoundLocale } from "@/lib/i18n/active-locale";
import { lookupForeignMessage } from "@/lib/i18n/foreign-catalog-registry";
import { brazilOnlyDocumentMessages } from "@/lib/i18n/messages/brazil-only-document";
import { messagesPtBR, type MessageKey } from "@/lib/i18n/messages/pt-BR";
import { DEFAULT_LOCALE, resolveLocale } from "@/lib/i18n/locales";

/**
 * Tradução da interface.
 *
 * No servidor: catálogos via `foreign-catalogs.server` (registry).
 * No cliente: o layout passa um único catálogo a `Providers` → `hydrateForeignCatalog`.
 * Os 11 JSON não entram no JS inicial.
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
