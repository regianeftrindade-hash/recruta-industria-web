import type { CSSProperties } from "react";
import {
  LOGO_ASSETS,
  LOGO_DIMENSIONS,
  LOGO_PADRAO,
  LOGO_SIZES,
  LOGO_WRAPPER_STYLE,
  SYMBOL_HEIGHT_BY_LOGO_SIZE,
  type LogoSize,
} from "@/lib/logo-recruta";
import LogoRecrutaSymbol from "./LogoRecrutaSymbol";

interface LogoRecrutaProps {
  size?: LogoSize;
  as?: "h1" | "h2" | "div" | "span";
  /**
   * `symbol` (padrão): só o símbolo, usado em todo o site.
   * `horizontal`: logotipo completo (símbolo + nome), só na home.
   */
  variant?: "symbol" | "horizontal";
  /** Mantido por compatibilidade — sem sombra CSS; a arte já tem o relevo 3D */
  depth?: boolean;
  style?: CSSProperties;
  className?: string;
}

/**
 * Logo oficial RecruitInd, sem fundo, para qualquer tema (claro ou escuro).
 * Use em páginas, login, dashboards e cabeçalhos. Texto alternativo: "RecruitInd".
 */
export default function LogoRecruta({
  size = LOGO_PADRAO.defaultSize,
  as: Tag = "div",
  variant = "symbol",
  depth: _depth = LOGO_PADRAO.depth,
  style,
  className,
}: LogoRecrutaProps) {
  if (variant === "symbol") {
    return (
      <Tag
        className={className}
        style={{ ...LOGO_WRAPPER_STYLE, ...style }}
      >
        <LogoRecrutaSymbol size={SYMBOL_HEIGHT_BY_LOGO_SIZE[size]} />
      </Tag>
    );
  }

  const config = LOGO_SIZES[size];
  return (
    <Tag
      className={className}
      aria-label={LOGO_PADRAO.ariaLabel}
      style={{
        ...LOGO_WRAPPER_STYLE,
        ...style,
      }}
    >
      <picture>
        <source type="image/webp" srcSet={LOGO_ASSETS.wordmarkSrcSet} sizes={config.width} />
        <img
          src={LOGO_ASSETS.wordmark}
          alt={LOGO_PADRAO.ariaLabel}
          width={LOGO_DIMENSIONS.wordmark.width}
          height={LOGO_DIMENSIONS.wordmark.height}
          decoding="async"
          loading={size === "hero" ? "eager" : "lazy"}
          fetchPriority={size === "hero" ? "high" : "auto"}
          style={{
            display: "block",
            width: config.width,
            height: "auto",
            maxWidth: "100%",
          }}
        />
      </picture>
    </Tag>
  );
}
