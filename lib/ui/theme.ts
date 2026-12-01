import type { CSSProperties } from "react";

/** Paleta alinhada ao logo RecruitInd: cobre + prata */
export const COLORS = {
  /** Fundo de página (cinza claro) */
  preto: "#F3E6C8",
  /** Fundo de cards / painéis */
  cardBg: "#E8D4C0",
  /** Texto em botões de aço escuro — não usar como fundo */
  tinta: "#F3F4F6",
  dourado: "#C17A4A",
  douradoEscuro: "#6B3F24",
  prata: "#C8CDD4",
  prataEscuro: "#8B929A",
  branco: "#414141",
  textoSuave: "#414141",
} as const;

/**
 * Aço escuro polido (como o metal escuro do logo/faixa) —
 * liso, brilho suave no topo, SEM faixas/listas.
 */
export const STEEL_GRADIENT =
  "radial-gradient(ellipse 120% 55% at 50% 0%, rgba(255,255,255,0.32) 0%, transparent 52%), linear-gradient(180deg, #6E747C 0%, #3F454C 52%, #2A2E34 100%)";

export const STEEL_GRADIENT_MUTED =
  "linear-gradient(180deg, #5A6068 0%, #343940 100%)";

export const STEEL_GRADIENT_DISABLED =
  "linear-gradient(180deg, #6A7078 0%, #4A5058 100%)";

export const FONT_STACK =
  "var(--font-oswald), 'Oswald', 'Bebas Neue', 'Teko', Impact, sans-serif";

/** Tipografia legível para formulários, painéis e dashboards */
export const READABLE_FONT_STACK =
  'var(--font-geist-sans), system-ui, -apple-system, "Segoe UI", sans-serif';

export const READABLE_TEXT_STYLE: CSSProperties = {
  fontFamily: READABLE_FONT_STACK,
  letterSpacing: "normal",
  WebkitFontSmoothing: "antialiased",
  MozOsxFontSmoothing: "grayscale",
};

/** Espaçamento de letras único em todo o site */
export const LETTER_SPACING = "normal";

export const goldTextGradient: CSSProperties = {
  backgroundImage:
    "linear-gradient(180deg, #6B3F24 0%, #C17A4A 50%, #8B5528 100%)",
  WebkitBackgroundClip: "text",
  backgroundClip: "text",
  color: "transparent",
  WebkitTextFillColor: "transparent",
};

/** @deprecated alias — botões usam aço polido */
export const GOLD_GRADIENT = STEEL_GRADIENT;

/** @deprecated alias */
export const GOLD_GRADIENT_MUTED = STEEL_GRADIENT_MUTED;

/** @deprecated alias */
export const GOLD_GRADIENT_DISABLED = STEEL_GRADIENT_DISABLED;

export const goldButtonStyle: CSSProperties = {
  background: STEEL_GRADIENT,
  color: COLORS.tinta,
  border: "2px solid #1F2328",
  fontWeight: 700,
  cursor: "pointer",
  boxShadow:
    "inset 0 1px 0 rgba(255,255,255,0.35), inset 0 6px 10px rgba(255,255,255,0.12), inset 0 -1px 2px rgba(0,0,0,0.35), 0 3px 0 #1A1D22, 0 8px 16px rgba(0,0,0,0.28)",
};

export const inputStyle: CSSProperties = {
  padding: "12px",
  borderRadius: 10,
  border: "2px solid #6B3F24",
  background: "#FFFEFB",
  color: COLORS.branco,
  fontFamily: READABLE_FONT_STACK,
  fontSize: "15px",
  letterSpacing: "normal",
  lineHeight: 1.45,
  outline: "none",
};

export const cardStyle: CSSProperties = {
  background: COLORS.cardBg,
  border: "2px solid #6B3F24",
  borderRadius: "14px",
  color: COLORS.branco,
};

export const fieldLabelStyle: CSSProperties = {
  color: "#414141",
  fontWeight: 700,
};

export const fieldValueStyle: CSSProperties = {
  color: COLORS.branco,
  fontWeight: 700,
};

export const pageStyle: CSSProperties = {
  background: COLORS.preto,
  minHeight: "100vh",
  color: COLORS.branco,
  fontFamily: FONT_STACK,
  letterSpacing: LETTER_SPACING,
};

export const readablePageStyle: CSSProperties = {
  ...pageStyle,
  ...READABLE_TEXT_STYLE,
};

export function avatarImageStyle(size = 120): CSSProperties {
  return {
    width: size,
    height: size,
    borderRadius: "50%",
    objectFit: "cover",
    border: `2px solid ${COLORS.douradoEscuro}`,
    imageRendering: "auto",
    flexShrink: 0,
    display: "block",
  };
}

export const crispImageStyle: CSSProperties = {
  imageRendering: "auto",
  maxWidth: "100%",
  height: "auto",
  display: "block",
};
