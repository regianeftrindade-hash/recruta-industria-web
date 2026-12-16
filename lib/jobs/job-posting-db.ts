import type { JobPosting } from "@prisma/client";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { fotoGravada } from "@/lib/professional/foto-perfil";
import {
  type AdminJob,
  type ApplicationMode,
  type JobRecord,
  type JobStatus,
  type JobWriteData,
  type PublicJob,
  type OwnJobApplicationView,
  JobPostingError,
  applicationStageLabel,
  assertJobId,
  companyCanReadJobApplications,
  contractLabel,
  formatPublicationDate,
  formatWhatsappDisplay,
  isProfessionalAccount,
  jobStatusLabel,
  parseApplicationStage,
  parseJobWrite,
  currencyPatch,
  publicCompanyLabel,
  publicSalaryLabel,
  toAdminJob,
  toPublicJob,
  workModeLabel,
} from "@/lib/jobs/job-posting";
import { jobWhatsappHref, regionFieldPatch } from "@/lib/jobs/job-region";
import {
  assertServerDelivery,
  discloseApplicationContact,
  normalizeApplicationMode,
  type ApplyDelivery,
  type ApplicantContact,
  type ProfessionalPlan,
} from "@/lib/jobs/application-access";
import {
  APPLICATION_EMAIL_SUCCESS,
  loadOwnedResume,
  sendJobApplicationEmail,
} from "@/lib/jobs/job-application-mail";
import {
  MANUAL_APPLICATION_CARE_OF,
  MANUAL_APPLICATION_DEADLINE,
  MANUAL_APPLICATION_EMAIL_SUBJECT,
  MANUAL_APPLICATION_JOB_ID,
  MANUAL_APPLICATION_MESSAGE,
  MANUAL_APPLICATION_REGISTRATION_MESSAGE,
  MANUAL_APPLICATION_RESUME_MESSAGE,
  isManualApplicationJob,
} from "@/lib/jobs/manual-application-notice";
import { parseManualJobDraft } from "@/lib/jobs/manual-job-form";
import { publicJobUrl } from "@/lib/jobs/public-job-link";
import { savedResumeLabel } from "@/lib/jobs/resume-pdf";
import { isProfessionalRegistrationComplete } from "@/lib/professional/professional-registration";
import { extractStoragePath } from "@/lib/storage/private-uploads";
import { parseJobSearch, publicJobWhere, type JobSearchFilters } from "@/lib/jobs/job-search";
import {
  ensureInternationalDefaultsColumns,
  ensureJobApplicationWhatsappColumn,
  ensureManualApplicationColumns,
} from "@/lib/infra/ensure-db-schema";
import { getProfessionalPlanTier } from "@/lib/professional/professional-storage";

export function asPublicJob(job: JobPosting): PublicJob {
  return toPublicJob(asRecord(job));
}

function asRecord(job: JobPosting, applicationCount = 0): JobRecord {
  return {
    id: job.id,
    companyName: job.companyName,
    confidential: job.confidential,
    publicationDate: job.publicationDate,
    title: job.title,
    salaryCents: job.salaryCents,
    salaryNegotiable: job.salaryNegotiable,
    currency: job.currency,
    countryCode: job.countryCode,
    locale: job.locale,
    timeZone: job.timeZone,
    contractType: job.contractType,
    contractTypeOther: job.contractTypeOther,
    workMode: job.workMode,
    workplace: job.workplace,
    description: job.description,
    observations: job.observations,
    applicationInstructions: job.applicationInstructions,
    applicationMode: job.applicationMode,
    externalApplyUrl: job.externalApplyUrl,
    applicationEmail: job.applicationEmail,
    applicationWhatsapp: job.applicationWhatsapp,
    status: job.status,
    origin: job.origin,
    companyUserId: job.companyUserId,
    publishedAt: job.publishedAt,
    closedAt: job.closedAt,
    createdAt: job.createdAt,
    updatedAt: job.updatedAt,
    applicationCount,
  };
}

function statusTimestamps(status: JobStatus, current?: { publishedAt: Date | null; closedAt: Date | null }) {
  const now = new Date();
  if (status === "PUBLISHED") {
    return {
      publishedAt: current?.publishedAt ?? now,
      closedAt: null,
    };
  }
  if (status === "CLOSED") {
    return {
      publishedAt: current?.publishedAt ?? null,
      closedAt: current?.closedAt ?? now,
    };
  }
  return {
    publishedAt: current?.publishedAt ?? null,
    closedAt: null,
  };
}

function jobDataForUpdate(
  input: unknown,
  data: JobWriteData,
  current?: { publishedAt: Date | null; closedAt: Date | null },
) {
  const payload = writeData(data, current);
  if (!input || typeof input !== "object" || Array.isArray(input)) return payload;
  const {
    workplace,
    applicationInstructions,
    currency,
    countryCode,
    locale,
    timeZone,
    ...rest
  } = payload;
  const source = input as Record<string, unknown>;
  return {
    ...rest,
    ...("workplace" in source ? { workplace } : {}),
    ...("applicationInstructions" in source ? { applicationInstructions } : {}),
    ...currencyPatch(input, currency),
    ...regionFieldPatch(input, "countryCode", countryCode),
    ...regionFieldPatch(input, "locale", locale),
    ...regionFieldPatch(input, "timeZone", timeZone),
  };
}

