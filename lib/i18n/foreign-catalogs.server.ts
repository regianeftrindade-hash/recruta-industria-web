import "server-only";

import { messagesEn } from "@/lib/i18n/messages/en";
import { internalEn } from "@/lib/i18n/messages/internal.en";
import { fixEn } from "@/lib/i18n/messages/fix.en";
import { restEn } from "@/lib/i18n/messages/rest.en";
import { surfacesEn } from "@/lib/i18n/messages/surfaces.en";
import { completionMessagesEn } from "@/lib/i18n/messages/completion.en";
import es from "@/lib/i18n/messages/catalogs/es.json";
import fr from "@/lib/i18n/messages/catalogs/fr.json";
import de from "@/lib/i18n/messages/catalogs/de.json";
import it from "@/lib/i18n/messages/catalogs/it.json";
import ptPT from "@/lib/i18n/messages/catalogs/pt-PT.json";
import zhCN from "@/lib/i18n/messages/catalogs/zh-CN.json";
import ja from "@/lib/i18n/messages/catalogs/ja.json";
import ko from "@/lib/i18n/messages/catalogs/ko.json";
import ar from "@/lib/i18n/messages/catalogs/ar.json";
import hi from "@/lib/i18n/messages/catalogs/hi.json";
import type { MessageKey } from "@/lib/i18n/messages/pt-BR";
import { DEFAULT_LOCALE, type SupportedLocale } from "@/lib/i18n/locales";
import {
  assembleEnCatalog,
  withBrazilOnly,
} from "@/lib/i18n/assemble-foreign-catalog";
import {
  registerForeignCatalogHooks,
  type ForeignCatalog,
} from "@/lib/i18n/foreign-catalog-registry";

/** Catálogo ES integral (fonte 755ea070 + CPF/CNPJ Brazil-only). */
export const esCatalog: ForeignCatalog = es as ForeignCatalog;

const catalogs: Record<Exclude<SupportedLocale, "pt-BR">, ForeignCatalog> = {
  en: assembleEnCatalog({
    messagesEn,
    surfacesEn,
    completionMessagesEn,
    internalEn,
    restEn,
    fixEn,
  }),
  es: esCatalog,
  fr: fr as ForeignCatalog,
  de: de as ForeignCatalog,
  it: it as ForeignCatalog,
  "pt-PT": ptPT as ForeignCatalog,
  "zh-CN": zhCN as ForeignCatalog,
  ja: ja as ForeignCatalog,
  ko: ko as ForeignCatalog,
  ar: ar as ForeignCatalog,
  hi: hi as ForeignCatalog,
};

function getCatalog(locale: SupportedLocale): ForeignCatalog | undefined {
  if (locale === DEFAULT_LOCALE) return undefined;
  const base = catalogs[locale as Exclude<SupportedLocale, "pt-BR">];
  if (!base) return undefined;
  return withBrazilOnly(locale, base);
}

registerForeignCatalogHooks({ getCatalog });

/** Lookup pontual (testes / server). */
export function getForeignMessage(
  locale: SupportedLocale,
  key: MessageKey,
): string | undefined {
  return getCatalog(locale)?.[key];
}

/** Snapshot do catálogo montado no servidor (paridade com loadForeignCatalog). */
export function getForeignCatalog(
  locale: SupportedLocale,
): ForeignCatalog | undefined {
  return getCatalog(locale);
}
