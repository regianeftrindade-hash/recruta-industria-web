import type { Metadata } from "next";
import AudienceLanding from "@/components/public/AudienceLanding";
import { resolveInterfaceLocale } from "@/lib/i18n/resolve-interface-locale";
import { publicPageMetadata } from "@/lib/site/public-metadata";

export function generateMetadata(): Promise<Metadata> {
  return publicPageMetadata("/para-profissionais", "public.pro.metaTitle", "public.pro.metaDescription");
}

export default async function ParaProfissionaisPage() {
  const locale = await resolveInterfaceLocale();
  return (
    <AudienceLanding
      locale={locale}
      audience="pro"
      ctaHref="/login?tipo=profissional"
      howAnchor="#profissionais"
    />
  );
}