function writeData(data: JobWriteData, current?: { publishedAt: Date | null; closedAt: Date | null }) {
  return {
    companyName: data.companyName,
    confidential: data.confidential,
    publicationDate: data.publicationDate,
    title: data.title,
    salaryCents: data.salaryCents,
    salaryNegotiable: data.salaryNegotiable,
    currency: data.currency,
    countryCode: data.countryCode,
    locale: data.locale,
    timeZone: data.timeZone,
    contractType: data.contractType,
    contractTypeOther: data.contractTypeOther,
    workMode: data.workMode,
    workplace: data.workplace,
    description: data.description,
    observations: data.observations,
    applicationInstructions: data.applicationInstructions,
    applicationMode: data.applicationMode,
    externalApplyUrl: data.externalApplyUrl,
    applicationEmail: data.applicationEmail,
    applicationWhatsapp: data.applicationWhatsapp,
    status: data.status,
    ...statusTimestamps(data.status, current),
  };
}

const byNewestPublication: Prisma.JobPostingOrderByWithRelationInput[] = [
  { publicationDate: { sort: "desc", nulls: "last" } },
  { publishedAt: { sort: "desc", nulls: "last" } },
  { createdAt: "desc" },
];

export async function listAdminJobs(): Promise<AdminJob[]> {
  await ensureJobApplicationWhatsappColumn();
  const rows = await prisma.jobPosting.findMany({
    orderBy: byNewestPublication,
    include: { _count: { select: { applications: true } } },
  });

  return rows.map((row) => toAdminJob(asRecord(row, row._count.applications)));
}

export async function createAdminJob(createdByUserId: string, input: unknown): Promise<AdminJob> {
  await ensureJobApplicationWhatsappColumn();
  const data = parseJobWrite(input);
  const created = await prisma.jobPosting.create({
    data: {
      ...writeData(data),
      origin: "ADMIN",
      companyUserId: null,
      createdByUserId,
    },
  });
  const saved = await prisma.jobPosting.findUnique({ where: { id: created.id } });
  if (!saved) {
    throw new JobPostingError("A vaga não foi confirmada no banco de dados.", 500);
  }
  return toAdminJob(asRecord(saved, 0));
}

export async function updateAdminJob(id: string, input: unknown): Promise<AdminJob> {
  await ensureJobApplicationWhatsappColumn();
  const jobId = assertJobId(id);
  const current = await prisma.jobPosting.findUnique({ where: { id: jobId } });
  if (!current) {
    throw new JobPostingError("Vaga não encontrada.", 404);
  }

  const data = parseJobWrite(input);
  await prisma.jobPosting.update({
    where: { id: jobId },
    data: jobDataForUpdate(input, data, current),
  });

  const saved = await prisma.jobPosting.findUnique({
    where: { id: jobId },
    include: { _count: { select: { applications: true } } },
  });
  if (!saved) {
    throw new JobPostingError("A alteração da vaga não foi confirmada no banco de dados.", 500);
  }
  return toAdminJob(asRecord(saved, saved._count.applications));
}

export async function listCompanyJobs(companyOwnerUserId: string): Promise<AdminJob[]> {
  await ensureJobApplicationWhatsappColumn();
  const rows = await prisma.jobPosting.findMany({
    where: { companyUserId: companyOwnerUserId },
    orderBy: byNewestPublication,
    include: { _count: { select: { applications: true } } },
  });
  return rows.map((row) => toAdminJob(asRecord(row, row._count.applications)));
}

export async function createCompanyJob(
  companyOwnerUserId: string,
  createdByUserId: string,
  input: unknown,
): Promise<AdminJob> {
  await ensureJobApplicationWhatsappColumn();
  const data = parseJobWrite(input);
  const created = await prisma.jobPosting.create({
    data: {
      ...writeData(data),
      origin: "COMPANY",
      companyUserId: companyOwnerUserId,
      createdByUserId,
    },
  });
  const saved = await prisma.jobPosting.findUnique({ where: { id: created.id } });
  if (!saved) {
    throw new JobPostingError("A vaga não foi confirmada no banco de dados.", 500);
  }
  return toAdminJob(asRecord(saved, 0));
}

export async function updateCompanyJob(
  companyOwnerUserId: string,
  id: string,
  input: unknown,
): Promise<AdminJob> {
  await ensureJobApplicationWhatsappColumn();
  const jobId = assertJobId(id);
  const current = await prisma.jobPosting.findUnique({ where: { id: jobId } });
  if (!current || current.companyUserId !== companyOwnerUserId) {
    throw new JobPostingError("Você não pode alterar esta vaga.", 403);
  }

  const data = parseJobWrite(input);
  await prisma.jobPosting.update({
    where: { id: jobId },
    data: jobDataForUpdate(input, data, current),
  });

  const saved = await prisma.jobPosting.findUnique({
    where: { id: jobId },
    include: { _count: { select: { applications: true } } },
  });
  if (!saved) {
    throw new JobPostingError("A alteração da vaga não foi confirmada no banco de dados.", 500);
  }
  return toAdminJob(asRecord(saved, saved._count.applications));
}

export async function deleteCompanyJob(companyOwnerUserId: string, id: string): Promise<void> {
  await ensureJobApplicationWhatsappColumn();
  const jobId = assertJobId(id);
  const current = await prisma.jobPosting.findUnique({
    where: { id: jobId },
    select: { companyUserId: true, _count: { select: { applications: true } } },
  });
  if (!current || current.companyUserId !== companyOwnerUserId) {
    throw new JobPostingError("Você não pode excluir esta vaga.", 403);
  }
  if (current._count.applications > 0) {
    throw new JobPostingError(
      "Esta vaga tem candidaturas e não pode ser excluída. Encerre a vaga para manter o histórico. Os candidatos não serão apagados.",
      409,
    );
  }

  await prisma.jobPosting.delete({ where: { id: jobId } });
  const stillThere = await prisma.jobPosting.findUnique({ where: { id: jobId }, select: { id: true } });
  if (stillThere) {
    throw new JobPostingError("A exclusão da vaga não foi confirmada no banco de dados.", 500);
  }
}

