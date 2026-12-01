import type { CSSProperties } from "react";

/** Paleta alinhada ao logo RecruitInd: cobre + prata */
export const COLORS = {
  /** Fundo de página (cinza claro) */
  preto: "#F3E6C8",
  /** Fundo de cards / painéis */
  cardBg: "#E8D4C0",
  /** Texto em botões de aço — não usar como fundo */
  tinta: "#1A1F24",
  dourado: "#C17A4A",
  douradoEscuro: "#6B3F24",
  prata: "#C8CDD4",
  prataEscuro: "#8B929A",
  branco: "#414141",
  textoSuave: "#414141",
} as const;

/**
 * Aço polido da letra "I" — liso, brilho no topo, SEM faixas/listas.
 * (gradiente curto + sombra especular; sem bandas intermediárias)
 */
export const STEEL_GRADIENT =
  "radial-gradient(ellipse 120% 70% at 50% 0%, #FFFFFF 0%, rgba(255,255,255,0) 55%), linear-gradient(180deg, #F4F4F6 0%, #D0D0D4 55%, #B4B4BA 100%)";

export const STEEL_GRADIENT_MUTED =
  "linear-gradient(180deg, #E8E8EC 0%, #C4C4CA 100%)";

export const STEEL_GRADIENT_DISABLED =
  "linear-gradient(180deg, #F0F0F2 0%, #D8D8DC 100%)";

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
  border: "2px solid #A0A0A6",
  fontWeight: 700,
  cursor: "pointer",
  boxShadow:
    "inset 0 2px 1px #fff, inset 0 8px 12px rgba(255,255,255,0.55), inset 0 -1px 2px rgba(120,120,128,0.2), 0 3px 0 #A0A0A6, 0 8px 16px rgba(90,90,98,0.25)",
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
