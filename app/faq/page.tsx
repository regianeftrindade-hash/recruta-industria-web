import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { resolveInterfaceLocale } from "@/lib/i18n/resolve-interface-locale";
import { t } from "@/lib/i18n/translate";
import PublicPageShell from "@/components/public/PublicPageShell";
import { FaqItem, FaqList, PageIntro, Section, TextLink } from "@/components/public/PublicBlocks";
import { publicPageMetadata } from "@/lib/site/public-metadata";

export function generateMetadata(): Promise<Metadata> {
  return publicPageMetadata("/faq", "public.faq.metaTitle", "public.faq.metaDescription");
}

type Key = Parameters<typeof t>[0];

export default async function FaqPage() {
  const locale = await resolveInterfaceLocale();
  const text = (key: Key) => t(key, locale);
  const questions = Array.from({ length: 11 }, (_, i) => i + 1);

  const extras: Record<number, ReactNode> = {
    8: (
      <>
        {" "}
        <Link href="/termos/privacidade">{text("public.faq.linkPrivacy")}</Link> ·{" "}
        <Link href="/termos/lgpd">{text("public.faq.linkLgpd")}</Link>
      </>
    ),
    10: (
      <>
        {" "}
        <Link href="/baixar-app">{text("public.faq.linkApp")}</Link>
      </>
    ),
    11: (
      <>
        {" "}
        <Link href="/contato">{text("public.faq.linkContact")}</Link>
      </>
    ),
  };

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: questions.map((n) => ({
      "@type": "Question",
      name: text(`public.faq.q${n}` as Key),
      acceptedAnswer: { "@type": "Answer", text: text(`public.faq.a${n}` as Key) },
    })),
  };

  return (
    <PublicPageShell locale={locale}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <PageIntro title={text("public.faq.title")} lead={text("public.faq.lead")}>
        <TextLink href="/contato">{text("public.faq.linkContact")}</TextLink>
      </PageIntro>

      <Section id="perguntas" title={text("public.faq.title")}>
        <FaqList>
          {questions.map((n) => (
            <FaqItem key={n} question={text(`public.faq.q${n}` as Key)}>
              {text(`public.faq.a${n}` as Key)}
              {extras[n]}
            </FaqItem>
          ))}
        </FaqList>
      </Section>
    </PublicPageShell>
  );
}