export async function deleteAdminJob(id: string): Promise<void> {
  await ensureJobApplicationWhatsappColumn();
  const jobId = assertJobId(id);
  const current = await prisma.jobPosting.findUnique({
    where: { id: jobId },
    select: { id: true, _count: { select: { applications: true } } },
  });
  if (!current) {
    throw new JobPostingError("Vaga não encontrada.", 404);
  }
  if (current._count.applications > 0) {
    throw new JobPostingError(
      "Esta vaga tem candidaturas e não pode ser excluída. Encerre a vaga para manter o histórico. Os candidatos não serão apagados.",
      409,
    );
  }

  await prisma.jobPosting.delete({ where: { id: jobId } });
  const stillThere = await prisma.jobPosting.findUnique({ where: { id: jobId }, select: { id: true } });
  if (stillThere) {
    throw new JobPostingError("A exclusão da vaga não foi confirmada no banco de dados.", 500);
  }
}

export async function updateCompanyApplicationStage(
  companyOwnerUserId: string,
  jobId: string,
  applicationId: string,
  stage: unknown,
): Promise<{ id: string; stage: string }> {
  await ensureJobApplicationWhatsappColumn();
  const id = assertJobId(jobId);
  const nextStage = parseApplicationStage(stage);
  if (!/^[a-z0-9]{8,40}$/i.test(applicationId)) {
    throw new JobPostingError("Candidatura não encontrada.", 404);
  }

  const job = await prisma.jobPosting.findUnique({
    where: { id },
    select: { companyUserId: true },
  });
  if (!job || !companyCanReadJobApplications(job, companyOwnerUserId)) {
    throw new JobPostingError("Você não pode alterar as candidaturas desta vaga.", 403);
  }

  const updated = await prisma.jobApplication.updateMany({
    where: { id: applicationId, jobId: id },
    data: { stage: nextStage },
  });
  if (updated.count !== 1) {
    throw new JobPostingError("Candidatura não encontrada.", 404);
  }

  const saved = await prisma.jobApplication.findUnique({
    where: { id: applicationId },
    select: { id: true, stage: true, jobId: true },
  });
  if (!saved || saved.stage !== nextStage || saved.jobId !== id) {
    throw new JobPostingError("A etapa não foi confirmada no banco de dados.", 500);
  }
  return { id: saved.id, stage: saved.stage };
}

export async function deleteCompanyApplication(
  companyOwnerUserId: string,
  jobId: string,
  applicationId: string,
): Promise<void> {
  await ensureJobApplicationWhatsappColumn();
  const id = assertJobId(jobId);
  if (!/^[a-z0-9]{8,40}$/i.test(applicationId)) {
    throw new JobPostingError("Candidatura não encontrada.", 404);
  }

  const job = await prisma.jobPosting.findUnique({
    where: { id },
    select: { companyUserId: true },
  });
  if (!job || !companyCanReadJobApplications(job, companyOwnerUserId)) {
    throw new JobPostingError("Você não pode excluir as candidaturas desta vaga.", 403);
  }

  const deleted = await prisma.jobApplication.deleteMany({
    where: { id: applicationId, jobId: id },
  });
  if (deleted.count !== 1) {
    throw new JobPostingError("Candidatura não encontrada.", 404);
  }

  const stillThere = await prisma.jobApplication.findUnique({
    where: { id: applicationId },
    select: { id: true },
  });
  if (stillThere) {
    throw new JobPostingError("A exclusão da candidatura não foi confirmada no banco de dados.", 500);
  }
}

export async function deleteAdminApplication(jobId: string, applicationId: string): Promise<void> {
  await ensureJobApplicationWhatsappColumn();
  const id = assertJobId(jobId);
  if (!/^[a-z0-9]{8,40}$/i.test(applicationId)) {
    throw new JobPostingError("Candidatura não encontrada.", 404);
  }

  const job = await prisma.jobPosting.findUnique({ where: { id }, select: { id: true } });
  if (!job) throw new JobPostingError("Vaga não encontrada.", 404);

  const deleted = await prisma.jobApplication.deleteMany({
    where: { id: applicationId, jobId: id },
  });
  if (deleted.count !== 1) {
    throw new JobPostingError("Candidatura não encontrada.", 404);
  }

  const stillThere = await prisma.jobApplication.findUnique({
    where: { id: applicationId },
    select: { id: true },
  });
  if (stillThere) {
    throw new JobPostingError("A exclusão da candidatura não foi confirmada no banco de dados.", 500);
  }
}

export async function updateAdminApplicationStage(
  jobId: string,
  applicationId: string,
  stage: unknown,
): Promise<{ id: string; stage: string }> {
  await ensureJobApplicationWhatsappColumn();
  const id = assertJobId(jobId);
  const nextStage = parseApplicationStage(stage);
  if (!/^[a-z0-9]{8,40}$/i.test(applicationId)) {
    throw new JobPostingError("Candidatura não encontrada.", 404);
  }

  const job = await prisma.jobPosting.findUnique({ where: { id }, select: { id: true } });
  if (!job) throw new JobPostingError("Vaga não encontrada.", 404);

  const updated = await prisma.jobApplication.updateMany({
    where: { id: applicationId, jobId: id },
    data: { stage: nextStage },
  });
  if (updated.count !== 1) {
    throw new JobPostingError("Candidatura não encontrada.", 404);
  }

  const saved = await prisma.jobApplication.findUnique({
    where: { id: applicationId },
    select: { id: true, stage: true, jobId: true },
  });
  if (!saved || saved.stage !== nextStage || saved.jobId !== id) {
    throw new JobPostingError("A etapa não foi confirmada no banco de dados.", 500);
  }
  return { id: saved.id, stage: saved.stage };
}

export type PublicJobSearchPage = {
  skip?: number;
  take?: number;
};

