import type { Metadata } from "next";
import { resolveInterfaceLocale } from "@/lib/i18n/resolve-interface-locale";
import { t } from "@/lib/i18n/translate";
import PublicPageShell from "@/components/public/PublicPageShell";
import {
  Actions,
  LinkList,
  PageIntro,
  PrimaryButton,
  Section,
  Steps,
  TextLink,
} from "@/components/public/PublicBlocks";
import { publicPageMetadata } from "@/lib/site/public-metadata";

export function generateMetadata(): Promise<Metadata> {
  return publicPageMetadata("/como-funciona", "public.how.metaTitle", "public.how.metaDescription");
}

export default async function ComoFuncionaPage() {
  const locale = await resolveInterfaceLocale();
  const text = (key: Parameters<typeof t>[0]) => t(key, locale);

  return (
    <PublicPageShell locale={locale}>
      <PageIntro title={text("public.how.title")} lead={text("public.how.lead")}>
        <nav aria-label={text("public.how.jump")}>
          <LinkList>
            <li>
              <TextLink href="#profissionais">{text("public.how.pro.title")}</TextLink>
            </li>
            <li>
              <TextLink href="#empresas">{text("public.how.company.title")}</TextLink>
            </li>
          </LinkList>
        </nav>
      </PageIntro>

      <Section
        id="profissionais"
        title={text("public.how.pro.title")}
        intro={text("public.how.pro.intro")}
      >
        <Steps
          items={[1, 2, 3, 4].map((n) => ({
            title: text(`public.how.pro.step${n}.title` as Parameters<typeof t>[0]),
            body: text(`public.how.pro.step${n}.body` as Parameters<typeof t>[0]),
          }))}
        />
        <Actions>
          <PrimaryButton href="/login?tipo=profissional">{text("public.how.pro.cta")}</PrimaryButton>
          <TextLink href="/para-profissionais">{text("public.nav.professionals")}</TextLink>
        </Actions>
      </Section>

      <Section
        id="empresas"
        title={text("public.how.company.title")}
        intro={text("public.how.company.intro")}
      >
        <Steps
          items={[1, 2, 3, 4].map((n) => ({
            title: text(`public.how.company.step${n}.title` as Parameters<typeof t>[0]),
            body: text(`public.how.company.step${n}.body` as Parameters<typeof t>[0]),
          }))}
        />
        <Actions>
          <PrimaryButton href="/login?tipo=empresa">{text("public.how.company.cta")}</PrimaryButton>
          <TextLink href="/para-empresas">{text("public.nav.companies")}</TextLink>
        </Actions>
      </Section>
    </PublicPageShell>
  );
}
