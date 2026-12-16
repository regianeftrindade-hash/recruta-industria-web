import type { Metadata } from "next";
import { resolveInterfaceLocale } from "@/lib/i18n/resolve-interface-locale";
import { t } from "@/lib/i18n/translate";
import { siteEmails } from "@/lib/site/emails";
import PublicPageShell from "@/components/public/PublicPageShell";
import { ContactCards, Note, PageIntro, Section, TextLink } from "@/components/public/PublicBlocks";
import { publicPageMetadata } from "@/lib/site/public-metadata";

export function generateMetadata(): Promise<Metadata> {
  return publicPageMetadata("/contato", "public.contact.metaTitle", "public.contact.metaDescription");
}

export default async function ContatoPage() {
  const locale = await resolveInterfaceLocale();
  const text = (key: Parameters<typeof t>[0]) => t(key, locale);
  const emails = siteEmails();

  return (
    <PublicPageShell locale={locale}>
      <PageIntro title={text("public.contact.title")} lead={text("public.contact.lead")} />

      <Section id="canais" title={text("public.contact.title")}>
        <ContactCards
          items={[
            {
              title: text("public.contact.general"),
              body: text("public.contact.generalBody"),
              email: emails.contact,
            },
            {
              title: text("public.contact.support"),
              body: text("public.contact.supportBody"),
              email: emails.support,
            },
            {
              title: text("public.contact.privacy"),
              body: text("public.contact.privacyBody"),
              email: emails.privacy,
            },
          ]}
        />
        <Note>
          {text("public.contact.faqHint")}{" "}
          <TextLink href="/faq">{text("public.contact.faqLink")}</TextLink>.
        </Note>
      </Section>
    </PublicPageShell>
  );
}