export async function countPublicJobs(filters: JobSearchFilters): Promise<number> {
  await ensureInternationalDefaultsColumns();
  await ensureJobApplicationWhatsappColumn();
  return prisma.jobPosting.count({
    where: publicJobWhere(filters),
  });
}

export async function searchPublicJobs(
  filters: JobSearchFilters,
  page?: PublicJobSearchPage,
): Promise<PublicJob[]> {
  await ensureInternationalDefaultsColumns();
  await ensureJobApplicationWhatsappColumn();
  const take =
    page?.take != null && Number.isFinite(page.take)
      ? Math.max(1, Math.min(Math.floor(page.take), 200))
      : undefined;
  const skip =
    page?.skip != null && Number.isFinite(page.skip)
      ? Math.max(0, Math.floor(page.skip))
      : undefined;
  const rows = await prisma.jobPosting.findMany({
    where: publicJobWhere(filters),
    orderBy: byNewestPublication,
    ...(skip != null ? { skip } : {}),
    ...(take != null ? { take } : {}),
  });
  return rows.map((row) => toPublicJob(asRecord(row)));
}

export async function listPublicJobs(): Promise<PublicJob[]> {
  await ensureJobApplicationWhatsappColumn();
  return searchPublicJobs(parseJobSearch({}));
}

/** Títulos distintos de vagas publicadas — opções do filtro de cargo. */
export async function listPublishedJobTitles(limit = 200): Promise<string[]> {
  await ensureInternationalDefaultsColumns();
  await ensureJobApplicationWhatsappColumn();
  const take = Number.isFinite(limit) ? Math.max(1, Math.min(Math.floor(limit), 500)) : 200;
  const rows = await prisma.jobPosting.findMany({
    where: { status: "PUBLISHED", title: { not: "" } },
    select: { title: true },
    distinct: ["title"],
    orderBy: { title: "asc" },
    take,
  });
  const seen = new Set<string>();
  const titles: string[] = [];
  for (const row of rows) {
    const title = row.title.trim();
    if (!title) continue;
    const key = title.toLocaleLowerCase("pt-BR");
    if (seen.has(key)) continue;
    seen.add(key);
    titles.push(title);
  }
  return titles;
}

export async function getPublicJob(id: string): Promise<PublicJob | null> {
  await ensureJobApplicationWhatsappColumn();
  const jobId = assertJobId(id);
  const row = await prisma.jobPosting.findFirst({
    where: { id: jobId, status: "PUBLISHED" },
  });
  if (!row) return null;
  return toPublicJob(asRecord(row));
}

export type PublicJobView =
  | { availability: "open"; job: PublicJob }
  | { availability: "unavailable"; title: string };

export async function getPublicJobView(id: string): Promise<PublicJobView | null> {
  await ensureJobApplicationWhatsappColumn();
  const jobId = assertJobId(id);
  const row = await prisma.jobPosting.findUnique({
    where: { id: jobId },
    select: { status: true, title: true },
  });
  if (!row || row.status === "DRAFT") return null;
  if (row.status !== "PUBLISHED") {
    return { availability: "unavailable", title: row.title };
  }
  const job = await getPublicJob(jobId);
  if (!job) return { availability: "unavailable", title: row.title };
  return { availability: "open", job };
}

export type ApplicationView = {
  id: string;
  jobId: string;
  userId: string;
  profileId: string | null;
  stage: string;
  createdAt: string;
  name: string | null;
  email: string;
  profileTitle: string | null;
  avatar: string | null;
  resumeLabel: string | null;
};

export async function listJobApplicationsForAdmin(jobId: string): Promise<ApplicationView[]> {
  await ensureJobApplicationWhatsappColumn();
  const id = assertJobId(jobId);
  const job = await prisma.jobPosting.findUnique({ where: { id }, select: { id: true } });
  if (!job) throw new JobPostingError("Vaga não encontrada.", 404);

  const rows = await prisma.jobApplication.findMany({
    where: { jobId: id },
    orderBy: { createdAt: "desc" },
    include: {
      user: { select: { id: true, name: true, email: true } },
      profile: { select: { id: true, title: true, avatar: true, formDataJSON: true, curricoURL: true } },
    },
  });

  return rows.map((row) => ({
    id: row.id,
    jobId: row.jobId,
    userId: row.userId,
    profileId: row.profileId,
    stage: row.stage,
    createdAt: row.createdAt.toISOString(),
    name: row.user.name,
    email: row.user.email,
    profileTitle: row.profile?.title ?? null,
    avatar: fotoGravada(row.profile?.avatar, row.profile?.formDataJSON),
    resumeLabel: savedResumeLabel(storedResumePath(row.profile?.curricoURL), row.user.email),
  }));
}

function storedResumePath(raw: string | null | undefined): string {
  const value = raw?.trim() || "";
  if (!value) return "";
  return value.includes("://") ? extractStoragePath(value) || "" : value;
}

/** Currículo do candidato já gravado nesta vaga. Só o administrador baixa. */
export async function readAdminApplicationResume(jobId: string, applicationId: string) {
  await ensureJobApplicationWhatsappColumn();
  const id = assertJobId(jobId);
  if (!/^[a-z0-9]{8,40}$/i.test(applicationId)) {
    throw new JobPostingError("Candidatura não encontrada.", 404);
  }
  const application = await prisma.jobApplication.findFirst({
    where: { id: applicationId, jobId: id },
    select: {
      user: { select: { email: true } },
      profile: { select: { curricoURL: true } },
    },
  });
  if (!application) throw new JobPostingError("Candidatura não encontrada.", 404);
  return loadOwnedResume(application.user.email, storedResumePath(application.profile?.curricoURL));
}

export type ManualApplicationRow = {
  id: string;
  name: string | null;
  email: string | null;
  whatsapp: string | null;
  whatsappHref: string | null;
  resumeLabel: string | null;
};

