import { PREMIUM_RESUME_PROMPT } from "@/lib/curriculum/resume-copy";
import {
  type ApplicationMode,
  type JobApplicationMode,
} from "@/lib/jobs/job-posting";

export type ApplyContact =
  | { kind: "email"; value: string }
  | { kind: "whatsapp"; value: string }
  | { kind: "url"; value: string }
  | { kind: "none" };

export type ApplyPlan = "FREE" | "PREMIUM" | "BASIC" | string;

export type ApplyPanel = {
  mode: ApplicationMode | JobApplicationMode | string;
  title: string;
  detail: string;
  cta: string;
  requiresResume: boolean;
  resumePrompt: string;
  contact?: ApplyContact;
};

const INTERNAL_DETAIL =
  "A candidatura fica registrada aqui no RecruitInd.";
const EXTERNAL_DETAIL =
  "Acesse o site para concluir a candidatura. O RecruitInd não preenche login, formulário ou teste desse site e não confirma o envio.";
const EMAIL_FREE_DETAIL =
  "Clique no e-mail para abrir a mensagem, anexe seu currículo e envie por conta própria. No plano Free o RecruitInd não envia a candidatura.";
const WHATSAPP_DETAIL =
  "Abra o WhatsApp com a mensagem pronta e envie seu currículo.";

export const EXTERNAL_APPLY_HINT =
  "Esta vaga recebe a candidatura no site da empresa. O RecruitInd não conclui essa inscrição automaticamente.";

export function describeApplyPanel(input: {
  mode: ApplicationMode | JobApplicationMode | string;
  plan?: ApplyPlan;
  contact?: ApplyContact;
  hasResume?: boolean;
}): ApplyPanel {
  const mode = String(input.mode || "INTERNAL").toUpperCase();
  const plan = String(input.plan || "FREE").toUpperCase();
  const hasResume = Boolean(input.hasResume);
  const contact = input.contact;

  if (mode === "INTERNAL") {
    return {
      mode: "INTERNAL",
      title: "Candidatura pelo RecruitInd",
      detail: INTERNAL_DETAIL,
      cta: "Candidatar-se",
      requiresResume: false,
      resumePrompt: "",
      contact,
    };
  }

  if (mode === "EXTERNAL") {
    return {
      mode: "EXTERNAL",
      title: "Candidatura no site da empresa",
      detail: EXTERNAL_DETAIL,
      cta: "Ir para o site",
      requiresResume: false,
      resumePrompt: "",
      contact,
    };
  }

  if (mode === "EMAIL") {
    const isFree = plan === "FREE";
    return {
      mode: "EMAIL",
      title: isFree ? "Enviar currículo por e-mail" : "Enviar currículo",
      detail: isFree ? EMAIL_FREE_DETAIL : "O RecruitInd encaminha seu currículo para o e-mail da vaga.",
      cta: isFree ? "Abrir e-mail" : "Enviar candidatura",
      requiresResume: !isFree,
      resumePrompt: PREMIUM_RESUME_PROMPT,
      contact,
    };
  }

  if (mode === "WHATSAPP") {
    return {
      mode: "WHATSAPP",
      title: "Candidatura por WhatsApp",
      detail: WHATSAPP_DETAIL,
      cta: "Abrir WhatsApp",
      requiresResume: false,
      resumePrompt: "",
      contact,
    };
  }

  return {
    mode,
    title: "Candidatura",
    detail: "Siga as instruções da vaga para se candidatar.",
    cta: "Continuar",
    requiresResume: false,
    resumePrompt: "",
    contact,
  };
}
