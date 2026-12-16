import {
  COMPANY_PLAN_TIERS,
  type CompanyPlanDefinition,
  type CompanyPlanTier,
} from "@/lib/company/company-premium-plans";
import { getAnnualBillableMonths, getAnnualPriceCentavos } from "@/lib/payment/billing";

/**
 * Dados da página pública /planos.
 * Preço, recursos e limites vêm só de COMPANY_PLAN_TIERS; a conta do plano anual
 * é a mesma do checkout (getAnnualPriceCentavos). Nada é digitado de novo aqui.
 */
export type PublicPlanView = {
  id: CompanyPlanTier;
  name: string;
  description: string;
  free: boolean;
  monthlyCentavos: number;
  annualCentavos: number;
  monthlyPrice: string;
  annualPrice: string;
  include: string[];
  limits: string[];
  excluded: string[];
};

export type PublicPlansText = {
  /** Traduz o texto do plano para o idioma ativo; fora do catálogo, devolve o original. */
  translate: (value: string) => string;
  formatPrice: (centavos: number) => string;
  freeName: string;
};

const MONTHS_IN_YEAR = 12;

export function formatBrlWhole(centavos: number, locale: string): string {
  const amount = centavos / 100;
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

/** Meses sem cobrança no plano anual (12 menos os meses cobrados). */
export function annualFreeMonths(): number {
  return Math.max(0, MONTHS_IN_YEAR - getAnnualBillableMonths());
}

function planDisplayName(plan: CompanyPlanDefinition, freeName: string): string {
  if (plan.id === "FREE") return freeName;
  const lower = plan.nome.toLowerCase();
  return lower.charAt(0).toUpperCase() + lower.slice(1);
}

export function buildPublicPlans(
  text: PublicPlansText,
  tiers: readonly CompanyPlanDefinition[] = COMPANY_PLAN_TIERS,
): PublicPlanView[] {
  return tiers.map((plan) => {
    const annualCentavos = getAnnualPriceCentavos(plan.precoCentavos);
    return {
      id: plan.id,
      name: planDisplayName(plan, text.freeName),
      description: text.translate(plan.descricao),
      free: plan.precoCentavos === 0,
      monthlyCentavos: plan.precoCentavos,
      annualCentavos,
      monthlyPrice: text.formatPrice(plan.precoCentavos),
      annualPrice: text.formatPrice(annualCentavos),
      include: plan.inclui.map(text.translate),
      limits: (plan.limites ?? []).map(text.translate),
      excluded: (plan.naoInclui ?? []).map(text.translate),
    };
  });
}