export type ManualJobCard = {
  id: string;
  title: string;
  companyName: string;
  workplace: string | null;
  publicationDate: string | null;
  salaryLabel: string | null;
  applicationEmail: string | null;
  applicationWhatsapp: string | null;
  applicationWhatsappHref: string | null;
  careOf: string | null;
  subject: string;
  deadline: string | null;
  description: string;
  deliveryText: string;
  shareUrl: string;
  shareText: string;
  applicationCount: number;
  applications: ManualApplicationRow[];
};

function datedLine(value: string | null | undefined): string | null {
  return value?.match(/até\s+(\d{2}\/\d{2}\/\d{4})/i)?.[1] ?? null;
}

function manualJobDeliveryText(job: {
  careOf: string;
  subject: string;
  applicationEmail: string | null;
  applicationWhatsapp: string | null;
  deadline: string | null;
}): string {
  return [
    `Aos cuidados de: ${job.careOf}`,
    job.applicationEmail ? `E-mail: ${job.applicationEmail}` : null,
    `Assunto: ${job.subject}`,
    job.deadline ? `Prazo: até ${job.deadline}` : null,
    job.applicationWhatsapp ? `WhatsApp: ${job.applicationWhatsapp}` : null,
  ].filter((item): item is string => Boolean(item)).join("\n");
}

function manualJobShareText(job: {
  id: string;
  title: string;
  companyName: string;
  workplace: string | null;
  salaryLabel: string | null;
  description: string;
}): string {
  const facts = [job.companyName, job.workplace, job.salaryLabel].filter(Boolean).join(" · ");
  return [
    job.title.trim(),
    facts,
    job.description.trim(),
    `Candidate-se em ${publicJobUrl(job.id)}`,
  ].filter(Boolean).join("\n\n");
}

function digitsOnly(value: string | null | undefined): string {
  return (value || "").replace(/\D/g, "");
}

function whatsappHref(
  digits: string,
  countryCode: string | null | undefined = "BR",
): string | null {
  return jobWhatsappHref(digits, countryCode);
}

/** Número de WhatsApp do profissional. “Sim” usa o telefone do cadastro. */
function candidateWhatsapp(whatsapp: string | null | undefined, phone: string | null | undefined): string | null {
  const marked = (whatsapp || "").trim();
  const phoneDigits = digitsOnly(phone);
  const markedDigits = digitsOnly(marked);
  if (markedDigits.length >= 10 && markedDigits.length <= 13) return markedDigits;
  if (/^sim$/i.test(marked) && phoneDigits.length >= 10) return phoneDigits;
  return null;
}

export async function listManualJobApplications(): Promise<{ jobs: ManualJobCard[] }> {
  await ensureJobApplicationWhatsappColumn();
  await ensureManualApplicationColumns();
  const jobs = await prisma.jobPosting.findMany({
    where: {
      OR: [
        { manualApplication: true },
        { id: MANUAL_APPLICATION_JOB_ID },
      ],
    },
    orderBy: [
      { publicationDate: { sort: "desc", nulls: "last" } },
      { createdAt: "desc" },
    ],
    select: {
      id: true,
      title: true,
      companyName: true,
      workplace: true,
      publicationDate: true,
      salaryCents: true,
      salaryNegotiable: true,
      currency: true,
      countryCode: true,
      locale: true,
      timeZone: true,
      description: true,
      observations: true,
      applicationInstructions: true,
      applicationEmail: true,
      applicationWhatsapp: true,
      manualCareOf: true,
      manualSubject: true,
    },
  });
  if (!jobs.length) return { jobs: [] };

  const rows = await prisma.jobApplication.findMany({
    where: { jobId: { in: jobs.map((job) => job.id) } },
    orderBy: { createdAt: "desc" },
    include: {
      user: { select: { name: true, email: true } },
      profile: { select: { curricoURL: true, phone: true, whatsapp: true, email: true } },
    },
  });
  const byJob = new Map<string, typeof rows>();
  for (const row of rows) {
    const list = byJob.get(row.jobId) ?? [];
    list.push(row);
    byJob.set(row.jobId, list);
  }

  return {
    jobs: jobs.map((job) => {
      const applications = byJob.get(job.id) ?? [];
      const jobCountry = job.countryCode || "BR";
      const jobWhatsapp = digitsOnly(job.applicationWhatsapp);
      const publicationDate = formatPublicationDate(job.publicationDate);
      const salaryLabel = publicSalaryLabel(job);
      const applicationWhatsapp = jobWhatsapp ? formatWhatsappDisplay(jobWhatsapp, jobCountry) : null;
      const legacy = job.id === MANUAL_APPLICATION_JOB_ID;
      const deadline = datedLine(job.applicationInstructions)
        || datedLine(job.observations)
        || datedLine(job.description)
        || (legacy ? MANUAL_APPLICATION_DEADLINE : null);
      const careOf = job.manualCareOf?.trim() || (legacy ? MANUAL_APPLICATION_CARE_OF : null);
      const subject = job.manualSubject?.trim() || (legacy ? MANUAL_APPLICATION_EMAIL_SUBJECT : "Candidatura");
      const description = job.description.trim();
      const deliveryText = manualJobDeliveryText({
        careOf: careOf || "não informado",
        subject,
        applicationEmail: job.applicationEmail,
        applicationWhatsapp,
        deadline,
      });
      return {
        id: job.id,
        title: job.title,
        companyName: job.companyName,
        workplace: job.workplace,
        publicationDate,
        salaryLabel,
        applicationEmail: job.applicationEmail,
        applicationWhatsapp,
        applicationWhatsappHref: whatsappHref(jobWhatsapp, jobCountry),
        careOf,
        subject,
        deadline,
        description,
        deliveryText,
        shareUrl: publicJobUrl(job.id),
        shareText: manualJobShareText({
          id: job.id,
          title: job.title,
          companyName: job.companyName,
          workplace: job.workplace,
          salaryLabel,
          description,
        }),
        applicationCount: applications.length,
        applications: applications.map((row) => {
          const whatsapp = candidateWhatsapp(row.profile?.whatsapp, row.profile?.phone);
          return {
            id: row.id,
            name: row.user.name,
            email: row.user.email || row.profile?.email || null,
            whatsapp: whatsapp ? formatWhatsappDisplay(whatsapp, jobCountry) : null,
            whatsappHref: whatsapp ? whatsappHref(whatsapp, jobCountry) : null,
            resumeLabel: savedResumeLabel(storedResumePath(row.profile?.curricoURL), row.user.email),
          };
        }),
      };
    }),
  };
}

