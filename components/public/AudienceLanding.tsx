import { t } from "@/lib/i18n/translate";
import PublicPageShell from "./PublicPageShell";
import {
  Actions,
  Badge,
  Cards,
  Chips,
  Note,
  PageIntro,
  PrimaryButton,
  Section,
  TextLink,
} from "./PublicBlocks";

type Key = Parameters<typeof t>[0];

type Props = {
  locale: string;
  audience: "pro" | "company";
  ctaHref: string;
  howAnchor: "#profissionais" | "#empresas";
};

const ROLE_KEYS: Key[] = [
  "public.audience.role.welder",
  "public.audience.role.cnc",
  "public.audience.role.mechanic",
  "public.audience.role.electrician",
  "public.audience.role.quality",
  "public.audience.role.logistics",
  "public.audience.role.maintenance",
];

/** Landing intermediária: benefícios, exemplos de funções e um único botão principal. */
export default function AudienceLanding({ locale, audience, ctaHref, howAnchor }: Props) {
  const text = (key: Key) => t(key, locale);
  const p = audience === "pro" ? "public.pro" : "public.company";

  return (
    <PublicPageShell locale={locale}>
      <PageIntro
        eyebrow={text(`${p}.eyebrow` as Key)}
        title={text(`${p}.title` as Key)}
        lead={text(`${p}.lead` as Key)}
      >
        {audience === "pro" ? (
          // Fonte: Termos de Uso ("Não há cobrança para profissionais") e plano gratuito do profissional.
          <Badge>{text("public.pro.free")}</Badge>
        ) : (
          <Note>{text("public.company.planNote")}</Note>
        )}
        <Actions>
          <PrimaryButton href={ctaHref}>{text(`${p}.cta` as Key)}</PrimaryButton>
          <TextLink href={`/como-funciona${howAnchor}`}>{text("public.seeHow")}</TextLink>
        </Actions>
      </PageIntro>

      <Section id="vantagens" title={text("public.audience.benefits")}>
        <Cards
          items={[1, 2, 3, 4, 5, 6].map((n) => ({
            title: text(`${p}.b${n}.title` as Key),
            body: text(`${p}.b${n}.body` as Key),
          }))}
        />
      </Section>

      <Section id="exemplos" title={text("public.audience.exampleRoles")}>
        <Chips items={ROLE_KEYS.map((key) => text(key))} />
        <Note>{text("public.audience.examplesNote")}</Note>
      </Section>
    </PublicPageShell>
  );
}
