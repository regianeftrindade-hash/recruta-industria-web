/**
 * Logotipo oficial RecruitInd — configuração padrão do projeto.
 * Regra de uso: o logotipo COMPLETO (símbolo + nome) só aparece na home. No resto do site entra
 * apenas o SÍMBOLO (variant "symbol", o padrão de <LogoRecruta />).
 *
 * Fontes oficiais (public/brand/):
 *  - recruitind-logo-fundo-branco.jpg (1457x704): logo completo em fundo branco. Dele sai, só com
 *    "branco -> transparente" (scripts/generate-logo-transparent.cjs), o logo completo sem fundo.
 *  - recruitind-simbolo-fundo-branco.jpg (1875x2250, branco nas 4 bordas, sem corte): símbolo em
 *    fundo branco. Mesmo tratamento, mais recorte retangular e redimensionamento: símbolo sem fundo.
 *  - recruitind-logo-horizontal.png e recruitind-simbolo.png: arte em fundo preto (PDFs oficiais,
 *    guardada em metade da resolução). Só alimentam favicon, ícones de app (símbolo sobre preto)
 *    e a imagem de compartilhamento OG/Twitter (logo sobre preto).
 *
 * Uso: `<LogoRecruta />` para o logotipo completo; `<LogoRecrutaSymbol />` só para o símbolo.
 */

import type { CSSProperties } from "react";

/**
 * Versão de cache-bust dos assets de marca.
 * Imagens públicas ficam 30 dias no CDN — ao trocar a arte, suba este número.
 */
export const LOGO_ASSET_VERSION = "20261216f";

/** Arquivos oficiais RecruitInd (cobre + aço) */
export const LOGO_ASSETS = {
  /** Logotipo SEM FUNDO (PNG com transparência, 1457x704): páginas claras. Fallback do <picture>. */
  wordmark: `/brand/recruitind-logo-sem-fundo-1457.png?v=${LOGO_ASSET_VERSION}`,
  /** Mesmo logo sem fundo em WebP sem perdas com alfa, em 3 larguras */
  wordmarkSrcSet: [
    `/brand/recruitind-logo-sem-fundo-768.webp?v=${LOGO_ASSET_VERSION} 768w`,
    `/brand/recruitind-logo-sem-fundo-1152.webp?v=${LOGO_ASSET_VERSION} 1152w`,
    `/brand/recruitind-logo-sem-fundo-1457.webp?v=${LOGO_ASSET_VERSION} 1457w`,
  ].join(", "),
  /** SÍMBOLO sem fundo (PNG com transparência, 498x601). Fallback do <picture>. */
  symbol: `/brand/recruitind-simbolo-sem-fundo.png?v=${LOGO_ASSET_VERSION}`,
  symbolSrcSet: [
    `/brand/recruitind-simbolo-sem-fundo-240.webp?v=${LOGO_ASSET_VERSION} 240w`,
    `/brand/recruitind-simbolo-sem-fundo-360.webp?v=${LOGO_ASSET_VERSION} 360w`,
    `/brand/recruitind-simbolo-sem-fundo-498.webp?v=${LOGO_ASSET_VERSION} 498w`,
    `/brand/recruitind-simbolo-sem-fundo-750.webp?v=${LOGO_ASSET_VERSION} 750w`,
  ].join(", "),
  /** Artes-mestras */
  masters: {
    wordmarkWhite: "/brand/recruitind-logo-fundo-branco.jpg",
    wordmarkBlack: "/brand/recruitind-logo-horizontal.png",
    symbolBlack: "/brand/recruitind-simbolo.png",
  },
  /** Imagem de compartilhamento (Open Graph / Twitter), 1200x630, fundo preto */
  share: `/brand/recruitind-og-1200x630.jpg?v=${LOGO_ASSET_VERSION}`,
} as const;

/** Dimensões dos arquivos (para width/height e proporção). */
export const LOGO_DIMENSIONS = {
  wordmark: { width: 1457, height: 704 },
  symbol: { width: 498, height: 601 },
  share: { width: 1200, height: 630 },
} as const;

/** Tamanhos responsivos do logotipo completo */
export const LOGO_SIZES = {
  hero: { width: "clamp(280px, 68vw, 520px)", uso: "Página inicial" },
  md: { width: "clamp(220px, 52vw, 360px)", uso: "Destaque médio" },
  sm: { width: "clamp(170px, 42vw, 260px)", uso: "Login e cards" },
  xs: { width: "clamp(130px, 30vw, 190px)", uso: "Cabeçalhos de dashboard" },
} as const;

export type LogoSize = keyof typeof LOGO_SIZES;

/** Alturas do símbolo isolado (largura = altura x 0,829). A arte chega a 905 px de altura (WebP 750): cobre 3x até ~300 px. */
export const SYMBOL_SIZES = {
  xs: "48px",
  sm: "84px",
  md: "104px",
  lg: "144px",
} as const;

/** Mapeia o `size` do logotipo completo para o símbolo (mesmos nomes, alturas próprias). */
export const SYMBOL_HEIGHT_BY_LOGO_SIZE: Record<LogoSize, SymbolSize> = {
  hero: "lg",
  md: "md",
  sm: "sm",
  xs: "xs",
};

/** Largura / altura do símbolo, para `sizes` do srcset. */
export const SYMBOL_ASPECT = 498 / 601;

export type SymbolSize = keyof typeof SYMBOL_SIZES;

export const LOGO_WRAPPER_STYLE: CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  margin: 0,
  padding: 0,
  lineHeight: 0,
};

/** Configuração consolidada — logo padrão do projeto */
export const LOGO_PADRAO = {
  assets: LOGO_ASSETS,
  sizes: LOGO_SIZES,
  symbolSizes: SYMBOL_SIZES,
  defaultSize: "md" as LogoSize,
  defaultSymbolSize: "md" as SymbolSize,
  /** Mantido por compatibilidade — sem sombra CSS extra */
  depth: false,
  wrapperStyle: LOGO_WRAPPER_STYLE,
  ariaLabel: "RecruitInd",
  componentPath: "@/app/components/LogoRecruta",
  symbolComponentPath: "@/app/components/LogoRecrutaSymbol",
} as const;

/** @deprecated — tipografia antiga do SVG; a marca agora é imagem oficial */
export const LOGO_TYPOGRAPHY = {
  fontFamily: "inherit",
  fontWeight: 700,
  letterSpacing: "0.02em",
  fontKerning: "normal" as const,
} as const;

/** @deprecated — sombra embutida na arte oficial */
export const LOGO_DEPTH_SHADOW = {
  enabled: true,
  translateX: 0,
  translateY: 0,
  opacity: 1,
  color: "transparent",
} as const;

/** @deprecated */
export const LOGO_METRICS = {
  textX: 0,
  recrutaY: 0,
  wordSize: 0,
  lineGap: 0,
  cruRCharIndex: 0,
  lineStartOffset: 0,
  lineStartExtra: 0,
  lineEndExtra: 0,
} as const;

/** @deprecated */
export const LOGO_GOLD_GRADIENT = [
  { offset: "0%", color: "#6B3F24" },
  { offset: "35%", color: "#C17A4A" },
  { offset: "65%", color: "#E0A878" },
  { offset: "100%", color: "#B06A3A" },
] as const;
