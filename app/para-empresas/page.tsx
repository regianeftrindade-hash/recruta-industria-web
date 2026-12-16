import type { Metadata } from "next";
import AudienceLanding from "@/components/public/AudienceLanding";
import { resolveInterfaceLocale } from "@/lib/i18n/resolve-interface-locale";
import { publicPageMetadata } from "@/lib/site/public-metadata";

export function generateMetadata(): Promise<Metadata> {
  return publicPageMetadata("/para-empresas", "public.company.metaTitle", "public.company.metaDescription");
}

export default async function ParaEmpresasPage() {
  const locale = await resolveInterfaceLocale();
  return (
    <AudienceLanding
      locale={locale}
      audience="company"
      ctaHref="/login?tipo=empresa"
      howAnchor="#empresas"
    />
  );
}
