import type { Metadata } from "next";
import { resolveInterfaceLocale } from "@/lib/i18n/resolve-interface-locale";
import { t } from "@/lib/i18n/translate";
import { noindexFollow } from "@/lib/seo/noindex";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await resolveInterfaceLocale();
  return {
    title: t("registration.ui.cadastro-profissional", locale),
    robots: noindexFollow,
  };
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
