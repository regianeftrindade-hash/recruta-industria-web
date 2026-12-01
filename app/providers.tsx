"use client";

import { createContext, useContext, useRef, type ReactNode } from "react";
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

/**
 * Shell leve na home — SessionProvider fica nos layouts autenticados.
 *
 * O catálogo estrangeiro vem do servidor (um idioma). Instalamos no store
 * externo *antes* dos filhos renderizarem para `t()` ser síncrono e igual ao SSR —
 * sem `use()`/Suspense (que apagava o shell com fallback null).
 */
export default function Providers({
  locale,
  foreignCatalog = null,
  children,
}: {
  locale: SupportedLocale;
  foreignCatalog?: ForeignCatalog | null;
  children: ReactNode;
}) {
  const installed = useRef<{ locale: SupportedLocale; catalog: ForeignCatalog | null } | null>(
    null,
  );
  const nextCatalog = foreignCatalog ?? null;
  if (
    !installed.current
    || installed.current.locale !== locale
    || installed.current.catalog !== nextCatalog
  ) {
    bindLocale(locale);
    hydrateForeignCatalog(locale, nextCatalog);
    installed.current = { locale, catalog: nextCatalog };
  }

  return (
    <InterfaceLocaleContext.Provider value={locale}>
      {children}
    </InterfaceLocaleContext.Provider>
  );
}
