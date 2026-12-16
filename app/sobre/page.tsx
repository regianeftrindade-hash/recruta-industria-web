import type { Metadata } from "next";
import { resolveInterfaceLocale } from "@/lib/i18n/resolve-interface-locale";
import { t } from "@/lib/i18n/translate";
import PublicPageShell from "@/components/public/PublicPageShell";
import { Actions, Bullets, PageIntro, Section, TextLink } from "@/components/public/PublicBlocks";
import { publicPageMetadata } from "@/lib/site/public-metadata";

export function generateMetadata(): Promise<Metadata> {
  return publicPageMetadata("/sobre", "public.about.metaTitle", "public.about.metaDescription");
}

export default async function SobrePage() {
  const locale = await resolveInterfaceLocale();
  const text = (key: Parameters<typeof t>[0]) => t(key, locale);

  return (
    <PublicPageShell locale={locale}>
      <PageIntro title={text("public.about.title")} lead={text("public.about.lead")} />

      <Section id="o-que-fazemos" title={text("public.about.what.title")}>
        <p>{text("public.about.what.body")}</p>
      </Section>

      <Section id="como-trabalhamos" title={text("public.about.how.title")}>
        <Bullets
          items={[1, 2, 3, 4, 5].map((n) =>
            text(`public.about.how.item${n}` as Parameters<typeof t>[0]),
          )}
        />
      </Section>

      <Section id="limites" title={text("public.about.limits.title")}>
        <p>{text("public.about.limits.body")}</p>
        <Actions>
          <span>{text("public.about.legal.lead")}</span>
          <TextLink href="/termos/uso">{text("public.about.legal.terms")}</TextLink>
          <TextLink href="/termos/privacidade">{text("public.about.legal.privacy")}</TextLink>
          <TextLink href="/contato">{text("public.about.contactCta")}</TextLink>
        </Actions>
      </Section>
    </PublicPageShell>
  );
}
