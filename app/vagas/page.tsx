import Link from "next/link";
import type { Metadata } from "next";
import LogoRecruta from "@/app/components/LogoRecruta";
import { countPublicJobs, listPublishedJobTitles, searchPublicJobs } from "@/lib/jobs/job-posting-db";
import { CONTRACT_TYPES, WORK_MODES } from "@/lib/jobs/job-posting";
import { parseJobSearch } from "@/lib/jobs/job-search";
import { SEGMENTOS_INDUSTRIA } from "@/lib/jobs/job-segment-match";
import { paginasDaBarra } from "@/lib/jobs/paginate-list";
import { jobApplicationDeadline } from "@/lib/jobs/public-job-display";
import {
  FAIXAS_SALARIO_VAGA,
  MOEDAS_FILTRO_VAGA,
  VAGAS_POR_PAGINA_PUBLICA,
  achatarSearchParams,
  aplicarFaixaSalarial,
  hrefListaVagas,
  temFiltroDeVaga,
} from "@/lib/jobs/public-vagas-filtros";
import { caminhoDeVolta, hrefComVolta } from "@/lib/jobs/job-return-path";
import "@/lib/i18n/active-locale.server";
import { bindLocale } from "@/lib/i18n/active-locale";
import { rotuloOpcao } from "@/lib/i18n/option-label";
import { resolveInterfaceLocale } from "@/lib/i18n/resolve-interface-locale";
import { t } from "@/lib/i18n/translate";
import type { MessageKey } from "@/lib/i18n/messages/pt-BR";
import { absoluteSiteUrl, languageAlternatesRelative } from "@/lib/seo/language-alternates";
import { activeBrandName } from "@/lib/site/brand";
import VagasLocationFilters from "./VagasLocationFilters";
import styles from "./vagas.module.css";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await resolveInterfaceLocale();
  return {
    title: t("surface.jobs.title", locale),
    description: t("surface.jobs.description", locale),
    alternates: {
      canonical: "/vagas",
      languages: languageAlternatesRelative("/vagas"),
    },
    openGraph: {
      type: "website",
      url: absoluteSiteUrl("/vagas"),
      title: t("surface.jobs.title", locale),
      description: t("surface.jobs.description", locale),
      siteName: activeBrandName(),
    },
    robots: { index: true, follow: true },
  };
}

const CONTRATO: Record<string, MessageKey> = {
  CLT: "surface.jobs.clt",
  PJ: "surface.jobs.pj",
  ESTAGIO: "surface.jobs.intern",
  TEMPORARIO: "surface.jobs.temporary",
  APRENDIZ: "surface.jobs.apprentice",
  FREELANCER: "surface.jobs.freelancer",
  OUTRO: "surface.jobs.other",
};

const MODALIDADE: Record<string, MessageKey> = {
  HOME_OFFICE: "surface.jobs.remote",
  PRESENCIAL: "surface.jobs.onSite",
  HIBRIDO: "surface.jobs.hybrid",
};

const FAIXA: Record<string, MessageKey> = {
  "1000-2000": "surface.jobs.salary1000",
  "2000-3000": "surface.jobs.salary2000",
  "3000-4000": "surface.jobs.salary3000",
  "4000-5000": "surface.jobs.salary4000",
  "acima-5000": "surface.jobs.salaryAbove",
  combinar: "surface.jobs.salaryAgree",
};

function valor(params: Record<string, string | undefined>, key: string): string {
  return params[key] || "";
}

