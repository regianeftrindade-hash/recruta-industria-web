"use client";
import { localizeServerText } from "@/lib/i18n/server-text";
import { exactUi } from "@/lib/i18n/exact-ui";

import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { t } from "@/lib/i18n/translate";
import { useRouter } from "next/navigation";
import {
  APPLICATION_STAGES,
  CONTRACT_TYPES,
  WORK_MODES,
  applicationStageLabel,
  salaryInputFromCents,
  type AdminJob,
  type ApplicationMode,
  type ApplicationStage,
} from "@/lib/jobs/job-posting";
import ApplicationModeFields from "@/components/jobs/ApplicationModeFields";
import { INSTAGRAM_SHARE_URL, facebookShareUrl, jobShareMessage, whatsAppShareUrl } from "@/lib/jobs/public-job-link";
import fields from "@/app/admin/vagas/vagas-admin.module.css";
import { caminhoDeVolta, hrefComVolta } from "@/lib/jobs/job-return-path";
import styles from "./company-vagas.module.css";
import { useCompanyDashboardDataOptional } from "@/components/company/CompanyDashboardDataContext";
import FotoPerfilAvatar from "@/components/shared/FotoPerfilAvatar";
import { COMPANY_VIEW_ONLY_NOTICE } from "@/lib/company/company-verification";
import {
  buildRegistrationRegion,
  registrationCountryChoices,
} from "@/lib/identity/registration-region";
import {
  jobCurrencyChoices,
  jobTimeZoneChoicesForCountry,
} from "@/lib/jobs/job-region";
import LocationFields from "@/components/geo/LocationFields";
import { composeWorkplace, parseWorkplace } from "@/lib/geo/workplace";

type Screen = "form" | "list" | "applications";

const FAIXAS_SALARIO: Array<{ id: string; label: string; minimo: string; negociavel: boolean }> = [
  { id: "1000-2000", label: "1.000,00 a 2.000,00", minimo: "1000", negociavel: false },
  { id: "2000-3000", label: "2.000,00 a 3.000,00", minimo: "2000", negociavel: false },
  { id: "3000-4000", label: "3.000,00 a 4.000,00", minimo: "3000", negociavel: false },
  { id: "4000-5000", label: "4.000,00 a 5.000,00", minimo: "4000", negociavel: false },
  { id: "acima-5000", label: "Acima de 5.000,00", minimo: "5000,01", negociavel: false },
  { id: "combinar", label: "A combinar", minimo: "", negociavel: true },
];

function reaisParaCentavos(value: string): number | null {
  const trimmed = value.trim().replace(/r\$/gi, "").replace(/\s/g, "");
  if (!trimmed) return null;
  const normalized = trimmed.includes(",")
    ? trimmed.replace(/\./g, "").replace(",", ".")
    : trimmed.replace(/\./g, "");
  const amount = Number(normalized);
  if (!Number.isFinite(amount) || amount <= 0) return null;
  return Math.round(amount * 100);
}

function faixaIdDoSalario(salary: string, negotiable: boolean): string {
  if (negotiable) return "combinar";
  const cents = reaisParaCentavos(salary);
  if (cents == null) return "";
  if (cents > 500000) return "acima-5000";
  const faixa = [...FAIXAS_SALARIO].reverse().find((item) => {
    const minimo = reaisParaCentavos(item.minimo);
    return minimo != null && cents >= minimo && item.id !== "acima-5000" && item.id !== "combinar";
  });
  return faixa?.id || "";
}

function salarioDaFaixa(id: string): { salary: string; salaryNegotiable: boolean } {
  const faixa = FAIXAS_SALARIO.find((item) => item.id === id);
  if (!faixa || faixa.negociavel) return { salary: "", salaryNegotiable: Boolean(faixa?.negociavel) };
  const cents = reaisParaCentavos(faixa.minimo);
  return { salary: cents == null ? "" : salaryInputFromCents(cents), salaryNegotiable: false };
}

function vagaCombinaFiltro(
  job: AdminJob,
  titulo: string,
  pais: string,
  estado: string,
  cidade: string,
): boolean {
  const tituloNorm = titulo.trim().toLocaleLowerCase("pt-BR");
  const cidadeNorm = cidade.trim().toLocaleLowerCase("pt-BR");
  if (tituloNorm && !job.title.toLocaleLowerCase("pt-BR").includes(tituloNorm)) return false;
  if (pais && (job.countryCode || "BR").toUpperCase() !== pais.toUpperCase()) return false;
  const local = parseWorkplace(job.workplace || "", job.countryCode || "BR");
  if (estado && local.stateCode !== estado) return false;
  if (cidadeNorm && !local.city.toLocaleLowerCase("pt-BR").includes(cidadeNorm)) return false;
  return true;
}

