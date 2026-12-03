/**
 * JobPosting JSON-LD alinhado a Schema.org / Google Job Posting.
 * Não inventa salário nem datas. employmentType só com evidência segura.
 */

import { jobApplicationDeadline } from "@/lib/jobs/public-job-display";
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

/**
 * Mapeamento conservador.
 * CLT não vira FULL_TIME sem evidência de jornada — omitido (undefined).
 */
const CONTRACT_TO_EMPLOYMENT: Record<string, SchemaEmploymentType | undefined> = {
  CLT: undefined,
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
  if (!(contractType in CONTRACT_TO_EMPLOYMENT)) return undefined;
  return CONTRACT_TO_EMPLOYMENT[contractType];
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
  applicationInstructions?: string | null;
  observations?: string | null;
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

/** Converte prazo DD/MM/YYYY (UI) em YYYY-MM-DD (Schema.org). Não inventa. */
export function deadlineToValidThroughIso(
  deadlineBr: string | null | undefined,
): string | null {
  const raw = String(deadlineBr || "").trim();
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(raw);
  if (!match) return null;
  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31 || year < 1990 || year > 2100) {
    return null;
  }
  const utc = Date.UTC(year, month - 1, day);
  const probe = new Date(utc);
  if (
    probe.getUTCFullYear() !== year
    || probe.getUTCMonth() !== month - 1
    || probe.getUTCDate() !== day
  ) {
    return null;
  }
  return `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

/** True se a data ISO (dia) já passou em UTC. */
export function isValidThroughExpired(
  validThroughIso: string | null | undefined,
  now = new Date(),
): boolean {
  if (!validThroughIso) return false;
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(validThroughIso.trim());
  if (!match) return false;
  const end = Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 23, 59, 59, 999);
  return now.getTime() > end;
}

/** Resolve validThrough a partir do valor explícito ou do prazo exibido na UI. */
export function resolveJobValidThroughIso(job: {
  validThroughIso?: string | null;
  applicationInstructions?: string | null;
  observations?: string | null;
}): string | null {
  const explicit = String(job.validThroughIso || "").trim();
  if (explicit) {
    if (/^\d{4}-\d{2}-\d{2}/.test(explicit)) return explicit.slice(0, 10);
    return null;
  }
  return deadlineToValidThroughIso(jobApplicationDeadline(job));
}

export function buildJobPostingJsonLd(job: JobPostingJsonLdInput): Record<string, unknown> | null {
  const validThrough = resolveJobValidThroughIso(job);
  if (validThrough && isValidThroughExpired(validThrough)) {
    // Prazo vencido: não anunciar como oportunidade ativa.
    return null;
  }

  const country = (job.countryCode || "BR").toUpperCase();
  const currency = (job.currency || "BRL").toUpperCase();
  const employmentType = schemaEmploymentType(job.contractType);
  const baseSalary = buildBaseSalary(job.salaryCents, job.salaryNegotiable, currency);
  const datePosted = job.publicationDateIso || undefined;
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

export function jobPostingJsonLdString(job: JobPostingJsonLdInput): string | null {
  const data = buildJobPostingJsonLd(job);
  if (!data) return null;
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