export async function createManualAdminJob(createdByUserId: string, input: unknown): Promise<{ id: string }> {
  await ensureJobApplicationWhatsappColumn();
  await ensureManualApplicationColumns();
  const data = parseManualJobDraft(input);
  const created = await prisma.jobPosting.create({
    data: {
      title: data.title,
      companyName: data.companyName,
      confidential: false,
      publicationDate: data.publicationDate,
      salaryCents: data.salaryCents,
      salaryNegotiable: data.salaryNegotiable,
      currency: data.currency,
      countryCode: data.countryCode,
      locale: data.locale,
      timeZone: data.timeZone,
      workplace: data.workplace,
      description: data.description,
      observations: data.deadline
        ? `Candidaturas abertas até ${data.deadline}, conforme o anúncio.`
        : null,
      applicationMode: "INTERNAL",
      applicationEmail: data.applicationEmail,
      applicationWhatsapp: data.applicationWhatsapp,
      manualApplication: true,
      manualCareOf: data.careOf,
      manualSubject: data.subject,
      status: "PUBLISHED",
      origin: "ADMIN",
      publishedAt: new Date(),
      createdByUserId,
    },
    select: { id: true },
  });
  return { id: created.id };
}

export async function listJobApplicationsForCompany(
  jobId: string,
  companyOwnerUserId: string,
): Promise<ApplicationView[]> {
  await ensureJobApplicationWhatsappColumn();
  const id = assertJobId(jobId);
  const job = await prisma.jobPosting.findUnique({
    where: { id },
    select: { id: true, companyUserId: true },
  });
  if (!job || !companyCanReadJobApplications(job, companyOwnerUserId)) {
    throw new JobPostingError("Você não pode consultar as candidaturas desta vaga.", 403);
  }
  return listJobApplicationsForAdmin(id);
}

export async function listOwnJobApplications(email: string): Promise<OwnJobApplicationView[]> {
  await ensureJobApplicationWhatsappColumn();
  const user = await prisma.user.findUnique({
    where: { email },
    select: {
      id: true,
      role: true,
      professional: { select: { id: true } },
      company: { select: { id: true } },
    },
  });
  if (!user) {
    throw new JobPostingError("Entre com uma conta de profissional para ver suas candidaturas.", 401);
  }
  if (!isProfessionalAccount({
    role: user.role,
    hasProfessional: Boolean(user.professional),
    hasCompany: Boolean(user.company),
  })) {
    throw new JobPostingError("Acesso restrito a profissionais.", 403);
  }

  const rows = await prisma.jobApplication.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    include: {
      job: {
        select: {
          id: true,
          title: true,
          companyName: true,
          confidential: true,
          status: true,
          workplace: true,
          contractType: true,
          contractTypeOther: true,
          workMode: true,
          salaryCents: true,
          salaryNegotiable: true,
          currency: true,
        },
      },
    },
  });

  return rows.map((row) => ({
    id: row.id,
    jobId: row.job.id,
    stage: row.stage,
    stageLabel: applicationStageLabel(row.stage),
    appliedAt: row.createdAt.toISOString(),
    title: row.job.title,
    companyLabel: publicCompanyLabel(row.job),
    status: row.job.status,
    statusLabel: jobStatusLabel(row.job.status),
    workplace: row.job.workplace?.trim() ? row.job.workplace.trim() : null,
    contractLabel: contractLabel(row.job.contractType, row.job.contractTypeOther),
    workModeLabel: workModeLabel(row.job.workMode),
    salaryLabel: publicSalaryLabel(row.job),
    open: row.job.status === "PUBLISHED",
  }));
}

export type OwnApplicationState = {
  authenticated: boolean;
  applied: boolean;
  appliedAt: string | null;
  canApply: boolean;
  blockReason: string | null;
  plan: ProfessionalPlan | null;
  applicationMode: ApplicationMode;
  delivery: ApplyDelivery;
  contact: ApplicantContact | null;
  hasResume: boolean;
  resumeName: string | null;
  registrationReady: boolean;
  manual: boolean;
};

function applicationDisclosure(
  audience: "anonymous" | "company" | "professional",
  plan: ProfessionalPlan | null,
  job: {
    applicationMode: string;
    applicationEmail: string | null;
    applicationWhatsapp: string | null;
    externalApplyUrl: string | null;
  },
  resumeName: string | null,
): Pick<OwnApplicationState, "plan" | "applicationMode" | "delivery" | "contact" | "hasResume" | "resumeName"> {
  const mode = normalizeApplicationMode(job.applicationMode);
  const disclosed = discloseApplicationContact({
    audience,
    plan,
    mode,
    email: job.applicationEmail,
    whatsapp: job.applicationWhatsapp,
    url: job.externalApplyUrl,
  });
  return {
    plan,
    applicationMode: mode,
    delivery: disclosed.delivery,
    contact: disclosed.contact,
    hasResume: Boolean(resumeName),
    resumeName,
  };
}