function ListaSuspensa({
  label,
  value,
  placeholder,
  options,
  vazio,
  onChange,
}: {
  label: string;
  value: string;
  placeholder: string;
  options: Array<{ id: string; label: string }>;
  vazio: string;
  onChange: (id: string) => void;
}) {
  const listId = useId();
  const rootRef = useRef<HTMLLabelElement>(null);
  const [aberto, setAberto] = useState(false);
  const [texto, setTexto] = useState("");
  const selecionada = options.find((item) => item.id === value);

  useEffect(() => {
    setTexto(selecionada?.label || "");
  }, [selecionada?.label]);

  useEffect(() => {
    if (!aberto) return;
    function fechar(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setAberto(false);
    }
    document.addEventListener("mousedown", fechar);
    return () => document.removeEventListener("mousedown", fechar);
  }, [aberto]);

  const filtradas = useMemo(() => {
    const consulta = texto.trim().toLocaleLowerCase("pt-BR");
    if (!consulta || consulta === (selecionada?.label || "").toLocaleLowerCase("pt-BR")) return options;
    return options.filter((item) => item.label.toLocaleLowerCase("pt-BR").includes(consulta));
  }, [options, selecionada?.label, texto]);

  return (
    <label className={fields.field} ref={rootRef}>
      {label}
      <span className={styles.combo}>
        <input
          className={styles.comboControl}
          value={texto}
          placeholder={placeholder}
          role="combobox"
          aria-expanded={aberto}
          aria-controls={listId}
          autoComplete="off"
          onFocus={() => setAberto(true)}
          onChange={(event) => {
            setTexto(event.target.value);
            setAberto(true);
            if (!event.target.value.trim()) onChange("");
          }}
        />
        <button
          type="button"
          className={styles.arrow}
          data-combo-arrow=""
          data-open={aberto ? "true" : "false"}
          aria-label={aberto ? "Fechar lista" : "Abrir lista"}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => setAberto((atual) => !atual)}
        >
          <svg width="12" height="8" viewBox="0 0 12 8" aria-hidden="true">
            <path d="M1 1.5 L6 6.5 L11 1.5" fill="none" stroke="#000" strokeWidth="1.6" />
          </svg>
        </button>
        {aberto ? (
          <ul id={listId} className={styles.menu} role="listbox">
            {filtradas.length === 0 ? (
              <li>{vazio}</li>
            ) : (
              filtradas.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={item.id === value}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => {
                      onChange(item.id);
                      setAberto(false);
                    }}
                  >
                    {item.label}
                  </button>
                </li>
              ))
            )}
          </ul>
        ) : null}
      </span>
    </label>
  );
}

type FormState = {
  companyName: string;
  confidential: boolean;
  publicationDate: string;
  title: string;
  salary: string;
  salaryNegotiable: boolean;
  currency: string;
  countryCode: string;
  locale: string;
  timeZone: string;
  contractType: string;
  contractTypeOther: string;
  workMode: string;
  workplace: string;
  description: string;
  observations: string;
  applicationMode: ApplicationMode;
  externalApplyUrl: string;
  applicationEmail: string;
  applicationWhatsapp: string;
};

type ApplicationRow = {
  id: string;
  name: string | null;
  email: string;
  profileId: string | null;
  profileTitle: string | null;
  stage: string;
  createdAt: string;
  avatar?: string | null;
  resumeLabel?: string | null;
};

const COMPANY_RETURN_KEY = "ri-company-vagas-return";

function emptyForm(companyName: string): FormState {
  const region = buildRegistrationRegion("BR");
  return {
    companyName,
    confidential: false,
    publicationDate: "",
    title: "",
    salary: "",
    salaryNegotiable: false,
    currency: region.currency,
    countryCode: region.countryCode,
    locale: region.locale,
    timeZone: region.timeZone,
    contractType: "",
    contractTypeOther: "",
    workMode: "",
    workplace: "",
    description: "",
    observations: "",
    applicationMode: "INTERNAL",
    externalApplyUrl: "",
    applicationEmail: "",
    applicationWhatsapp: "",
  };
}

function formFromJob(job: AdminJob): FormState {
  return {
    companyName: job.companyName,
    confidential: job.confidential,
    publicationDate: job.publicationDateInput,
    title: job.title,
    salary: job.salaryInput,
    salaryNegotiable: job.salaryNegotiable,
    currency: job.currency || "BRL",
    countryCode: job.countryCode || "BR",
    locale: job.locale || "pt-BR",
    timeZone: job.timeZone || "America/Sao_Paulo",
    contractType: job.contractType,
    contractTypeOther: job.contractTypeOther,
    workMode: job.workMode,
    workplace: job.workplace,
    description: job.description,
    observations: job.observations ?? "",
    applicationMode: job.applicationMode,
    externalApplyUrl: job.externalApplyUrl,
    applicationEmail: job.applicationEmail,
    applicationWhatsapp: job.applicationWhatsapp,
  };
}

function payloadFromJob(job: AdminJob, status: string) {
  return { ...formFromJob(job), salary: job.salaryNegotiable ? "" : job.salaryInput, status };
}

function statusLabel(status: string): string {
  if (status === "DRAFT") return exactUi("Rascunho");
  if (status === "PUBLISHED") return exactUi("Publicada");
  if (status === "UNPUBLISHED") return exactUi("Pausada");
  if (status === "CLOSED") return exactUi("Encerrada");
  return status;
}

