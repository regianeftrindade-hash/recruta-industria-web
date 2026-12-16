"use client";

import { useState } from "react";
import Link from "next/link";
import type { PublicPlanView } from "@/lib/company/public-plans";
import styles from "./plans-pricing.module.css";

export type PlansPricingLabels = {
  toggleLabel: string;
  monthly: string;
  annual: string;
  freeMonthsBadge: string;
  annualNote: string;
  perMonth: string;
  perYear: string;
  includes: string;
  limits: string;
  excludes: string;
  ctaFree: string;
  ctaPaid: string;
  ctaAria: Record<string, string>;
};

type Period = "monthly" | "annual";

export default function PlansPricing({
  plans,
  labels,
  signupHref,
  initialPeriod = "monthly",
}: {
  plans: PublicPlanView[];
  labels: PlansPricingLabels;
  signupHref: string;
  initialPeriod?: Period;
}) {
  const [period, setPeriod] = useState<Period>(initialPeriod);
  const annual = period === "annual";

  return (
    <div>
      <div className={styles.toggleRow}>
        <div role="radiogroup" aria-label={labels.toggleLabel} className={styles.toggle}>
          <button
            type="button"
            role="radio"
            aria-checked={!annual}
            className={`${styles.toggleOption} ${!annual ? styles.toggleOptionOn : ""}`}
            onClick={() => setPeriod("monthly")}
          >
            {labels.monthly}
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={annual}
            className={`${styles.toggleOption} ${annual ? styles.toggleOptionOn : ""}`}
            onClick={() => setPeriod("annual")}
          >
            {labels.annual}
            <span className={styles.toggleBadge}>{labels.freeMonthsBadge}</span>
          </button>
        </div>
        <p className={styles.toggleNote} aria-live="polite">
          {annual ? labels.annualNote : "\u00A0"}
        </p>
      </div>

      <ul className={styles.grid}>
        {plans.map((plan) => {
          const price = annual ? plan.annualPrice : plan.monthlyPrice;
          const periodLabel = plan.free ? "" : annual ? labels.perYear : labels.perMonth;
          const cta = plan.free ? labels.ctaFree : labels.ctaPaid;
          return (
            <li key={plan.id} className={styles.plan} data-plan={plan.id}>
              <h2 className={styles.planName}>{plan.name}</h2>
              <p className={styles.price} data-testid={`price-${plan.id}`}>
                <span className={styles.priceValue}>{price}</span>
                {periodLabel ? <span className={styles.pricePeriod}>{periodLabel}</span> : null}
              </p>
              <p className={styles.planDescription}>{plan.description}</p>

              <Link
                href={signupHref}
                prefetch={false}
                className={styles.cta}
                aria-label={labels.ctaAria[plan.id]}
              >
                <span>{cta}</span>
                <span aria-hidden>→</span>
              </Link>

              <h3 className={styles.listTitle}>{labels.includes}</h3>
              <ul className={styles.list}>
                {plan.include.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>

              {plan.limits.length > 0 ? (
                <>
                  <h3 className={styles.listTitle}>{labels.limits}</h3>
                  <ul className={styles.list}>
                    {plan.limits.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </>
              ) : null}

              {plan.excluded.length > 0 ? (
                <>
                  <h3 className={styles.listTitle}>{labels.excludes}</h3>
                  <ul className={`${styles.list} ${styles.listExcluded}`}>
                    {plan.excluded.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </>
              ) : null}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
