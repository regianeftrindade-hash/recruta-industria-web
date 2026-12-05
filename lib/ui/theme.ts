import type { CSSProperties } from "react";

/** Paleta UI: cinza + aço. Cobre fica só na arte do logotipo. */
export const COLORS = {
  /** Fundo de página (cinza claro) */
  preto: "#E8EAED",
  /** Fundo de cards / painéis (um pouco mais escuro que o fundo) */
  cardBg: "#D5D8DD",
  /** Texto escuro de UI (não é cor de botão) */
  tinta: "#1A1F24",
  /** @deprecated nome legado — cinza médio de UI */
  dourado: "#9AA3AD",
  /** @deprecated nome legado — cinza de borda */
  douradoEscuro: "#6E7884",
  prata: "#C8CDD4",
  prataEscuro: "#9AA3AD",
  branco: "#414141",
  textoSuave: "#414141",
} as const;

/**
 * Aço cinza médio — contraste claro no fundo, sem o quase-preto anterior.
 * Brilho no topo; SEM faixas/listas.
 */
export const STEEL_GRADIENT =
  "radial-gradient(ellipse 120% 55% at 50% 0%, rgba(255,255,255,0.42) 0%, transparent 50%), linear-gradient(180deg, #C0C5CC 0%, #9AA3AD 50%, #7A848E 100%)";

export const STEEL_GRADIENT_MUTED =
  "linear-gradient(180deg, #B0B6BE 0%, #8B929A 100%)";

export const STEEL_GRADIENT_DISABLED =
  "linear-gradient(180deg, #D5D8DD 0%, #B0B6BE 100%)";

/** Texto em botões de aço médio */
export const STEEL_BUTTON_TEXT = "#1A1F24";

/** Display (títulos de marca / home) — não usar em corpo de painéis */
export const DISPLAY_FONT_STACK =
  "var(--font-oswald), 'Oswald', sans-serif";

/** Tipografia legível para formulários, painéis, admin e dashboards */
export const READABLE_FONT_STACK =
  'var(--font-geist-sans), system-ui, -apple-system, "Segoe UI", sans-serif';

/** Padrão do site: legível. Oswald fica só onde DISPLAY_FONT_STACK for explícito. */
export const FONT_STACK = READABLE_FONT_STACK;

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
    "linear-gradient(180deg, #4A5560 0%, #8B929A 50%, #6E7884 100%)",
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
  color: STEEL_BUTTON_TEXT,
  border: "2px solid #6E7884",
  fontWeight: 600,
  cursor: "pointer",
  boxShadow:
    "inset 0 1px 0 rgba(255,255,255,0.55), inset 0 4px 6px rgba(255,255,255,0.2), inset 0 -1px 2px rgba(50,58,68,0.22), 0 3px 0 #5C6570, 0 7px 14px rgba(40,50,60,0.22)",
};

export const inputStyle: CSSProperties = {
  padding: "12px",
  borderRadius: 10,
  border: "2px solid #6E7884",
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
  border: "2px solid #6E7884",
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
  fontFamily: READABLE_FONT_STACK,
  letterSpacing: LETTER_SPACING,
  WebkitFontSmoothing: "antialiased",
  MozOsxFontSmoothing: "grayscale",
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
