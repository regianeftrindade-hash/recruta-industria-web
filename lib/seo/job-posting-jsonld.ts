/**
 * JobPosting JSON-LD alinhado a Schema.org / Google Job Posting.
 * Não inventa salário. employmentType usa enums válidos.
 */

import { publicJobUrl } from "@/lib/jobs/public-job-link";

/** Valores aceitos por Google para employmentType. */
export type SchemaEmploymentType =
  | "FULL_TIME"
  | "PART_TIME"
  | "CONTRACTOR"
  | "TEMPORARY"
  | "INTERN"
  | "VOLUNTEER"
  | "PER_DIEM"
  | "OTHER";

const CONTRACT_TO_EMPLOYMENT: Record<string, SchemaEmploymentType> = {
  CLT: "FULL_TIME",
  PJ: "CONTRACTOR",
  ESTAGIO: "INTERN",
  TEMPORARIO: "TEMPORARY",
  APRENDIZ: "INTERN",
  FREELANCER: "CONTRACTOR",
  OUTRO: "OTHER",
};

export function schemaEmploymentType(
  contractType: string | null | undefined,
): SchemaEmploymentType | undefined {
  if (!contractType) return undefined;
  return CONTRACT_TO_EMPLOYMENT[contractType] || undefined;
}

export type JobPostingJsonLdInput = {
  id: string;
  title: string;
  description: string;
  companyLabel: string;
  publicationDateIso?: string | null;
  workplace?: string | null;
  countryCode?: string;
  currency?: string;
  /** Centavos reais; nulo/ausente = sem baseSalary. */
  salaryCents?: number | null;
  salaryNegotiable?: boolean;
  contractType?: string | null;
  /** ISO date/datetime de validade efetiva, quando existir. */
  validThroughIso?: string | null;
  workMode?: string | null;
  locale?: string;
};

function majorSalaryAmount(cents: number): number {
  return Math.round(cents) / 100;
}

/** Inclui baseSalary só com valor numérico confiável (não negociável). */
export function buildBaseSalary(
  salaryCents: number | null | undefined,
  salaryNegotiable: boolean | undefined,
  currency: string,
): Record<string, unknown> | undefined {
  if (salaryNegotiable) return undefined;
  if (salaryCents == null || !Number.isFinite(salaryCents) || salaryCents <= 0) {
    return undefined;
  }
  return {
    "@type": "MonetaryAmount",
    currency: currency.toUpperCase(),
    value: {
      "@type": "QuantitativeValue",
      value: majorSalaryAmount(salaryCents),
      unitText: "MONTH",
    },
  };
}

export function buildJobPostingJsonLd(job: JobPostingJsonLdInput): Record<string, unknown> {
  const country = (job.countryCode || "BR").toUpperCase();
  const currency = (job.currency || "BRL").toUpperCase();
  const employmentType = schemaEmploymentType(job.contractType);
  const baseSalary = buildBaseSalary(job.salaryCents, job.salaryNegotiable, currency);
  const datePosted = job.publicationDateIso || undefined;
  const validThrough = job.validThroughIso?.trim() || undefined;
  const remote = job.workMode === "HOME_OFFICE";

  const data: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "JobPosting",
    title: job.title,
    description: job.description,
    ...(datePosted ? { datePosted } : {}),
    ...(validThrough ? { validThrough } : {}),
    hiringOrganization: {
      "@type": "Organization",
      name: job.companyLabel,
    },
    jobLocation: {
      "@type": "Place",
      address: {
        "@type": "PostalAddress",
        addressCountry: country,
        ...(job.workplace ? { addressLocality: job.workplace } : {}),
      },
    },
    ...(remote ? { jobLocationType: "TELECOMMUTE" } : {}),
    ...(baseSalary ? { baseSalary } : {}),
    ...(employmentType ? { employmentType } : {}),
    url: publicJobUrl(job.id),
    directApply: true,
    inLanguage: job.locale || "pt-BR",
  };

  return data;
}

export function jobPostingJsonLdString(job: JobPostingJsonLdInput): string {
  return JSON.stringify(buildJobPostingJsonLd(job)).replace(/</g, "\\u003c");
}