export default async function VagasPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const locale = await resolveInterfaceLocale();
  bindLocale(locale);
  const text = (key: MessageKey) => t(key, locale);
  const params = achatarSearchParams(await searchParams);
  const filters = parseJobSearch(aplicarFaixaSalarial(params));
  let total = 0;
  let jobs: Awaited<ReturnType<typeof searchPublicJobs>> = [];
  let titles: string[] = [];
  let error = "";

  try {
    titles = await listPublishedJobTitles();
  } catch (titlesError) {
    console.error("Erro ao carregar títulos para filtro de cargo:", titlesError);
    titles = [];
  }

  try {
    total = await countPublicJobs(filters);
    const totalPaginas = Math.max(1, Math.ceil(total / VAGAS_POR_PAGINA_PUBLICA) || 1);
    const paginaPedida = Math.min(
      Math.max(1, Number(params.pagina) || 1),
      total === 0 ? 1 : totalPaginas,
    );
    jobs = await searchPublicJobs(filters, {
      skip: (paginaPedida - 1) * VAGAS_POR_PAGINA_PUBLICA,
      take: VAGAS_POR_PAGINA_PUBLICA,
    });
  } catch (loadError) {
    console.error("Erro ao listar vagas públicas:", loadError);
    error = text("surface.jobs.loadError");
  }

  const totalPaginas = Math.ceil(total / VAGAS_POR_PAGINA_PUBLICA);
  const paginaAtual =
    totalPaginas === 0 ? 1 : Math.min(Math.max(1, Number(params.pagina) || 1), totalPaginas);
  const lista = {
    itens: jobs,
    pagina: paginaAtual,
    totalPaginas,
  };
  const comFiltro = temFiltroDeVaga(params);
  const volta = caminhoDeVolta(params.voltar);
  const paisFiltro = valor(params, "pais");

  return (
    <main className={styles.page}>
      <div className={styles.top}>
        <Link href="/" className={styles.brandLink} aria-label={text("surface.jobs.home")}>
          <LogoRecruta size="sm" as="div" />
        </Link>
      </div>
      <h1 className={styles.heading}>{text("surface.jobs.title")}</h1>
      <p className={styles.lead}>{text("surface.jobs.lead")}</p>

      <form className={styles.filters} method="get" action="/vagas">
        <label className={styles.fieldWide}>
          {text("surface.jobs.keyword")}
          <input className={styles.control} name="q" defaultValue={valor(params, "q")} maxLength={80} placeholder={text("surface.jobs.keyword")} />
        </label>
        <label>
          {text("surface.jobs.role")}
          <input
            className={styles.control}
            name="cargo"
            list="vagas-cargos"
            defaultValue={valor(params, "cargo")}
            maxLength={160}
            placeholder={text("surface.jobs.rolePlaceholder")}
            autoComplete="off"
          />
          <datalist id="vagas-cargos">
            {titles.map((title) => (
              <option key={title} value={title} />
            ))}
          </datalist>
        </label>
        <label>
          {text("surface.jobs.segment")}
          <select className={styles.control} name="segmento" defaultValue={valor(params, "segmento")}>
            <option value="">{text("surface.jobs.allSegments")}</option>
            {SEGMENTOS_INDUSTRIA.map((segmento) => (
              <option key={segmento} value={segmento}>{rotuloOpcao(segmento)}</option>
            ))}
          </select>
        </label>
        <VagasLocationFilters
          initialCountry={paisFiltro}
          initialState={valor(params, "estado")}
          initialCity={valor(params, "cidade")}
        />
        <label>
          {text("surface.jobs.currency")}
          <select className={styles.control} name="moeda" defaultValue={valor(params, "moeda")}>
            <option value="">{text("surface.jobs.allCurrencies")}</option>
            {MOEDAS_FILTRO_VAGA.map((moeda) => (
              <option key={moeda} value={moeda}>{moeda}</option>
            ))}
          </select>
        </label>
        <label>
          {text("surface.jobs.published")}
          <select className={styles.control} name="periodo" defaultValue={valor(params, "periodo")}>
            <option value="">{text("surface.jobs.anyDate")}</option>
            <option value="24h">{text("surface.jobs.last24")}</option>
            <option value="7">{text("surface.jobs.last7")}</option>
            <option value="15">{text("surface.jobs.last15")}</option>
            <option value="30">{text("surface.jobs.last30")}</option>
          </select>
        </label>
        <label>
          {text("surface.jobs.salary")}
          <select className={styles.control} name="faixa" defaultValue={valor(params, "faixa")}>
            <option value="">{text("surface.jobs.anySalary")}</option>
            {FAIXAS_SALARIO_VAGA.map((faixa) => (
              <option key={faixa.id} value={faixa.id}>{text(FAIXA[faixa.id] || "surface.jobs.anySalary")}</option>
            ))}
          </select>
        </label>
        <label>
          {text("surface.jobs.contract")}
          <select className={styles.control} name="contrato" defaultValue={valor(params, "contrato")}>
            <option value="">{text("surface.jobs.all")}</option>
            {CONTRACT_TYPES.map((option) => (
              <option key={option.value} value={option.value}>{text(CONTRATO[option.value])}</option>
            ))}
          </select>
        </label>
        <label>
          {text("surface.jobs.mode")}
          <select className={styles.control} name="modalidade" defaultValue={valor(params, "modalidade")}>
            <option value="">{text("surface.jobs.all")}</option>
            {WORK_MODES.map((option) => (
              <option key={option.value} value={option.value}>{text(MODALIDADE[option.value])}</option>
            ))}
          </select>
        </label>
        {volta ? <input type="hidden" name="voltar" value={volta} /> : null}
        <div className={styles.actions}>
          <button type="submit">{text("surface.jobs.search")}</button>
          {comFiltro ? <Link href={hrefComVolta("/vagas", volta)} className={styles.clearLink}>{text("surface.jobs.clear")}</Link> : null}
        </div>
      </form>

      {error ? <p className={styles.error}>{error}</p> : null}
      {!error && jobs.length === 0 ? (
        <p className={styles.empty}>
          {comFiltro ? text("surface.jobs.noneFiltered") : text("surface.jobs.none")}
        </p>
      ) : null}
      <div className={styles.list}>
        {lista.itens.map((job) => (
          <Link key={job.id} href={hrefComVolta(`/vagas/${job.id}`, volta)} className={styles.card}>
            <h2 className={styles.cardTitle}>{job.title}</h2>
            <ul className={styles.meta}>
              <li>{job.companyLabel}</li>
              {job.publicationDate ? <li>{job.publicationDate}</li> : null}
              {job.salaryLabel ? <li>{job.salaryLabel}</li> : null}
              {job.contractLabel ? <li>{job.contractLabel}</li> : null}
              {job.workModeLabel ? <li>{job.workModeLabel}</li> : null}
              {job.workplace ? <li>{job.workplace}</li> : null}
              {jobApplicationDeadline(job) ? <li>{text("surface.jobs.deadline")} {jobApplicationDeadline(job)}</li> : null}
            </ul>
          </Link>
        ))}
      </div>
      {!error && lista.totalPaginas > 1 ? (
        <nav className={styles.pager} aria-label={text("surface.jobs.pages")}>
          {lista.pagina > 1 ? (
            <Link href={hrefComVolta(hrefListaVagas(params, lista.pagina - 1), volta)}>{text("surface.jobs.prev")}</Link>
          ) : null}
          {paginasDaBarra(lista.pagina, lista.totalPaginas).map((numero) => (
            <Link
              key={numero}
              href={hrefComVolta(hrefListaVagas(params, numero), volta)}
              aria-current={numero === lista.pagina ? "page" : undefined}
            >
              {numero}
            </Link>
          ))}
          {lista.pagina < lista.totalPaginas ? (
            <Link href={hrefComVolta(hrefListaVagas(params, lista.pagina + 1), volta)}>{text("surface.jobs.next")}</Link>
          ) : null}
        </nav>
      ) : null}
    </main>
  );
}
