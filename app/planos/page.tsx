import type { Metadata } from "next";
import Link from "next/link";
import { COMPANY_PLAN_TIERS } from "@/lib/company/company-premium-plans";
import { languageAlternatesRelative } from "@/lib/seo/language-alternates";
import styles from "./planos.module.css";

export const metadata: Metadata = {
  title: "Planos e preços para empresas",
  description:
    "Planos mensais da RecruitInd para empresas: FREE, BASIC (R$ 249), PREMIUM (R$ 499) e EMPRESARIAL (R$ 1.299). Cobrança no Brasil via Asaas; internacional via Stripe.",
  robots: { index: true, follow: true },
  alternates: {
    canonical: "/planos",
    languages: languageAlternatesRelative("/planos"),
  },
};

export default function PlanosPage() {
  return (
    <div className={styles.container}>
      <div className={styles.inner}>
        <header className={styles.header}>
          <h1 className={styles.title}>Planos e preços para empresas</h1>
          <p className={styles.subtitle}>
            Assinatura mensal transparente. Escolha o plano antes de informar o
            CNPJ. Profissionais usam a plataforma gratuitamente.
          </p>
        </header>

        <div className={styles.grid}>
          {COMPANY_PLAN_TIERS.map((plan) => {
            const isPopular = plan.id === "PREMIUM";
            const isFree = plan.precoCentavos === 0;
            return (
              <article
                key={plan.id}
                className={`${styles.card} ${isPopular ? styles.cardPopular : ""}`}
              >
                {isPopular ? (
                  <span className={styles.badge}>Mais escolhido</span>
                ) : null}
                <h2 className={styles.planName}>
                  {plan.emoji} {plan.nome}
                </h2>
                <div className={styles.priceRow}>
                  <span className={styles.price}>{plan.preco}</span>
                  <span className={styles.period}>{plan.periodo}</span>
                </div>
                <p className={styles.desc}>{plan.descricao}</p>

                <p className={styles.sectionLabel}>Inclui</p>
                <ul className={styles.list}>
                  {plan.inclui.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>

                {plan.naoInclui && plan.naoInclui.length > 0 ? (
                  <>
                    <p className={styles.sectionLabel}>Não inclui</p>
                    <ul className={`${styles.list} ${styles.listExcluded}`}>
                      {plan.naoInclui.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </>
                ) : null}

                {plan.limites && plan.limites.length > 0 ? (
                  <>
                    <p className={styles.sectionLabel}>Limites</p>
                    <ul className={styles.list}>
                      {plan.limites.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </>
                ) : null}

                <Link
                  href={isFree ? "/login?tipo=empresa" : `/company/pagamento?plan=${plan.id}`}
                  className={`${styles.cta} ${isFree ? styles.ctaSecondary : ""}`}
                >
                  {isFree ? "Começar grátis" : `Escolher ${plan.nome}`}
                </Link>
              </article>
            );
          })}
        </div>

        <div className={styles.notes}>
          <p>
            <strong>Cobrança:</strong> no Brasil via Asaas; para clientes
            internacionais, via Stripe. Valores em reais (BRL) para o mercado
            brasileiro.
          </p>
          <p>
            <strong>Profissionais:</strong> cadastro e uso da plataforma são
            gratuitos.
          </p>
          <p>
            Os recursos de cada plano são os listados acima e os exibidos no
            momento da contratação. Dúvidas comerciais:{" "}
            <a href="mailto:contact@recruitind.com">contact@recruitind.com</a>.
          </p>
        </div>

        <p className={styles.footerLinks}>
          <Link href="/">Voltar ao início</Link>
          {" · "}
          <Link href="/login?tipo=empresa">Já tenho conta</Link>
          {" · "}
          <Link href="/termos/uso">Termos de Uso</Link>
        </p>
      </div>
    </div>
  );
}
