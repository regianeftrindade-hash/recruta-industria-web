"use client";

import { createContext, useContext, type ReactNode } from "react";
import { bindLocale } from "@/lib/i18n/active-locale";
import type { SupportedLocale } from "@/lib/i18n/locales";

const InterfaceLocaleContext = createContext<SupportedLocale>("pt-BR");

/** Locale ativo da interface — componentes cliente podem reagir à troca sem logout. */
export function useInterfaceLocale(): SupportedLocale {
  return useContext(InterfaceLocaleContext);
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
  return (
    <InterfaceLocaleContext.Provider value={locale}>
      {children}
    </InterfaceLocaleContext.Provider>
  );
}
