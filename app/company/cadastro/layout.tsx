import type { Metadata } from "next";
import { resolveInterfaceLocale } from "@/lib/i18n/resolve-interface-locale";
import { t } from "@/lib/i18n/translate";
import { noindexFollow } from "@/lib/seo/noindex";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await resolveInterfaceLocale();
  return {
    title: t("rest.company.createAccountMeta", locale),
    description: t("rest.company.createAccountDesc", locale),
    robots: noindexFollow,
  };
}

export const dynamic = "force-dynamic";

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