export async function getOwnApplicationState(
  jobId: string,
  email: string | null,
  options?: { verifyResume?: boolean },
): Promise<OwnApplicationState> {
  await ensureJobApplicationWhatsappColumn();
  await ensureManualApplicationColumns();
  const id = assertJobId(jobId);
  const open = await prisma.jobPosting.findFirst({
    where: { id, status: "PUBLISHED" },
    select: {
      id: true,
      applicationMode: true,
      applicationEmail: true,
      applicationWhatsapp: true,
      externalApplyUrl: true,
      manualApplication: true,
    },
  });
  if (!open) throw new JobPostingError("Vaga não encontrada.", 404);

  const manual = isManualApplicationJob(open);
  const hidden = applicationDisclosure("anonymous", null, open, null);

  if (!email) {
    return {
      authenticated: false,
      applied: false,
      appliedAt: null,
      canApply: true,
      blockReason: null,
      registrationReady: false,
      manual,
      ...hidden,
    };
  }

  const user = await prisma.user.findUnique({
    where: { email },
    select: {
      id: true,
      role: true,
      professional: { select: { id: true } },
      company: { select: { id: true } },
      profile: {
        select: { id: true, curricoURL: true, cpf: true, profileCompletion: true, formDataJSON: true },
      },
    },
  });

  if (!user) {
    return {
      authenticated: false,
      applied: false,
      appliedAt: null,
      canApply: true,
      blockReason: null,
      registrationReady: false,
      manual,
      ...hidden,
    };
  }

  if (!isProfessionalAccount({
    role: user.role,
    hasProfessional: Boolean(user.professional),
    hasCompany: Boolean(user.company),
  })) {
    return {
      authenticated: true,
      applied: false,
      appliedAt: null,
      canApply: false,
      blockReason: "A candidatura é feita com uma conta de profissional.",
      registrationReady: false,
      manual,
      ...applicationDisclosure("company", null, open, null),
    };
  }

  const registrationReady = !manual || isProfessionalRegistrationComplete(user.profile);

  const tier = await getProfessionalPlanTier(user.id);
  const plan: ProfessionalPlan = tier === "PREMIUM" ? "PREMIUM" : "FREE";
  const storedResume = user.profile?.curricoURL || "";
  const resumePath = storedResume.includes("://")
    ? extractStoragePath(storedResume) || storedResume
    : storedResume;
  let resumeName = savedResumeLabel(resumePath, email);
  if (options?.verifyResume && resumeName) {
    try {
      await loadOwnedResume(email, resumePath);
    } catch {
      console.error("[candidatura] currículo salvo não pôde ser confirmado");
      resumeName = null;
    }
  }
  const disclosure = applicationDisclosure("professional", plan, open, resumeName);
  const mode = disclosure.applicationMode;

  const existing = await prisma.jobApplication.findUnique({
    where: { jobId_userId: { jobId: id, userId: user.id } },
    select: { createdAt: true, emailStatus: true },
  });

  const emailSent = existing?.emailStatus === "SENT";
  const emailPending = existing?.emailStatus === "PENDING";

  if (emailPending && mode === "EMAIL") {
    return {
      authenticated: true,
      applied: false,
      appliedAt: null,
      canApply: false,
      blockReason: "O envio desta candidatura já está em andamento.",
      registrationReady,
      manual,
      ...disclosure,
    };
  }

  if ((mode === "INTERNAL" && existing) || emailSent) {
    return {
      authenticated: true,
      applied: true,
      appliedAt: existing ? existing.createdAt.toISOString() : null,
      canApply: false,
      blockReason: null,
      registrationReady,
      manual,
      ...disclosure,
      contact: null,
    };
  }

  return {
    authenticated: true,
    applied: false,
    appliedAt: null,
    canApply: true,
    blockReason: null,
    registrationReady,
    manual,
    ...disclosure,
  };
}

const EMAIL_CLAIM_MS = 2 * 60 * 1000;

async function claimEmailApplication(
  jobId: string,
  userId: string,
  profileId: string | null,
): Promise<"send" | "already" | "busy"> {
  const existing = await prisma.jobApplication.findUnique({
    where: { jobId_userId: { jobId, userId } },
    select: { id: true, emailStatus: true, emailAttemptAt: true },
  });

  if (existing?.emailStatus === "SENT") {
    return "already";
  }

  const now = new Date();
  const staleBefore = new Date(now.getTime() - EMAIL_CLAIM_MS);

  if (existing && existing.emailStatus == null) {
    const claimed = await prisma.jobApplication.updateMany({
      where: { id: existing.id, emailStatus: null },
      data: { emailStatus: "PENDING", emailAttemptAt: now, profileId },
    });
    return claimed.count === 1 ? "send" : "busy";
  }

  if (!existing) {
    try {
      await prisma.jobApplication.create({
        data: {
          jobId,
          userId,
          profileId,
          emailStatus: "PENDING",
          emailAttemptAt: now,
        },
      });
      return "send";
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        return "busy";
      }
      throw error;
    }
  }

  if (existing.emailStatus === "FAILED") {
    const claimed = await prisma.jobApplication.updateMany({
      where: { id: existing.id, emailStatus: "FAILED" },
      data: { emailStatus: "PENDING", emailAttemptAt: now, profileId },
    });
    return claimed.count === 1 ? "send" : "busy";
  }

  const pendingIsStale = existing.emailStatus === "PENDING"
    && (!existing.emailAttemptAt || existing.emailAttemptAt < staleBefore);
  if (!pendingIsStale) return "busy";

  const claimed = await prisma.jobApplication.updateMany({
    where: {
      id: existing.id,
      emailStatus: "PENDING",
      OR: [{ emailAttemptAt: null }, { emailAttemptAt: { lt: staleBefore } }],
    },
    data: { emailStatus: "PENDING", emailAttemptAt: now, profileId },
  });
  return claimed.count === 1 ? "send" : "busy";
}

