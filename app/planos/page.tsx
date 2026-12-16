import type { Metadata } from "next";
import { bindLocale } from "@/lib/i18n/active-locale";
import { exactUi } from "@/lib/i18n/exact-ui";
import { uiIntlLocale } from "@/lib/i18n/format-ui";
import { resolveInterfaceLocale } from "@/lib/i18n/resolve-interface-locale";
import { t } from "@/lib/i18n/translate";
import PublicPageShell from "@/components/public/PublicPageShell";
import PlansPricing, { type PlansPricingLabels } from "@/components/public/PlansPricing";
import { Note, PageIntro, TextLink } from "@/components/public/PublicBlocks";
import {
  annualFreeMonths,
  buildPublicPlans,
  formatBrlWhole,
} from "@/lib/company/public-plans";
import { getAnnualBillableMonths } from "@/lib/payment/billing";
import { publicPageMetadata } from "@/lib/site/public-metadata";

export function generateMetadata(): Promise<Metadata> {
  return publicPageMetadata("/planos", "public.plans.metaTitle", "public.plans.metaDescription");
}

const SIGNUP_HREF = "/login?tipo=empresa";

type Props = {
  searchParams: Promise<{ periodo?: string | string[] }>;
};

function fill(template: string, values: Record<string, string | number>): string {
  return Object.entries(values).reduce(
    (text, [key, value]) => text.split(`{${key}}`).join(String(value)),
    template,
  );
}

export default async function PlanosPage({ searchParams }: Props) {
  const locale = await resolveInterfaceLocale();
  bindLocale(locale);
  const { periodo } = await searchParams;
  const initialPeriod = periodo === "anual" ? "annual" : "monthly";

  const intl = uiIntlLocale();
  const plans = buildPublicPlans({
    translate: exactUi,
    formatPrice: (centavos) => formatBrlWhole(centavos, intl),
    freeName: t("public.plans.freeName", locale),
  });

  const freeMonths = annualFreeMonths();
  const ctaFree = t("public.plans.ctaFree", locale);
  const ctaPaid = t("public.plans.ctaPaid", locale);
  const ctaAriaTemplate = t("public.plans.ctaAria", locale);

  const labels: PlansPricingLabels = {
    toggleLabel: t("public.plans.toggleLabel", locale),
    monthly: t("public.plans.monthly", locale),
    annual: t("public.plans.annual", locale),
    freeMonthsBadge: fill(t("public.plans.freeMonthsBadge", locale), { n: freeMonths }),
    annualNote: fill(t("public.plans.annualNote", locale), {
      paid: getAnnualBillableMonths(),
      free: freeMonths,
    }),
    perMonth: t("public.plans.perMonth", locale),
    perYear: t("public.plans.perYear", locale),
    includes: t("public.plans.includes", locale),
    limits: t("public.plans.limits", locale),
    excludes: t("public.plans.excludes", locale),
    ctaFree,
    ctaPaid,
    ctaAria: Object.fromEntries(
      plans.map((plan) => [
        plan.id,
        fill(ctaAriaTemplate, { cta: plan.free ? ctaFree : ctaPaid, plan: plan.name }),
      ]),
    ),
  };

  return (
    <PublicPageShell locale={locale}>
      <PageIntro
        eyebrow={t("public.plans.eyebrow", locale)}
        title={t("public.plans.title", locale)}
        lead={t("public.plans.lead", locale)}
      />

      <PlansPricing
        plans={plans}
        labels={labels}
        signupHref={SIGNUP_HREF}
        initialPeriod={initialPeriod}
      />

      <Note>{t("public.plans.currencyNote", locale)}</Note>
      <Note>{t("public.company.planNote", locale)}</Note>
      <Note>
        {t("public.how.pro.intro", locale)}{" "}
        <TextLink href="/como-funciona#profissionais">
          {t("public.plans.professionalsLink", locale)}
        </TextLink>
      </Note>
      <Note>
        {t("public.plans.questions", locale)}{" "}
        <TextLink href="/contato">{t("public.plans.contactLink", locale)}</TextLink>
        {" · "}
        <TextLink href="/termos/uso">{t("public.plans.termsLink", locale)}</TextLink>
      </Note>
    </PublicPageShell>
  );
}
