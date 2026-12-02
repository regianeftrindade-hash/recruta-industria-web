"use client";
import { exactUi } from "@/lib/i18n/exact-ui";

import React, { useEffect, useMemo, useState } from "react";
import { DASH, dashCard, dashInnerBox, dashSectionTitle } from "@/lib/dashboard-theme";
import { btnGoldStyle as btnGold } from "@/lib/button-3d";
import type { JobProposalDTO } from "@/lib/company/job-proposals-shared";
import type { OwnJobApplicationView } from "@/lib/jobs/job-posting";
import {
  formatInterviewComprovante,
  isArquivada,
  isEntrevista,
  isPropostaAtiva,
} from "@/lib/company/job-proposals-shared";
import { formatReaisDisplay, turnoPropostaLabel } from "@/lib/format-reais";
import css from "./ProfessionalOpportunityBoard.module.css";
import { formatInTimeZone } from "@/lib/datetime/format-in-zone";
import { uiIntlLocale } from "@/lib/i18n/format-ui";
import { t as ui } from "@/lib/i18n/translate";

type Props = {
  proposals: JobProposalDTO[];
  onChanged: () => void;
};

const rowStyle: React.CSSProperties = {
  border: `1px solid ${DASH.border}`,
  borderRadius: 14,
  background: DASH.inner,
};

const nestedCard: React.CSSProperties = {
  ...dashInnerBox,
  padding: 12,
  background: DASH.inner,
};

export { isArquivada, isEntrevista, isPropostaAtiva };

function linkHttp(url: string | null | undefined): string | null {
  const raw = String(url || "").trim();
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") return parsed.toString();
  } catch {
    return null;
  }
  return null;
}

function trackingOf(p: JobProposalDTO) {
  return (
    p.tracking || {
      contatado: false,
      entrevistado: false,
      emTeste: false,
      contratado: false,
      naoContratado: false,
      entrevistaCancelada: false,
    }
  );
}

function dataCandidatura(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return formatInTimeZone(date, uiIntlLocale(), "America/Sao_Paulo");
}

function detalheCandidatura(item: OwnJobApplicationView): string {
  const quando = dataCandidatura(item.appliedAt);
  const partes = [
    item.companyLabel,
    item.workplace,
    item.workModeLabel,
    item.contractLabel,
    item.salaryLabel,
    item.stageLabel,
    quando ? `${ui("internal.pro.appliedOn")} ${quando}` : null,
    item.open ? null : item.statusLabel,
  ].filter(Boolean);
  return partes.join(" · ");
}