export async function registerJobApplication(jobId: string, email: string) {
  await ensureJobApplicationWhatsappColumn();
  await ensureManualApplicationColumns();
  const id = assertJobId(jobId);
  const user = await prisma.user.findUnique({
    where: { email },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      professional: { select: { id: true } },
      company: { select: { id: true } },
      profile: {
        select: { id: true, curricoURL: true, cpf: true, profileCompletion: true, formDataJSON: true },
      },
    },
  });

  if (!user) {
    throw new JobPostingError("Entre com uma conta de profissional para se candidatar.", 401);
  }

  if (!isProfessionalAccount({
    role: user.role,
    hasProfessional: Boolean(user.professional),
    hasCompany: Boolean(user.company),
  })) {
    throw new JobPostingError("A candidatura é feita com uma conta de profissional.", 403);
  }

  const job = await prisma.jobPosting.findFirst({
    where: { id, status: "PUBLISHED" },
    select: {
      id: true,
      title: true,
      applicationMode: true,
      applicationEmail: true,
      manualApplication: true,
      locale: true,
      countryCode: true,
    },
  });
  if (!job) {
    throw new JobPostingError("Esta vaga não está aberta para candidatura.", 404);
  }

  const mode = normalizeApplicationMode(job.applicationMode);
  const plan: ProfessionalPlan = mode === "EMAIL" && (await getProfessionalPlanTier(user.id)) === "PREMIUM"
    ? "PREMIUM"
    : "FREE";

  const manualMessage = isManualApplicationJob(job) ? MANUAL_APPLICATION_MESSAGE : null;
  if (manualMessage) {
    if (!user.profile || !isProfessionalRegistrationComplete(user.profile)) {
      throw new JobPostingError(MANUAL_APPLICATION_REGISTRATION_MESSAGE, 403, "REGISTRATION_REQUIRED");
    }
    try {
      const resume = await loadOwnedResume(user.email, user.profile.curricoURL);
      if (resume.format !== "pdf") {
        throw new JobPostingError(MANUAL_APPLICATION_RESUME_MESSAGE, 400, "RESUME_REQUIRED");
      }
    } catch (error) {
      if (error instanceof JobPostingError && error.code === "RESUME_REQUIRED") {
        throw new JobPostingError(MANUAL_APPLICATION_RESUME_MESSAGE, 400, "RESUME_REQUIRED");
      }
      throw error;
    }
  }
  if (!manualMessage && (mode === "WHATSAPP" || mode === "EXTERNAL" || (mode === "EMAIL" && plan !== "PREMIUM"))) {
    assertServerDelivery({ mode, plan, hasValidResume: false });
  }

  if (mode === "EMAIL" && !manualMessage) {
    if (!job.applicationEmail) {
      throw new JobPostingError("Esta vaga não tem e-mail para receber candidaturas.", 400);
    }

    const resume = await loadOwnedResume(user.email, user.profile?.curricoURL);
    const claim = await claimEmailApplication(id, user.id, user.profile?.id ?? null);
    if (claim === "already") {
      throw new JobPostingError("Você já enviou sua candidatura para esta vaga.", 409, "ALREADY_APPLIED");
    }
    if (claim === "busy") {
      throw new JobPostingError("O envio desta candidatura já está em andamento.", 409, "EMAIL_BUSY");
    }

    const sent = await sendJobApplicationEmail({
      to: job.applicationEmail,
      jobTitle: job.title,
      professionalName: user.name,
      professionalEmail: user.email,
      resume: resume.bytes,
      resumeFormat: resume.format,
      locale: job.locale || "pt-BR",
    });
    if (!sent.ok) {
      await prisma.jobApplication.updateMany({
        where: { jobId: id, userId: user.id, emailStatus: "PENDING" },
        data: { emailStatus: "FAILED" },
      });
      throw new JobPostingError(sent.error, 502);
    }

    await prisma.jobApplication.updateMany({
      where: { jobId: id, userId: user.id },
      data: { emailStatus: "SENT", profileId: user.profile?.id ?? null },
    });

    const saved = await prisma.jobApplication.findUnique({
      where: { jobId_userId: { jobId: id, userId: user.id } },
      select: { id: true, jobId: true, userId: true, profileId: true, createdAt: true, emailStatus: true },
    });
    if (!saved || saved.userId !== user.id || saved.jobId !== id || saved.emailStatus !== "SENT") {
      throw new JobPostingError("A candidatura não foi confirmada no banco de dados.", 500);
    }
    return {
      id: saved.id,
      jobId: saved.jobId,
      userId: saved.userId,
      profileId: saved.profileId,
      createdAt: saved.createdAt.toISOString(),
      message: APPLICATION_EMAIL_SUCCESS,
    };
  }

  try {
    const created = await prisma.jobApplication.create({
      data: {
        jobId: id,
        userId: user.id,
        profileId: user.profile?.id ?? null,
      },
    });

    const saved = await prisma.jobApplication.findUnique({
      where: { id: created.id },
      select: { id: true, jobId: true, userId: true, profileId: true, createdAt: true },
    });
    if (!saved || saved.userId !== user.id || saved.jobId !== id) {
      throw new JobPostingError("A candidatura não foi confirmada no banco de dados.", 500);
    }

    return {
      id: saved.id,
      jobId: saved.jobId,
      userId: saved.userId,
      profileId: saved.profileId,
      createdAt: saved.createdAt.toISOString(),
      message: manualMessage ?? "Candidatura registrada.",
    };
  } catch (error) {
    if (error instanceof JobPostingError) throw error;
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      throw new JobPostingError("Você já registrou candidatura nesta vaga.", 409);
    }
    throw error;
  }
}
