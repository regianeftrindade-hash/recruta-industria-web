"use client";

import { createContext, useContext, type ReactNode } from "react";
import { bindLocale } from "@/lib/i18n/active-locale";
import {
  hydrateForeignCatalog,
  type ForeignCatalog,
} from "@/lib/i18n/foreign-catalog-registry";
import type { SupportedLocale } from "@/lib/i18n/locales";

const InterfaceLocaleContext = createContext<SupportedLocale>("pt-BR");

/** Locale ativo da interface — componentes cliente podem reagir à troca sem logout. */
export function useInterfaceLocale(): SupportedLocale {
  return useContext(InterfaceLocaleContext);
}

/** Shell leve na home — SessionProvider fica nos layouts autenticados. */
export default function Providers({
  locale,
  foreignCatalog = null,
  children,
}: {
  locale: SupportedLocale;
  /** Catálogo do idioma ativo quando ≠ pt-BR (evita embutir os 11 no JS). */
  foreignCatalog?: ForeignCatalog | null;
  children: ReactNode;
}) {
  bindLocale(locale);
  hydrateForeignCatalog(locale, foreignCatalog);
  return (
    <InterfaceLocaleContext.Provider value={locale}>
      {children}
    </InterfaceLocaleContext.Provider>
  );
}