function isStage(value: string): value is ApplicationStage {
  return APPLICATION_STAGES.some((item) => item.value === value);
}

export default function CompanyVagasPanel({
  apiBase = "/api/company/vagas",
  profilePath = (profileId: string) => `/company/professional/${encodeURIComponent(profileId)}`,
  returnKey = COMPANY_RETURN_KEY,
  showOrigin = false,
  voltarPublico,
}: {
  apiBase?: string;
  profilePath?: ((profileId: string) => string) | null;
  returnKey?: string;
  showOrigin?: boolean;
  voltarPublico?: string;
} = {}) {
  const router = useRouter();
  const voltaPainel = caminhoDeVolta(voltarPublico);
  const dash = useCompanyDashboardDataOptional();
  const publicacaoBloqueada = Boolean(dash?.planReady && !dash.canPublishAndSearch);
  const restored = useRef(false);
  const [companyName, setCompanyName] = useState("");
  const [jobs, setJobs] = useState<AdminJob[]>([]);
  const [filtroTitulo, setFiltroTitulo] = useState("");
  const [filtroPais, setFiltroPais] = useState("");
  const [filtroEstado, setFiltroEstado] = useState("");
  const [filtroCidade, setFiltroCidade] = useState("");
  const jobsVisiveis = useMemo(
    () => jobs.filter((job) => vagaCombinaFiltro(job, filtroTitulo, filtroPais, filtroEstado, filtroCidade)),
    [jobs, filtroTitulo, filtroPais, filtroEstado, filtroCidade],
  );
  const [screen, setScreen] = useState<Screen | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm(""));
  const [estado, setEstado] = useState("");
  const [cidade, setCidade] = useState("");
  const [faixaId, setFaixaId] = useState("");
  const [baseline, setBaseline] = useState("");
  const [applications, setApplications] = useState<ApplicationRow[]>([]);
  const [candidateQuery, setCandidateQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadingApplications, setLoadingApplications] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const selected = jobs.find((job) => job.id === selectedId) ?? null;
  const draftCount = jobs.filter((job) => job.status === "DRAFT").length;
  const dirty = screen === "form" && baseline !== "" && JSON.stringify(form) !== baseline;

  const rememberForm = useCallback((next: FormState) => {
    setForm(next);
    setBaseline(JSON.stringify(next));
    const local = parseWorkplace(next.workplace, next.countryCode || "BR");
    setEstado(local.stateCode);
    setCidade(local.city);
    setFaixaId(faixaIdDoSalario(next.salary, next.salaryNegotiable));
  }, []);

  const loadApplications = useCallback(async (jobId: string) => {
    setLoadingApplications(true);
    const response = await fetch(`${apiBase}/${jobId}/candidaturas`, { credentials: "include" });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(localizeServerText(data.error) || exactUi("Não foi possível carregar as candidaturas."));
    }
    setApplications(data.applications || []);
  }, [apiBase]);

  useEffect(() => {
    void fetch(apiBase, { credentials: "include" })
      .then(async (response) => {
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(localizeServerText(data.error) || exactUi("Não foi possível carregar as vagas."));
        const name = String(data.companyName || "");
        setCompanyName(name);
        setJobs(data.jobs || []);
        rememberForm(emptyForm(name));
      })
      .catch((loadError) => {
        setError(loadError instanceof Error ? loadError.message : exactUi("Não foi possível carregar as vagas."));
      })
      .finally(() => setLoading(false));
  }, [apiBase, rememberForm]);

  useEffect(() => {
    if (loading || restored.current) return;
    restored.current = true;
    let memory: { screen?: string; jobId?: string; query?: string } | null = null;
    try {
      const raw = sessionStorage.getItem(returnKey);
      if (raw) memory = JSON.parse(raw) as { screen?: string; jobId?: string; query?: string };
    } catch {
      memory = null;
    }
    sessionStorage.removeItem(returnKey);

    if (memory?.screen === "applications" && memory.jobId && jobs.some((job) => job.id === memory?.jobId)) {
      setSelectedId(memory.jobId);
      setCandidateQuery(memory.query || "");
      setScreen("applications");
      void loadApplications(memory.jobId).catch((loadError) => {
        setApplications([]);
        setError(loadError instanceof Error ? loadError.message : exactUi("Não foi possível carregar as candidaturas."));
      }).finally(() => setLoadingApplications(false));
      return;
    }
    setScreen("list");
  }, [jobs, loadApplications, loading, returnKey]);

  function confirmLeave(): boolean {
    if (!dirty) return true;
    return window.confirm(exactUi("Há alterações não salvas. Deseja sair sem salvar?"));
  }

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function openNew() {
    if (publicacaoBloqueada) return;
    if (!confirmLeave()) return;
    setSelectedId(null);
    rememberForm(emptyForm(companyName));
    setApplications([]);
    setMessage("");
    setError("");
    setScreen("form");
  }

  function openList() {
    if (!confirmLeave()) return;
    setMessage("");
    setError("");
    setScreen("list");
  }

  function editJob(job: AdminJob) {
    if (!confirmLeave()) return;
    setSelectedId(job.id);
    rememberForm(formFromJob(job));
    setMessage("");
    setError("");
    setScreen("form");
  }

  async function openApplications(job: AdminJob) {
    if (!confirmLeave()) return;
    setSelectedId(job.id);
    setScreen("applications");
    setMessage("");
    setError("");
    setApplications([]);
    try {
      await loadApplications(job.id);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : exactUi("Não foi possível carregar as candidaturas."));
    } finally {
      setLoadingApplications(false);
    }
  }

  function keptStatus(): string {
    if (selected?.status === "PUBLISHED" || selected?.status === "UNPUBLISHED" || selected?.status === "CLOSED") {
      return selected.status;
    }
    return "DRAFT";
  }

  async function save(status: string, nextScreen: Screen = "form") {
    if (busy) return;
    if (status === "PUBLISHED" && publicacaoBloqueada) {
      setError(COMPANY_VIEW_ONLY_NOTICE);
      return;
    }
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch(selectedId ? `${apiBase}/${selectedId}` : apiBase, {
        method: selectedId ? "PATCH" : "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          salary: form.salaryNegotiable ? "" : form.salary,
          status,
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.job) {
        setError(localizeServerText(data.error) || exactUi("Não foi possível salvar a vaga."));
        return;
      }
      const job = data.job as AdminJob;
      setJobs((current) => [job, ...current.filter((item) => item.id !== job.id)]);
      setSelectedId(job.id);
      rememberForm(formFromJob(job));
      setMessage(
        status === "PUBLISHED"
          ? exactUi("Vaga publicada.")
          : status === "DRAFT"
            ? exactUi("Rascunho salvo.")
            : exactUi("Vaga salva."),
      );
      if (nextScreen === "list") setScreen("list");
    } catch {
      setError(exactUi("Não foi possível salvar a vaga."));
    } finally {
      setBusy(false);
    }
  }

  async function changeStatus(job: AdminJob, status: string) {
    if (busy) return;
    if (status === "PUBLISHED" && publicacaoBloqueada) {
      setError(COMPANY_VIEW_ONLY_NOTICE);
      return;
    }
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch(`${apiBase}/${job.id}`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payloadFromJob(job, status)),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.job) {
        setError(localizeServerText(data.error) || exactUi("Não foi possível atualizar a vaga."));
        return;
      }
      const saved = data.job as AdminJob;
      setJobs((current) => current.map((item) => (item.id === saved.id ? saved : item)));
      setMessage(
        status === "PUBLISHED"
          ? exactUi("Vaga reativada.")
          : status === "UNPUBLISHED"
            ? exactUi("Vaga pausada.")
            : exactUi("Vaga encerrada."),
      );
    } catch {
      setError(exactUi("Não foi possível atualizar a vaga."));
    } finally {
      setBusy(false);
    }
  }

  async function removeJob(job: AdminJob) {
    if (busy) return;
    const confirmed = window.confirm(exactUi("Excluir esta vaga? Esta ação não pode ser desfeita."));
    if (!confirmed) return;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch(`${apiBase}/${job.id}`, {
        method: "DELETE",
        credentials: "include",
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(localizeServerText(data.error) || exactUi("Não foi possível excluir a vaga."));
        return;
      }
      setJobs((current) => current.filter((item) => item.id !== job.id));
      if (selectedId === job.id) setSelectedId(null);
      setMessage(exactUi("Vaga excluída."));
    } catch {
      setError(exactUi("Não foi possível excluir a vaga."));
    } finally {
      setBusy(false);
    }
  }

  async function removeApplication(application: ApplicationRow) {
    if (!selectedId || busy) return;
    const nome = application.name || "este candidato";
    if (!window.confirm(`Excluir a candidatura de ${nome}? Essa pessoa deixa de aparecer nesta vaga.`)) return;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch(`${apiBase}/${selectedId}/candidaturas/${application.id}`, {
        method: "DELETE",
        credentials: "include",
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(localizeServerText(data.error) || exactUi("Não foi possível excluir a candidatura."));
        return;
      }
      setApplications((current) => current.filter((item) => item.id !== application.id));
      setJobs((current) => current.map((job) => (
        job.id === selectedId
          ? { ...job, applicationCount: Math.max(0, job.applicationCount - 1) }
          : job
      )));
      setMessage(exactUi("Candidatura excluída."));
    } catch {
      setError(exactUi("Não foi possível excluir a candidatura."));
    } finally {
      setBusy(false);
    }
  }

  async function changeStage(application: ApplicationRow, stage: string) {
    if (!selectedId || busy) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`${apiBase}/${selectedId}/candidaturas/${application.id}`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stage }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || data.application?.stage !== stage) {
        setError(localizeServerText(data.error) || exactUi("Não foi possível atualizar a etapa."));
        return;
      }
      setApplications((current) => current.map((item) => (
        item.id === application.id ? { ...item, stage } : item
      )));
    } catch {
      setError(exactUi("Não foi possível atualizar a etapa."));
    } finally {
      setBusy(false);
    }
  }

  function openProfile(application: ApplicationRow) {
    if (!profilePath || !application.profileId || !selectedId) return;
    sessionStorage.setItem(returnKey, JSON.stringify({
      screen: "applications",
      jobId: selectedId,
      query: candidateQuery,
    }));
    router.push(profilePath(application.profileId));
  }

  const visibleApplications = applications.filter((application) => {
    const query = candidateQuery.trim().toLocaleLowerCase("pt-BR");
    if (!query) return true;
    return (application.name || "").toLocaleLowerCase("pt-BR").includes(query);
  });

  return (
    <section className={styles.page}>
      <div className={styles.header}>
        <h1 className={styles.title}>{t("internal.company.jobsTitle")}</h1>
        <p className={styles.subtitle}>{t("internal.company.jobsLead")}</p>
        <div className={styles.stats}>
          <div className={styles.stat}>
            <span>{t("internal.company.totalJobs")}</span>
            <strong>{jobs.length}</strong>
          </div>
          <div className={styles.stat}>
            <span>{t("internal.company.drafts")}</span>
            <strong>{draftCount}</strong>
          </div>
        </div>
        <div className={styles.tabs} role="tablist" aria-label={exactUi("Publicação de vagas")}>
          <button type="button" className={`${styles.tab} ${screen !== "form" ? styles.tabOn : ""}`} onClick={openList}>
            Vagas publicadas ({jobs.length})
          </button>
          <button
            type="button"
            className={`${styles.tab} ${screen === "form" ? styles.tabOn : ""}`}
            onClick={openNew}
            disabled={publicacaoBloqueada}
            title={publicacaoBloqueada ? COMPANY_VIEW_ONLY_NOTICE : undefined}
          >{exactUi("+ Nova vaga")}</button>
        </div>
        {error ? <p className={styles.bad} role="alert">{error}</p> : null}
        {message ? <p className={styles.ok} role="status">{message}</p> : null}
      </div>

      {loading || screen === null ? <p className={styles.cardText}>{t("internal.company.loadingJobs")}</p> : null}

      {screen === "form" ? (
        <form className={styles.card} onSubmit={(event) => event.preventDefault()}>
          <h2 className={styles.cardTitle}>{selected ? exactUi("Editar vaga") : exactUi("Cadastrar oportunidade")}</h2>
          <p className={styles.cardText}>
            {selected ? `${statusLabel(selected.status)}. O identificador desta vaga permanece o mesmo.` : exactUi("Preencha os dados para divulgar sua vaga.")}
          </p>
          <div className={styles.grid}>
            <label className={fields.field}>{exactUi("Nome da empresa")}<input value={form.companyName} onChange={(event) => update("companyName", event.target.value)} maxLength={160} />
            </label>
            <label className={fields.field}>{exactUi("Data da vaga")}<input type="date" value={form.publicationDate} onChange={(event) => update("publicationDate", event.target.value)} />
              <span className={fields.help}>{t("internal.company.publishDate")}</span>
            </label>
            <fieldset className={`${fields.field} ${styles.span}`}>
              <legend>{t("internal.company.howToPost")}</legend>
              <div className={fields.choices} role="radiogroup" aria-label="Como deseja divulgar esta vaga?">
                <button type="button" className={`${fields.choice} ${form.confidential ? "" : fields.choiceOn}`} aria-pressed={!form.confidential} onClick={() => update("confidential", false)}>{exactUi("Publicar com o nome da empresa")}</button>
                <button type="button" className={`${fields.choice} ${form.confidential ? fields.choiceOn : ""}`} aria-pressed={form.confidential} onClick={() => update("confidential", true)}>{exactUi("Publicar anonimamente")}</button>
              </div>
            </fieldset>
            <p className={`${fields.help} ${styles.span}`}>
              {form.confidential
                ? exactUi("Na página pública e no compartilhamento aparece somente “Empresa confidencial”. O nome real continua salvo aqui.")
                : exactUi("O nome da empresa aparece na página pública. E-mail, telefone e documentos não são divulgados.")}
            </p>
            <label className={fields.field}>{exactUi("Cargo")}<input value={form.title} onChange={(event) => update("title", event.target.value)} maxLength={160} placeholder={exactUi("Ex.: Operador CNC")} />
            </label>
            <label className={fields.field}>
              {t("surface.jobs.country")}
              <select
                value={form.countryCode}
                onChange={(event) => {
                  const code = event.target.value || "BR";
                  const region = buildRegistrationRegion(code);
                  setForm((current) => ({
                    ...current,
                    countryCode: code,
                    locale: region.locale,
                    currency: region.currency,
                    timeZone: region.timeZone,
                    workplace: code === "BR" ? current.workplace : current.workplace,
                  }));
                  if (code !== "BR") {
                    setEstado("");
                    setCidade("");
                  }
                }}
              >
                {registrationCountryChoices().map((pais) => (
                  <option key={pais.code} value={pais.code}>{pais.code} — {pais.name}</option>
                ))}
              </select>
            </label>
            <label className={fields.field}>
              {t("surface.jobs.currency")}
              <select value={form.currency} onChange={(event) => update("currency", event.target.value)}>
                {jobCurrencyChoices().map((moeda) => (
                  <option key={moeda} value={moeda}>{moeda}</option>
                ))}
              </select>
            </label>
            <label className={fields.field}>
              {t("surface.jobs.timeZone")}
              <select value={form.timeZone} onChange={(event) => update("timeZone", event.target.value)}>
                {jobTimeZoneChoicesForCountry(form.countryCode).map((zone) => (
                  <option key={zone} value={zone}>{zone}</option>
                ))}
              </select>
            </label>
            {form.countryCode === "BR" ? (
              <ListaSuspensa
                label="Salário"
                value={faixaId}
                placeholder={exactUi("Faixa")}
                options={FAIXAS_SALARIO.map((faixa) => ({ id: faixa.id, label: exactUi(faixa.label) }))}
                vazio={exactUi("Nenhuma faixa encontrada.")}
                onChange={(id) => {
                  setFaixaId(id);
                  const salario = salarioDaFaixa(id);
                  setForm((current) => ({ ...current, ...salario }));
                }}
              />
            ) : (
              <label className={fields.field}>
                {exactUi("Salário")}
                <input
                  value={form.salary}
                  onChange={(event) => {
                    setFaixaId("");
                    setForm((current) => ({
                      ...current,
                      salary: event.target.value,
                      salaryNegotiable: false,
                    }));
                  }}
                  placeholder={exactUi("Ex.: 3500.00")}
                />
                <label className={fields.help}>
                  <input
                    type="checkbox"
                    checked={form.salaryNegotiable}
                    onChange={(event) => {
                      setFaixaId(event.target.checked ? "combinar" : "");
                      setForm((current) => ({
                        ...current,
                        salaryNegotiable: event.target.checked,
                        salary: event.target.checked ? "" : current.salary,
                      }));
                    }}
                  />
                  {" "}
                  {exactUi("A combinar")}
                </label>
              </label>
            )}
            <div className={`${styles.span} ${styles.locationFields}`}>
              <LocationFields
                showCountry={false}
                labelClassName={fields.field}
                value={{
                  countryCode: form.countryCode || "BR",
                  stateCode: estado,
                  city: cidade,
                }}
                onChange={(next) => {
                  setEstado(next.stateCode);
                  setCidade(next.city);
                  setForm((current) => ({
                    ...current,
                    workplace: composeWorkplace({
                      countryCode: current.countryCode || "BR",
                      stateCode: next.stateCode,
                      city: next.city,
                    }),
                  }));
                }}
              />
            </div>
            <div className={styles.span}>
              <fieldset className={fields.field}>
                <legend>{t("internal.company.contractType")}</legend>
                <div className={fields.choices} role="radiogroup" aria-label="Tipo de contratação">
                  {CONTRACT_TYPES.map((option) => (
                    <button key={option.value} type="button" className={`${fields.choice} ${form.contractType === option.value ? fields.choiceOn : ""}`} aria-pressed={form.contractType === option.value} onClick={() => update("contractType", option.value)}>
                      {exactUi(option.label)}
                    </button>
                  ))}
                </div>
              </fieldset>
              {form.contractType === "OUTRO" ? (
                <label className={fields.field}>{exactUi("Qual tipo de contratação?")}<input value={form.contractTypeOther} onChange={(event) => update("contractTypeOther", event.target.value)} maxLength={80} />
                </label>
              ) : null}
              <fieldset className={fields.field}>
                <legend>{t("surface.jobs.mode")}</legend>
                <div className={fields.choices} role="radiogroup" aria-label={exactUi("Modalidade de trabalho")}>
                  {WORK_MODES.map((option) => (
                    <button key={option.value} type="button" className={`${fields.choice} ${form.workMode === option.value ? fields.choiceOn : ""}`} aria-pressed={form.workMode === option.value} onClick={() => update("workMode", option.value)}>
                      {exactUi(option.label)}
                    </button>
                  ))}
                </div>
              </fieldset>
              <label className={fields.field}>{exactUi("Descrição da vaga")}<textarea value={form.description} onChange={(event) => update("description", event.target.value)} maxLength={8000} />
              </label>
              <label className={fields.field}>{exactUi("Observações")}<textarea value={form.observations} onChange={(event) => update("observations", event.target.value)} maxLength={4000} placeholder={exactUi("Opcional.")} />
              </label>
              <ApplicationModeFields
                mode={form.applicationMode}
                url={form.externalApplyUrl}
                email={form.applicationEmail}
                whatsapp={form.applicationWhatsapp}
                onMode={(mode) => update("applicationMode", mode)}
                onUrl={(value) => update("externalApplyUrl", value)}
                onEmail={(value) => update("applicationEmail", value)}
                onWhatsapp={(value) => update("applicationWhatsapp", value)}
              />
            </div>
          </div>
          <div className={styles.actions}>
            {selected && selected.status !== "DRAFT" ? (
              <button type="button" className={styles.ghost} disabled={busy} onClick={() => void save(selected.status, "list")}>{exactUi("Salvar alterações")}</button>
            ) : (
              <button type="button" className={styles.ghost} disabled={busy} onClick={() => void save("DRAFT")}>{exactUi("Salvar rascunho")}</button>
            )}
            {selected?.status !== "PUBLISHED" ? (
              <button
                type="button"
                disabled={busy || publicacaoBloqueada}
                title={publicacaoBloqueada ? COMPANY_VIEW_ONLY_NOTICE : undefined}
                onClick={() => void save("PUBLISHED", "list")}
              >{exactUi("Publicar vaga")}</button>
            ) : null}
          </div>
        </form>
      ) : null}

      {screen === "list" && jobs.length > 0 ? (
        <>
        <div className={styles.listFilters}>
          <label>{exactUi("Título da vaga")}<input
              value={filtroTitulo}
              onChange={(event) => setFiltroTitulo(event.target.value)}
              maxLength={160}
              placeholder={exactUi("Título da vaga")}
            />
          </label>
          <LocationFields
            className={styles.listLocationFields}
            allowEmptyCountry
            value={{
              countryCode: filtroPais,
              stateCode: filtroEstado,
              city: filtroCidade,
            }}
            onChange={(next) => {
              setFiltroPais(next.countryCode);
              setFiltroEstado(next.stateCode);
              setFiltroCidade(next.city);
            }}
          />
        </div>
        {jobsVisiveis.length === 0 ? (
          <p className={styles.meta}>{t("internal.company.noJobMatch")}</p>
        ) : (
        <div className={styles.rows}>
              {jobsVisiveis.map((job) => (
                <article key={job.id} className={styles.row}>
                  <div>
                    <h2 className={styles.jobTitle}>
                      {job.title}
                      <span className={styles.badge}>{statusLabel(job.status)}</span>
                    </h2>
                    <p className={styles.meta}>
                      {showOrigin
                        ? `${job.companyName || exactUi("Sem empresa")} · ${job.confidential ? exactUi("Anônima") : exactUi("Identificada")}${job.origin === "COMPANY" ? ` · ${job.originLabel}` : ""}`
                        : (job.confidential ? exactUi("Vaga confidencial") : (job.companyName || exactUi("Empresa")))}
                      {job.contractLabel ? ` · ${job.contractLabel}` : ""}
                      {job.workModeLabel ? ` · ${job.workModeLabel}` : ""}
                      {job.workplace ? ` · ${job.workplace}` : ""}
                    </p>
                    <p className={styles.meta}>
                      {job.publicationDate ? `Publicada em ${job.publicationDate}` : exactUi("Sem data de publicação")}
                      {` · Candidaturas: ${job.applicationCount}`}
                    </p>
                  </div>
                  <div className={styles.rowActions}>
                    <button type="button" className={styles.ghost} onClick={() => void openApplications(job)}>{t("internal.company.applications")}</button>
                    {job.status === "PUBLISHED" ? (
                      <a className={styles.ghost} href={hrefComVolta(`/vagas/${job.id}`, voltaPainel)} target="_blank" rel="noopener noreferrer">{t("internal.pro.seeJob")}</a>
                    ) : (
                      <button type="button" className={styles.ghost} disabled title={t("internal.company.notPublic")}>{t("internal.pro.seeJob")}</button>
                    )}
                    <button type="button" className={styles.ghost} onClick={() => editJob(job)}>{t("internal.company.edit")}</button>
                    {job.status === "PUBLISHED" ? (
                      <button
                        type="button"
                        className={styles.ghost}
                        disabled={busy}
                        onClick={() => {
                          if (window.confirm(exactUi("Deseja pausar esta vaga? A oportunidade deixará de receber novas candidaturas enquanto estiver pausada."))) {
                            void changeStatus(job, "UNPUBLISHED");
                          }
                        }}
                      >{exactUi("Pausar vaga")}</button>
                    ) : null}
                    {job.status === "UNPUBLISHED" ? (
                      <button
                        type="button"
                        className={styles.ghost}
                        disabled={busy || publicacaoBloqueada}
                        title={publicacaoBloqueada ? COMPANY_VIEW_ONLY_NOTICE : undefined}
                        onClick={() => void changeStatus(job, "PUBLISHED")}
                      >{exactUi("Reativar vaga")}</button>
                    ) : null}
                    {job.status === "PUBLISHED" || job.status === "UNPUBLISHED" ? (
                      <button
                        type="button"
                        className={styles.ghost}
                        disabled={busy}
                        onClick={() => {
                          if (window.confirm(exactUi("Encerrar esta vaga? Ela deixará de receber candidaturas e sairá da lista pública. Os candidatos já registrados permanecem."))) {
                            void changeStatus(job, "CLOSED");
                          }
                        }}
                      >{exactUi("Encerrar vaga")}</button>
                    ) : null}
                    {showOrigin && job.status === "PUBLISHED" ? (
                      <details className={styles.more}>
                        <summary>{t("internal.company.share")}</summary>
                        <div className={`${styles.moreMenu} ${styles.shareMenu}`}>
                          <a className={styles.ghost} href={whatsAppShareUrl(job)} target="_blank" rel="noopener noreferrer">
                            WhatsApp
                          </a>
                          <a className={styles.ghost} href={facebookShareUrl(job.id)} target="_blank" rel="noopener noreferrer">
                            Facebook
                          </a>
                          <button
                            type="button"
                            className={styles.ghost}
                            onClick={() => {
                              const texto = jobShareMessage(job);
                              void navigator.clipboard?.writeText(texto).then(
                                () => {
                                  setError("");
                                  setMessage(exactUi("Resumo da vaga copiado. Cole no Instagram."));
                                },
                                () => setError(exactUi("Não foi possível copiar o resumo da vaga.")),
                              );
                              window.open(INSTAGRAM_SHARE_URL, "_blank", "noopener,noreferrer");
                            }}
                          >
                            Instagram
                          </button>
                          <button
                            type="button"
                            className={styles.ghost}
                            onClick={() => {
                              const texto = jobShareMessage(job);
                              if (!navigator.clipboard?.writeText) {
                                setError(exactUi("Não foi possível copiar o resumo da vaga."));
                                return;
                              }
                              void navigator.clipboard.writeText(texto).then(
                                () => {
                                  setError("");
                                  setMessage(exactUi("Resumo e link da vaga copiados."));
                                },
                                () => setError(exactUi("Não foi possível copiar o resumo da vaga.")),
                              );
                            }}
                          >{exactUi("Copiar link")}</button>
                          <a className={styles.ghost} href={hrefComVolta("/vagas", voltaPainel)} target="_blank" rel="noopener noreferrer">
                            Visualizar vagas
                          </a>
                        </div>
                      </details>
                    ) : null}
                    <details className={styles.more}>
                      <summary>{t("internal.company.more")}</summary>
                      <div className={styles.moreMenu}>
                        <button type="button" className={styles.danger} disabled={busy} onClick={() => void removeJob(job)}>{exactUi("Excluir")}</button>
                      </div>
                    </details>
                  </div>
                </article>
              ))}
        </div>
        )}
        </>
      ) : null}

      {screen === "applications" && selected ? (
        <div className={styles.card}>
          <button type="button" className={`${styles.ghost} ${styles.back}`} onClick={openList}>{exactUi("Voltar às vagas")}</button>
          <h2 className={styles.cardTitle}>Candidaturas · {selected.title}</h2>
          <p className={styles.cardText}>{statusLabel(selected.status)} · {selected.applicationCount} candidatura{selected.applicationCount === 1 ? "" : "s"}</p>
          <label className={fields.field}>{exactUi("Filtrar por nome")}<input className={styles.filter} value={candidateQuery} onChange={(event) => setCandidateQuery(event.target.value)} placeholder={exactUi("Nome do candidato")} />
          </label>
          {loadingApplications ? <p className={styles.cardText}>{t("internal.company.loadingCandidates")}</p> : null}
          {!loadingApplications && applications.length === 0 ? (
            <p className={styles.empty}>{t("internal.company.noCandidates")}</p>
          ) : null}
          {!loadingApplications && applications.length > 0 && visibleApplications.length === 0 ? (
            <p className={styles.empty}>{t("internal.company.noNameMatch")}</p>
          ) : null}
          {visibleApplications.length > 0 ? (
          <div className={styles.candidateList}>
          {visibleApplications.map((application) => {
            const stage = isStage(application.stage) ? application.stage : "NEW";
            return (
              <div key={application.id} className={styles.candidate}>
                <FotoPerfilAvatar value={application.avatar} size={40} alt="" />
                <div className={styles.candidateMain}>
                  {profilePath && application.profileId ? (
                    <button type="button" className={styles.name} onClick={() => openProfile(application)}>
                      {application.name || exactUi("Nome não informado")}
                    </button>
                  ) : (
                    <span className={styles.plainName}>{application.name || exactUi("Nome não informado")}</span>
                  )}
                  <span className={styles.stage}>{applicationStageLabel(stage)}</span>
                </div>
                <div className={styles.candidateActions}>
                  <label className={styles.stageField}>
                    <span className={styles.stage}>{t("internal.company.stage")}</span>
                    <select
                      className={styles.stageSelect}
                      value={stage}
                      disabled={busy}
                      aria-label={`Etapa de ${application.name || "candidato"}`}
                      onChange={(event) => void changeStage(application, event.target.value)}
                    >
                      {APPLICATION_STAGES.map((option) => (
                        <option key={option.value} value={option.value}>{exactUi(option.label)}</option>
                      ))}
                    </select>
                  </label>
                  <button
                    type="button"
                    className={styles.danger}
                    disabled={busy}
                    onClick={() => void removeApplication(application)}
                  >{exactUi("Excluir")}</button>
                </div>
              </div>
            );
          })}
          </div>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
