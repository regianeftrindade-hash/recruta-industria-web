"use client";

import { createContext, use, useContext, type ReactNode } from "react";
import { bindLocale } from "@/lib/i18n/active-locale";
import {
  hydrateForeignCatalog,
  type ForeignCatalog,
} from "@/lib/i18n/foreign-catalog-registry";
import { loadForeignCatalog } from "@/lib/i18n/load-foreign-catalog";
import { DEFAULT_LOCALE, type SupportedLocale } from "@/lib/i18n/locales";

const InterfaceLocaleContext = createContext<SupportedLocale>("pt-BR");

/** Locale ativo da interface — componentes cliente podem reagir à troca sem logout. */
export function useInterfaceLocale(): SupportedLocale {
  return useContext(InterfaceLocaleContext);
}

const catalogPromises = new Map<SupportedLocale, Promise<ForeignCatalog | null>>();

function foreignCatalogPromise(locale: SupportedLocale): Promise<ForeignCatalog | null> {
  let pending = catalogPromises.get(locale);
  if (!pending) {
    pending = loadForeignCatalog(locale);
    catalogPromises.set(locale, pending);
  }
  return pending;
}

/** Shell leve na home — SessionProvider fica nos layouts autenticados. */
export default function Providers({
  locale,
  children,
}: {
  locale: SupportedLocale;
  children: ReactNode;
}) {
  bindLocale(locale);
  if (locale !== DEFAULT_LOCALE) {
    // Code-split: um idioma por chunk. `use()` resolve no SSR e na hidratação.
    const catalog = use(foreignCatalogPromise(locale));
    hydrateForeignCatalog(locale, catalog);
  } else {
    hydrateForeignCatalog(locale, null);
  }
  return (
    <InterfaceLocaleContext.Provider value={locale}>
      {children}
    </InterfaceLocaleContext.Provider>
  );
}
