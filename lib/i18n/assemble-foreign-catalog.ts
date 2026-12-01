import { brazilOnlyDocumentMessages } from "@/lib/i18n/messages/brazil-only-document";
import type { ForeignCatalog } from "@/lib/i18n/foreign-catalog-registry";
import type { SupportedLocale } from "@/lib/i18n/locales";

/** Monta o catálogo EN a partir dos módulos-fonte (única regra de merge). */
export function assembleEnCatalog(parts: {
  messagesEn: ForeignCatalog;
  surfacesEn: ForeignCatalog;
  completionMessagesEn: ForeignCatalog;
  internalEn: ForeignCatalog;
  restEn: ForeignCatalog;
  fixEn: ForeignCatalog;
}): ForeignCatalog {
  return {
    ...parts.messagesEn,
    ...parts.surfacesEn,
    ...parts.completionMessagesEn,
    ...parts.internalEn,
    ...parts.restEn,
    ...parts.fixEn,
  };
}

/** Aplica overlays Brazil-only (CPF/CNPJ) sobre o catálogo base. */
export function withBrazilOnly(
  locale: SupportedLocale,
  base: ForeignCatalog,
): ForeignCatalog {
  const extra = brazilOnlyDocumentMessages[locale];
  if (!extra) return base;
  return { ...base, ...extra };
}
