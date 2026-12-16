import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import PlansPricing, { type PlansPricingLabels } from "@/components/public/PlansPricing";
import { COMPANY_PLAN_TIERS } from "@/lib/company/company-premium-plans";
import {
  annualFreeMonths,
  buildPublicPlans,
  formatBrlWhole,
  type PublicPlansText,
} from "@/lib/company/public-plans";
import { exactMessageKey } from "@/lib/i18n/exact-ui";
import { getAnnualPriceCentavos } from "@/lib/payment/billing";
import { PUBLIC_NAV_ITEMS } from "@/lib/site/public-nav";
import { PUBLIC_SITEMAP_PAGES } from "@/app/sitemap";

const root = resolve(__dirname, "../../..");

const text: PublicPlansText = {
  translate: (value) => value,
  formatPrice: (centavos) => formatBrlWhole(centavos, "pt-BR").replace(/\u00a0/g, " "),
  freeName: "Gratuito",
};

const labels: PlansPricingLabels = {
  toggleLabel: "Periodicidade do pagamento",
  monthly: "Mensal",
  annual: "Anual",
  freeMonthsBadge: "2 meses grátis",
  annualNote: "No plano anual você paga 10 mensalidades por ano: 2 meses grátis.",
  perMonth: "/mês",
  perYear: "/ano",
  includes: "O que inclui",
  limits: "Limites",
  excludes: "Não inclui",
  ctaFree: "Começar grátis",
  ctaPaid: "Cadastrar minha empresa",
  ctaAria: Object.fromEntries(COMPANY_PLAN_TIERS.map((p) => [p.id, `CTA ${p.id}`])),
};

function render(period: "monthly" | "annual", tiers = COMPANY_PLAN_TIERS) {
  const plans = buildPublicPlans(text, tiers);
  return renderToStaticMarkup(
    createElement(PlansPricing, {
      plans,
      labels,
      signupHref: "/login?tipo=empresa",
      initialPeriod: period,
    }),
  ).replace(/&nbsp;|\u00a0/g, " ");
}

describe("página pública de planos — preços vêm da configuração", () => {
  it("mensal: Gratuito R$ 0, Basic R$ 249, Premium R$ 499, Empresarial R$ 1.299", () => {
    const html = render("monthly");
    expect(html).toContain(">R$ 0<");
    expect(html).toContain(">R$ 249<");
    expect(html).toContain(">R$ 499<");
    expect(html).toContain(">R$ 1.299<");
    expect(html.match(/\/mês/g)).toHaveLength(3);
  });

  it("anual: 10 mensalidades — R$ 2.490, R$ 4.990 e R$ 12.990", () => {
    const html = render("annual");
    expect(html).toContain(">R$ 2.490<");
    expect(html).toContain(">R$ 4.990<");
    expect(html).toContain(">R$ 12.990<");
    expect(html).toContain(">R$ 0<");
    expect(html.match(/\/ano/g)).toHaveLength(3);
  });

  it("a conta do anual é a do checkout (10x) e dá 2 meses grátis", () => {
    const plans = buildPublicPlans(text);
    const byId = Object.fromEntries(plans.map((p) => [p.id, p]));
    expect(byId.FREE.annualCentavos).toBe(0);
    expect(byId.BASIC.annualCentavos).toBe(249_00 * 10);
    expect(byId.PREMIUM.annualCentavos).toBe(499_00 * 10);
    expect(byId.EMPRESARIAL.annualCentavos).toBe(1299_00 * 10);
    for (const plan of COMPANY_PLAN_TIERS) {
      expect(byId[plan.id].annualCentavos).toBe(getAnnualPriceCentavos(plan.precoCentavos));
    }
    expect(annualFreeMonths()).toBe(2);
  });

  it("o preço exibido acompanha a configuração, sem valor digitado na página", () => {
    const changed = COMPANY_PLAN_TIERS.map((plan) =>
      plan.id === "BASIC" ? { ...plan, precoCentavos: 30_000 } : plan,
    );
    const html = render("monthly", changed);
    expect(html).toContain(">R$ 300<");
    expect(html).not.toContain(">R$ 249<");
    expect(render("annual", changed)).toContain(">R$ 3.000<");

    for (const file of [
      "app/planos/page.tsx",
      "components/public/PlansPricing.tsx",
      "lib/company/public-plans.ts",
    ]) {
      const source = readFileSync(resolve(root, file), "utf8");
      expect(source, file).not.toMatch(/\b(249|499|1\.?299|2\.?490|4\.?990|12\.?990)\b/);
    }
  });

  it("recursos, limites e exclusões saem exatamente da configuração", () => {
    const html = render("monthly");
    for (const plan of COMPANY_PLAN_TIERS) {
      for (const item of [...plan.inclui, ...(plan.limites ?? []), ...(plan.naoInclui ?? [])]) {
        expect(html, `${plan.id}: ${item}`).toContain(item);
      }
      expect(html).toContain(plan.descricao);
    }
    expect(html).toContain("Até 150 liberações de contato por mês");
    expect(html).toContain("Gestão de equipe RH");
  });

  it("cada plano tem um botão principal para o cadastro de empresa", () => {
    const html = render("monthly");
    expect(html.match(/href="\/login\?tipo=empresa"/g)).toHaveLength(COMPANY_PLAN_TIERS.length);
    expect(html).toContain("Começar grátis");
    expect(html.match(/Cadastrar minha empresa/g)).toHaveLength(3);
  });

  it("não mostra USD, Stripe nem o Premium profissional", () => {
    const html = render("annual");
    expect(html).not.toMatch(/USD|US\$|(?<!R)\$\s?\d|Stripe/);
    expect(html).not.toMatch(/R\$ 19,90|R\$ 29,90/);
  });

  it("todo texto de plano tem tradução no catálogo (EN e demais idiomas)", () => {
    for (const plan of COMPANY_PLAN_TIERS) {
      for (const item of [
        plan.descricao,
        ...plan.inclui,
        ...(plan.limites ?? []),
        ...(plan.naoInclui ?? []),
      ]) {
        expect(exactMessageKey(item), item).toBeTruthy();
      }
    }
  });
});

describe("página pública de planos — descoberta", () => {
  it("existe a rota, no menu e no sitemap", () => {
    expect(existsSync(resolve(root, "app/planos/page.tsx"))).toBe(true);
    expect(PUBLIC_NAV_ITEMS.map((item) => item.href)).toContain("/planos");
    expect(PUBLIC_SITEMAP_PAGES.map((page) => page.path)).toContain("/planos");
  });

  it("metadados indexáveis e links no rodapé, termos e cadastro de empresa", () => {
    const page = readFileSync(resolve(root, "app/planos/page.tsx"), "utf8");
    expect(page).toContain("publicPageMetadata");
    expect(page).not.toMatch(/noindex/i);
    for (const file of [
      "components/shared/SiteEmailFooter.tsx",
      "app/page.tsx",
      "app/termos/[slug]/page.tsx",
      "app/company/register/page.tsx",
    ]) {
      expect(readFileSync(resolve(root, file), "utf8"), file).toContain('href="/planos"');
    }
  });
});