export default function ProfessionalOpportunityBoard({ proposals, onChanged }: Props) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [abertaId, setAbertaId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ tone: "ok" | "err"; text: string } | null>(null);
  const [candidaturas, setCandidaturas] = useState<OwnJobApplicationView[]>([]);
  const [candidaturasEstado, setCandidaturasEstado] = useState<"carregando" | "pronto" | "erro">("carregando");

  useEffect(() => {
    let ativo = true;
    const carregar = async () => {
      try {
        const res = await fetch("/api/professional/candidaturas", { credentials: "include" });
        const data = await res.json();
        if (!ativo) return;
        if (!res.ok || !Array.isArray(data.applications)) {
          setCandidaturasEstado("erro");
          return;
        }
        setCandidaturas(data.applications as OwnJobApplicationView[]);
        setCandidaturasEstado("pronto");
      } catch {
        if (ativo) setCandidaturasEstado("erro");
      }
    };
    void carregar();
    return () => {
      ativo = false;
    };
  }, []);

  const listas = useMemo(() => {
    const propostas = proposals.filter(isPropostaAtiva);
    const entrevistas = proposals.filter(isEntrevista).sort((a, b) => {
      const ta = a.interview ? new Date(a.interview.scheduledAt).getTime() : 0;
      const tb = b.interview ? new Date(b.interview.scheduledAt).getTime() : 0;
      return ta - tb;
    });
    const arquivadas = proposals.filter(isArquivada);
    return { propostas, entrevistas, arquivadas };
  }, [proposals]);

  const responder = async (id: string, action: "INTERESTED" | "MORE_INFO" | "DECLINED") => {
    setBusyId(id);
    setFeedback(null);
    try {
      const res = await fetch(`/api/professional/proposals/${id}/respond`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ action }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ tone: "err", text: data.error || ui("internal.pro.replyFailed") });
        return;
      }
      onChanged();
      if (action === "INTERESTED") {
        setFeedback({ tone: "ok", text: ui("internal.pro.interestSaved") });
      } else if (action === "MORE_INFO") {
        setFeedback({ tone: "ok", text: ui("internal.pro.infoSent") });
      } else {
        setFeedback({ tone: "ok", text: ui("internal.pro.proposalDeclined") });
      }
    } catch {
      setFeedback({ tone: "err", text: ui("internal.pro.proposalReplyError") });
    } finally {
      setBusyId(null);
    }
  };

  const responderEntrevista = async (id: string, action: "CONFIRM" | "DECLINE") => {
    setBusyId(id);
    setFeedback(null);
    try {
      const res = await fetch(`/api/professional/proposals/${id}/interview-respond`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ action }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ tone: "err", text: data.error || ui("internal.pro.interviewReplyError") });
        return;
      }
      onChanged();
      setFeedback({
        tone: "ok",
        text: action === "CONFIRM" ? ui("internal.pro.interviewConfirmed") : ui("internal.pro.interviewDeclined"),
      });
    } catch {
      setFeedback({ tone: "err", text: ui("internal.pro.interviewReplyError") });
    } finally {
      setBusyId(null);
    }
  };

  const toggleFunil = async (
    id: string,
    campo: "entrevistado" | "emTeste" | "contratado" | "naoContratado" | "entrevistaCancelada",
    atual: boolean,
  ) => {
    setBusyId(id);
    setFeedback(null);
    try {
      const body: Record<string, unknown> = { [campo]: !atual };
      if (campo === "entrevistaCancelada" && !atual) {
        const justification = window.prompt(
          ui("internal.pro.cancelPrompt"),
          "",
        );
        if (justification === null) {
          setBusyId(null);
          return;
        }
        body.justification = justification.trim() || exactUi("Cancelada pelo profissional");
      }
      if (campo === "contratado" && !atual) body.naoContratado = false;
      if (campo === "naoContratado" && !atual) body.contratado = false;

      const res = await fetch(`/api/professional/proposals/${id}/funnel`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ tone: "err", text: data.error || ui("internal.pro.updateError") });
        return;
      }
      onChanged();
    } catch {
      setFeedback({ tone: "err", text: ui("internal.pro.historyError") });
    } finally {
      setBusyId(null);
    }
  };

  const excluir = async (id: string) => {
    if (!confirm(ui("internal.pro.confirmDeleteItem"))) {
      return;
    }
    setBusyId(id);
    setFeedback(null);
    try {
      const res = await fetch(`/api/professional/proposals/${id}`, {
        method: "DELETE",
        credentials: "include",
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ tone: "err", text: data.error || ui("internal.pro.deleteError") });
        return;
      }
      onChanged();
      setFeedback({ tone: "ok", text: ui("internal.pro.itemDeleted") });
    } catch {
      setFeedback({ tone: "err", text: ui("internal.pro.deleteError") });
    } finally {
      setBusyId(null);
    }
  };

  const chip = (active: boolean): React.CSSProperties => ({
    padding: "5px 8px",
    fontSize: 10,
    fontWeight: 700,
    borderRadius: 8,
    cursor: "pointer",
    whiteSpace: "nowrap",
    flexShrink: 0,
    border: `1px solid ${active ? DASH.gold : DASH.border}`,
    background: active ? "rgba(110,120,132,0.22)" : "transparent",
    color: active ? DASH.gold : DASH.muted,
    fontFamily: "inherit",
  });

  const btnGhost: React.CSSProperties = {
    background: "transparent",
    border: `1px solid ${DASH.border}`,
    color: DASH.muted,
    borderRadius: 8,
    padding: "5px 8px",
    fontSize: 10,
    fontWeight: 600,
    cursor: "pointer",
    whiteSpace: "nowrap",
    flexShrink: 0,
  };

  const renderProposta = (p: JobProposalDTO) => {
    const busy = busyId === p.id;
    const detalhe = [formatReaisDisplay(p.salario), turnoPropostaLabel(p.turno), p.cidade?.trim() || null]
      .filter(Boolean)
      .join(" · ");

    const aberto = abertaId === p.id;

    return (
      <article
        key={p.id}
        className={css.row}
        style={rowStyle}
        onClick={() => setAbertaId(aberto ? null : p.id)}
      >
        <div className={css.texto}>
          <p
            className={css.titulo}
            style={{
              fontSize: 11,
              fontWeight: 800,
              color: DASH.title,
              textTransform: "uppercase",
            }}
          >
            {p.companyName} · {p.cargo}
          </p>
          <p className={css.sub} style={{ marginTop: 2, fontSize: 10, color: DASH.muted }}>
            {detalhe}
            {p.status === "INTERESTED" ? ` · ${ui("internal.pro.waitingSchedule")}` : ""}
            {aberto ? "" : ` · ${ui("internal.pro.tapProposal")}`}
          </p>
        </div>
        <div className={css.acoes} onClick={(e) => e.stopPropagation()}>
          {(p.status === "SENT" || p.status === "MORE_INFO") && (
            <>
              <button
                type="button"
                disabled={busy}
                onClick={() => void responder(p.id, "INTERESTED")}
                style={{ ...btnGold, padding: "5px 8px", fontSize: 10, whiteSpace: "nowrap" }}
              >
                {ui("internal.pro.interest")}
              </button>
              {p.status === "SENT" && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void responder(p.id, "MORE_INFO")}
                  className="ri-dash-btn-secondary"
                  style={btnGhost}
                >
                  {ui("internal.pro.moreInfo")}
                </button>
              )}
              <button
                type="button"
                disabled={busy}
                onClick={() => void responder(p.id, "DECLINED")}
                style={{ ...btnGhost, color: "#e57373" }}
              >
                {ui("internal.pro.decline")}
              </button>
            </>
          )}
          <button
            type="button"
            disabled={busy}
            onClick={() => void excluir(p.id)}
            style={{ ...btnGhost, color: "#e57373" }}
          >
            {ui("internal.pro.delete")}
          </button>
        </div>
        {aberto && (
          <div className={css.detalhe} style={{ color: DASH.text }}>
            {p.beneficios?.trim() ? (
              <p style={{ margin: "0 0 8px" }}>
                <strong style={{ color: DASH.title }}>{ui("internal.pro.benefits")}</strong> {p.beneficios}
              </p>
            ) : null}
            <p style={{ margin: 0 }}>
              <strong style={{ color: DASH.title }}>{ui("internal.pro.message")}</strong> {p.mensagem || ui("internal.pro.noMessage")}
            </p>
          </div>
        )}
      </article>
    );
  };

  const renderEntrevista = (p: JobProposalDTO) => {
    if (!p.interview) return null;
    const busy = busyId === p.id;
    const t = trackingOf(p);
    const salaUrl = linkHttp(p.interview.meetingUrl);
    const comprovante = formatInterviewComprovante({
      companyName: p.companyName,
      scheduledAt: p.interview.scheduledAt,
      locationType: p.interview.locationType,
      address: p.interview.address,
      meetingUrl: p.interview.meetingUrl,
      observacoes: p.interview.observacoes,
    });

    return (
      <article key={p.id} className={css.row} style={rowStyle}>
        <div className={css.texto}>
          <p
            className={css.titulo}
            style={{
              fontSize: 11,
              fontWeight: 800,
              color: DASH.title,
              textTransform: "uppercase",
            }}
          >
            {p.companyName} · {p.cargo}
          </p>
          <p className={css.sub} style={{ marginTop: 2, fontSize: 10, color: DASH.muted }}>
            {comprovante.dataLabel} · {comprovante.horaLabel} ·{" "}
            {p.interview.locationType === "ONLINE" && salaUrl ? "Online" : comprovante.localLabel}
          </p>
          {p.interview.observacoes?.trim() ? (
            <p className={css.sub} style={{ marginTop: 6, fontSize: 11, color: DASH.text, whiteSpace: "pre-wrap" }}>
              <strong style={{ color: DASH.title }}>{ui("internal.pro.note")}</strong> {p.interview.observacoes.trim()}
            </p>
          ) : null}
        </div>
        <div
          className={css.acoes}
          style={{
            alignItems: "center",
          }}
        >
          {p.interview.locationType === "PLATFORM" &&
          (p.status === "INTERVIEW_PENDING" || p.status === "INTERVIEW_CONFIRMED") ? (
            <button
              type="button"
              onClick={() => {
                document.getElementById("chamada-video-profissional")?.scrollIntoView({
                  behavior: "smooth",
                  block: "start",
                });
              }}
              style={{ ...btnGold, padding: "5px 8px", fontSize: 10, whiteSpace: "nowrap" }}
            >
              {ui("internal.pro.goToCall")}
            </button>
          ) : null}
          {p.interview.locationType === "ONLINE" && salaUrl ? (
            <a
              href={salaUrl}
              target="_blank"
              rel="noopener noreferrer"
              style={{ ...btnGold, padding: "5px 8px", fontSize: 10, whiteSpace: "nowrap", textDecoration: "none" }}
            >
              {ui("internal.pro.openRoom")}
            </a>
          ) : null}
          {p.status === "INTERVIEW_PENDING" && (
            <>
              <button
                type="button"
                disabled={busy}
                onClick={() => void responderEntrevista(p.id, "CONFIRM")}
                style={{ ...btnGold, padding: "5px 8px", fontSize: 10, whiteSpace: "nowrap" }}
              >
                {ui("internal.pro.confirm")}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void responderEntrevista(p.id, "DECLINE")}
                style={{ ...btnGhost, color: "#e57373" }}
              >
                {ui("internal.pro.decline")}
              </button>
            </>
          )}
          <button
            type="button"
            disabled={busy}
            onClick={() => void toggleFunil(p.id, "entrevistado", t.entrevistado)}
            style={chip(t.entrevistado)}
          >
            {t.entrevistado ? "✓ " : ""}{ui("internal.pro.interviewed")}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => void toggleFunil(p.id, "emTeste", t.emTeste)}
            style={chip(t.emTeste)}
          >
            {t.emTeste ? "✓ " : ""}{ui("internal.pro.test")}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => void toggleFunil(p.id, "entrevistaCancelada", t.entrevistaCancelada)}
            style={chip(t.entrevistaCancelada)}
          >
            {t.entrevistaCancelada ? "✓ " : ""}{ui("internal.pro.interviewCancelled")}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => void toggleFunil(p.id, "contratado", t.contratado)}
            style={chip(t.contratado)}
          >
            {t.contratado ? "✓ " : ""}{ui("internal.pro.hiredStatus")}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => void toggleFunil(p.id, "naoContratado", t.naoContratado)}
            style={chip(t.naoContratado)}
          >
            {t.naoContratado ? "✓ " : ""}{ui("internal.pro.notHired")}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => void excluir(p.id)}
            style={{ ...btnGhost, color: "#e57373" }}
          >
            {ui("internal.pro.delete")}
          </button>
        </div>
      </article>
    );
  };

  const renderArquivada = (p: JobProposalDTO) => {
    const busy = busyId === p.id;
    const t = trackingOf(p);
    const motivo = t.contratado
      ? ui("internal.pro.hiredStatus")
      : t.naoContratado
        ? ui("internal.pro.notHired")
        : t.entrevistaCancelada || p.status === "INTERVIEW_CANCELLED"
          ? ui("internal.pro.interviewCancelled")
          : p.status === "DECLINED"
            ? ui("internal.pro.noInterest")
            : p.status === "INTERVIEW_DECLINED"
              ? ui("internal.pro.interviewDeclined")
              : ui("internal.pro.archived");

    return (
      <article
        key={p.id}
        style={{
          display: "flex",
          flexDirection: "row",
          flexWrap: "nowrap",
          alignItems: "center",
          gap: 8,
          flex: "0 0 auto",
          minWidth: 200,
          maxWidth: 260,
          boxSizing: "border-box",
          padding: "8px 10px",
          border: `1px solid ${DASH.border}`,
          borderRadius: 14,
          background: DASH.inner,
        }}
      >
        <button
          type="button"
          disabled={busy}
          onClick={() => void excluir(p.id)}
          title={ui("internal.pro.delete")}
          style={{
            ...btnGhost,
            color: "#e57373",
            borderColor: "rgba(229,115,115,0.55)",
            flexShrink: 0,
            padding: "4px 8px",
            fontSize: 10,
          }}
        >{exactUi("Excluir")}</button>
        <div style={{ flex: 1, minWidth: 0 }}>
          <p
            style={{
              margin: 0,
              fontSize: 11,
              fontWeight: 800,
              color: DASH.title,
              textTransform: "uppercase",
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {p.companyName}
          </p>
          <p
            style={{
              margin: "2px 0 0",
              fontSize: 10,
              color: DASH.text,
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {p.cargo}
          </p>
          <p
            style={{
              margin: "2px 0 0",
              fontSize: 9,
              color: DASH.muted,
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {motivo}
          </p>
        </div>
      </article>
    );
  };

  return (
    <section
      className={`dash-card ${css.board}`}
      style={{ ...dashCard, padding: 14, boxShadow: DASH.shadow, overflow: "visible" }}
    >
      <h3 style={{ ...dashSectionTitle, margin: "0 0 6px", fontSize: 14 }}>
        {ui("internal.pro.opportunities")}
      </h3>
      <p style={{ margin: "0 0 12px", fontSize: 10, color: DASH.muted, lineHeight: 1.45 }}>
        {ui("internal.pro.proposalRetention")}
      </p>

      {feedback && (
        <p
          role="status"
          style={{
            margin: "0 0 12px",
            fontSize: 12,
            lineHeight: 1.45,
            color: feedback.tone === "ok" ? "#8bc34a" : "#e57373",
          }}
        >
          {feedback.text}
        </p>
      )}

      {listas.entrevistas.some((p) => p.status === "INTERVIEW_PENDING") && (
        <div
          role="status"
          style={{
            margin: "0 0 12px",
            padding: "10px 12px",
            borderRadius: 10,
            border: `2px solid #4A5560`,
            background: "rgba(110,120,132,0.14)",
          }}
        >
          <p style={{ margin: "0 0 8px", fontSize: 12, fontWeight: 800, color: DASH.gold }}>
            {ui("internal.pro.confirmInterview")}
          </p>
          <p style={{ margin: "0 0 10px", fontSize: 11, color: DASH.text, lineHeight: 1.45 }}>
            {ui("internal.pro.confirmInterviewHint")}
          </p>
          <button
            type="button"
            onClick={() => {
              document.getElementById("prof-entrevistas-agendadas")?.scrollIntoView({
                behavior: "smooth",
                block: "start",
              });
            }}
            style={{ ...btnGold, padding: "7px 12px", fontSize: 11 }}
          >
            {ui("internal.pro.seeInterviews")}
          </button>
        </div>
      )}

      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <div style={nestedCard}>
          <h4 style={{ margin: "0 0 10px", fontSize: 12, fontWeight: 600, color: DASH.muted }}>
            {ui("internal.pro.appliedJobs")}{candidaturasEstado === "pronto" ? ` (${candidaturas.length})` : ""}
          </h4>
          {candidaturasEstado === "carregando" ? (
            <p style={{ margin: 0, fontSize: 12, color: DASH.muted }}>{ui("internal.pro.loadingApplications")}</p>
          ) : null}
          {candidaturasEstado === "erro" ? (
            <p style={{ margin: 0, fontSize: 12, color: "#e57373" }}>{ui("internal.pro.applicationsError")}</p>
          ) : null}
          {candidaturasEstado === "pronto" && candidaturas.length === 0 ? (
            <div className="ri-dash-empty">
              <strong>{ui("internal.pro.noApplications")}</strong>
              <span>{ui("internal.pro.noApplicationsHint")}</span>
            </div>
          ) : null}
          {candidaturasEstado === "pronto" && candidaturas.length > 0 ? (
            <div className={css.listaCandidaturas}>
              {candidaturas.map((item) => (
                <article key={item.id} className={css.candidatura}>
                  <a className={css.tagNome} href={`/vagas/${item.jobId}`}>
                    {item.title}
                  </a>
                  <p className={css.candidaturaMeta} style={{ color: DASH.text }}>
                    {detalheCandidatura(item)}
                  </p>
                </article>
              ))}
            </div>
          ) : null}
        </div>

        <div style={nestedCard}>
          <h4 style={{ margin: "0 0 10px", fontSize: 12, fontWeight: 600, color: DASH.muted }}>
            {ui("internal.pro.receivedProposals")} ({listas.propostas.length})
          </h4>
          {listas.propostas.length === 0 ? (
            <div className="ri-dash-empty">
              <strong>{ui("internal.pro.noActiveProposal")}</strong>
              <span>{ui("internal.pro.noActiveProposalHint")}</span>
            </div>
          ) : (
            <div className={css.listaScroll}>
              {listas.propostas.map(renderProposta)}
            </div>
          )}
        </div>

        <div id="prof-entrevistas-agendadas" style={nestedCard}>
          <h4 style={{ margin: "0 0 10px", fontSize: 12, fontWeight: 600, color: DASH.muted }}>
            {ui("internal.pro.scheduledInterviews")} ({listas.entrevistas.length})
          </h4>
          {listas.entrevistas.length === 0 ? (
            <div className="ri-dash-empty">
              <strong>{ui("internal.pro.noScheduled")}</strong>
              <span>{ui("internal.pro.noScheduledHint")}</span>
            </div>
          ) : (
            <div className={css.listaScroll}>
              {listas.entrevistas.map(renderEntrevista)}
            </div>
          )}
        </div>

        <div style={nestedCard}>
          <h4 style={{ margin: "0 0 10px", fontSize: 12, fontWeight: 600, color: DASH.muted }}>
            {ui("internal.pro.archivedTitle")} ({listas.arquivadas.length})
          </h4>
          {listas.arquivadas.length === 0 ? (
            <div className="ri-dash-empty">
              <strong>{ui("internal.pro.nothingArchived")}</strong>
              <span>{ui("internal.pro.nothingArchivedHint")}</span>
            </div>
          ) : (
            <div className={css.listaArquivadas}>
              {listas.arquivadas.map(renderArquivada)}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
