import type { CSSProperties } from "react";
import {
  LOGO_ASSETS,
  LOGO_DIMENSIONS,
  LOGO_PADRAO,
  LOGO_PLATE_STYLE,
  LOGO_SIZES,
  LOGO_WRAPPER_STYLE,
  type LogoSize,
} from "@/lib/logo-recruta";

interface LogoRecrutaProps {
  size?: LogoSize;
  as?: "h1" | "h2" | "div" | "span";
  /** Mantido por compatibilidade — sem sombra CSS; a arte já tem o relevo 3D */
  depth?: boolean;
  style?: CSSProperties;
  className?: string;
}

/**
 * Logotipo oficial RecruitInd (arquivo original em JPG sobre preto, sem edição).
 * Aparece dentro de uma placa preta de cantos arredondados.
 * Use em páginas, login, dashboards e cabeçalhos.
 */
export default function LogoRecruta({
  size = LOGO_PADRAO.defaultSize,
  as: Tag = "div",
  depth: _depth = LOGO_PADRAO.depth,
  style,
  className,
}: LogoRecrutaProps) {
  const config = LOGO_SIZES[size];

  return (
    <Tag
      className={className}
      aria-label={LOGO_PADRAO.ariaLabel}
      style={{
        ...LOGO_WRAPPER_STYLE,
        ...LOGO_PLATE_STYLE,
        ...style,
      }}
    >
      <img
        src={LOGO_ASSETS.wordmark}
        srcSet={LOGO_ASSETS.wordmarkSrcSet}
        sizes={config.width}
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
    </Tag>
  );
}
