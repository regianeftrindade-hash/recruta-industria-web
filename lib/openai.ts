/**
 * Cliente OpenAI e mensagens padrão da assistente.
 * A chave fica só no servidor (OPENAI_API_KEY).
 */

import OpenAI from "openai";

let client: OpenAI | null = null;

export function getOpenAIClient(): OpenAI | null {
  const key = process.env.OPENAI_API_KEY?.trim();
  if (!key) return null;
  if (!client) {
    client = new OpenAI({ apiKey: key });
  }
  return client;
}

export const AI_UNAVAILABLE_MESSAGE =
  "A assistente de IA ainda não está ativa neste ambiente. Em breve ela estará disponível no RecruitInd.";

export const AI_ERROR_MESSAGE =
  "Não foi possível obter resposta da assistente agora. Tente de novo em instantes.";
