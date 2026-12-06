import { SEGMENTOS_INDUSTRIA } from "@/lib/professional/professional-form-config";

/** Termos de busca por segmento cadastrado (valor pt-BR da plataforma). */
const SEGMENT_TERMS: Record<string, string[]> = {
  Metalúrgica: ["Metalúrgica", "Metalúrgico", "Metalurgia", "Metalurgica", "Metalurgico"],
  Automotiva: ["Automotiva", "Automotivo", "Automotivos", "Automotive"],
  Alimentícia: ["Alimentícia", "Alimentício", "Alimentos", "Alimenticia", "Alimenticio"],
  Logística: ["Logística", "Logistica", "Logistics"],
  Farmacêutica: ["Farmacêutica", "Farmacêutico", "Farmaceutica", "Farmaceutico", "Pharma"],
  Plástico: ["Plástico", "Plastico", "Plásticos", "Borracha"],
  "Papel e Celulose": ["Papel e Celulose", "Papel", "Celulose"],
  "Construção Civil": ["Construção Civil", "Construcao Civil", "Construção", "Construcao"],
};

export function isKnownIndustrySegment(value: string): boolean {
  return (SEGMENTOS_INDUSTRIA as readonly string[]).includes(value.trim());
}

/** Termos usados no WHERE (título/descrição/observações). Segmento desconhecido → o próprio texto. */
export function segmentSearchTerms(segment: string): string[] {
  const raw = segment.trim();
  if (!raw) return [];
  const known = SEGMENT_TERMS[raw];
  if (known?.length) return known;
  return [raw];
}

export { SEGMENTOS_INDUSTRIA };
