import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import LogoRecruta from "@/app/components/LogoRecruta";
import { JobPostingError } from "@/lib/jobs/job-posting";
import { getPublicJobView } from "@/lib/jobs/job-posting-db";
import { jobShareMessage, jobSocialMetadata, publicJobUrl } from "@/lib/jobs/public-job-link";
import { jobApplicationDeadline, textWithoutJobSource } from "@/lib/jobs/public-job-display";
import { breadcrumbJsonLd } from "@/lib/seo/job-breadcrumb-jsonld";
import { jobPostingJsonLdString } from "@/lib/seo/job-posting-jsonld";
import { languageAlternatesRelative } from "@/lib/seo/language-alternates";
import { activeBrandName } from "@/lib/site/brand";
import JobApplyButton from "../JobApplyButton";
import JobBackButton from "../JobBackButton";
import JobFavoriteButton from "@/components/jobs/JobFavoriteButton";
import JobPanelLink from "../JobPanelLink";
import JobShareButton from "../JobShareButton";
import JobText from "../JobText";
import "@/lib/i18n/active-locale.server";
import { bindLocale } from "@/lib/i18n/active-locale";
import { resolveInterfaceLocale } from "@/lib/i18n/resolve-interface-locale";
import { t } from "@/lib/i18n/translate";
import type { MessageKey } from "@/lib/i18n/messages/pt-BR";
import styles from "../vagas.module.css";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ candidatar?: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  try {
    const locale = await resolveInterfaceLocale();
    const { id } = await params;
    const view = await getPublicJobView(id);
    if (!view) {
      return {
        title: t("surface.jobs.title", locale),
        robots: { index: false, follow: false },
      };
    }
    if (view.availability === "unavailable") {
      return {
        title: view.title,
        description: t("surface.jobs.unavailable", locale),
        robots: { index: false, follow: false },
      };
    }
    const social = jobSocialMetadata(view.job);
    const path = `/vagas/${view.job.id}`;
    const absolute = publicJobUrl(view.job.id);
    const jobLocale = (view.job.locale || "pt-BR").replace("-", "_");
    return {
      title: social.title,
      description: social.description,
      alternates: {
        canonical: absolute,
        languages: languageAlternatesRelative(path),
      },
      openGraph: {
        type: "website",
        url: absolute,
        title: social.title,
        description: social.description,
        siteName: activeBrandName(),
        locale: jobLocale,
      },
      twitter: {
        card: "summary_large_image",
        title: social.title,
        description: social.description,
      },
      robots: { index: true, follow: true },
    };
  } catch {
    return { title: "Vaga", robots: { index: false, follow: false } };
  }
}

function Fact({ label, value }: { label: string; value: string | null }) {
  if (!value) return null;
  return (
    <div className={styles.fact}>
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

export default async function VagaPage({ params, searchParams }: Props) {
  const locale = await resolveInterfaceLocale();
  bindLocale(locale);
  const text = (key: MessageKey) => t(key, locale);
  const { id } = await params;
  const query = await searchParams;

  let view: Awaited<ReturnType<typeof getPublicJobView>> = null;
  try {
    view = await getPublicJobView(id);
  } catch (error) {
    if (error instanceof JobPostingError && error.status === 404) {
      notFound();
    }
    throw error;
  }

  if (!view) notFound();

  const jobPostingLd =
    view.availability === "open"
      ? jobPostingJsonLdString({
          id: view.job.id,
          title: view.job.title,
          description: view.job.description,
          companyLabel: view.job.companyLabel,
          publicationDateIso: view.job.publicationDateIso,
          workplace: view.job.workplace,
          countryCode: view.job.countryCode,
          currency: view.job.currency,
          salaryCents: view.job.salaryCents,
          salaryNegotiable: view.job.salaryNegotiable,
          contractType: view.job.contractType,
          workMode: view.job.workMode,
          applicationInstructions: view.job.applicationInstructions,
          observations: view.job.observations,
          locale: view.job.locale,
        })
      : null;

  return (
    <main className={styles.page}>
      <div className={styles.top}>
        <Link href="/" className={styles.brandLink} aria-label={text("surface.jobs.home")}>
          <LogoRecruta size="sm" as="div" />
        </Link>
        <div className={styles.topActions}>
          <JobBackButton />
          <JobPanelLink />
          <Link href="/vagas" className={styles.backLink}>
            {text("surface.jobs.allJobs")}
          </Link>
        </div>
      </div>

      {view.availability === "unavailable" ? (
        <article className={styles.article}>
          <h1 className={styles.title}>{view.title}</h1>
          <p className={styles.error}>{text("surface.jobs.unavailable")}</p>
        </article>
      ) : (
        <article className={styles.article}>
          {jobPostingLd ? (
            <script
              type="application/ld+json"
              dangerouslySetInnerHTML={{ __html: jobPostingLd }}
            />
          ) : null}
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{
              __html: breadcrumbJsonLd(
                view.job,
                text("surface.jobs.title"),
                text("surface.jobs.home"),
              ),
            }}
          />
          <nav className={styles.breadcrumb} aria-label={text("surface.jobs.breadcrumb")}>
            <Link href="/">{text("surface.jobs.home")}</Link>
            <span aria-hidden> / </span>
            <Link href="/vagas">{text("surface.jobs.allJobs")}</Link>
          </nav>
          <p className={styles.company}>{view.job.companyLabel}</p>
          <div className={styles.titleRow}>
            <h1 className={styles.title}>{view.job.title}</h1>
            <div className={styles.titleTools}>
              <JobFavoriteButton jobId={view.job.id} retorno={`/vagas/${view.job.id}`} carregar />
              <JobShareButton jobId={view.job.id} shareText={jobShareMessage(view.job)} />
            </div>
          </div>
          <div className={styles.facts}>
            <Fact label={text("surface.jobs.publishedOn")} value={view.job.publicationDate} />
            <Fact label={text("surface.jobs.salary")} value={view.job.salaryLabel} />
            <Fact label={text("surface.jobs.currency")} value={view.job.currency} />
            <Fact label={text("surface.jobs.country")} value={view.job.countryCode} />
            <Fact label={text("surface.jobs.contract")} value={view.job.contractLabel} />
            <Fact label={text("surface.jobs.mode")} value={view.job.workModeLabel} />
            <Fact label={text("surface.jobs.workplace")} value={view.job.workplace} />
            <Fact
              label={text("surface.jobs.applyUntil")}
              value={jobApplicationDeadline(view.job) ? `${text("surface.jobs.until")} ${jobApplicationDeadline(view.job)}` : null}
            />
          </div>

          <section className={styles.section}>
            <h2>{text("surface.jobs.descriptionHeading")}</h2>
            <JobText text={view.job.description} />
          </section>

          {textWithoutJobSource(view.job.observations) ? (
            <section className={styles.section}>
              <h2>{text("surface.jobs.notes")}</h2>
              <JobText text={textWithoutJobSource(view.job.observations) ?? ""} />
            </section>
          ) : null}

          <JobApplyButton
            jobId={view.job.id}
            mode={view.job.applicationMode}
            externalApplyUrl={view.job.applicationMode === "EXTERNAL" ? view.job.externalApplyUrl : null}
            autoOpen={query.candidatar === "1"}
            howToApply={view.job.applicationInstructions}
          />
        </article>
      )}
    </main>
  );
}
