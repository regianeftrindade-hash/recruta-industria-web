import type { CSSProperties } from "react";
import {
  LOGO_ASSETS,
  LOGO_DIMENSIONS,
  LOGO_PADRAO,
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
 * Logotipo oficial RecruitInd.
 * - Páginas claras e tema claro: versão SEM FUNDO (transparência), sem placa.
 * - Tema escuro dos dashboards (`.ri-dashboard[data-theme="dark"]`): versão em fundo preto,
 *   que se funde à superfície escura. A troca é só CSS (ver `.ri-logo-*` em globals.css).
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
  const imgStyle: CSSProperties = {
    width: config.width,
    height: "auto",
    maxWidth: "100%",
  };

  return (
    <Tag
      className={className}
      aria-label={LOGO_PADRAO.ariaLabel}
      style={{
        ...LOGO_WRAPPER_STYLE,
        ...style,
      }}
    >
      <picture className="ri-logo-light">
        <source type="image/webp" srcSet={LOGO_ASSETS.wordmarkSrcSet} sizes={config.width} />
        <img
          src={LOGO_ASSETS.wordmark}
          alt={LOGO_PADRAO.ariaLabel}
          width={LOGO_DIMENSIONS.wordmark.width}
          height={LOGO_DIMENSIONS.wordmark.height}
          decoding="async"
          loading={size === "hero" ? "eager" : "lazy"}
          fetchPriority={size === "hero" ? "high" : "auto"}
          style={{ display: "block", ...imgStyle }}
        />
      </picture>
      <img
        className="ri-logo-dark"
        src={LOGO_ASSETS.wordmarkDark}
        srcSet={LOGO_ASSETS.wordmarkDarkSrcSet}
        sizes={config.width}
        alt=""
        aria-hidden="true"
        width={LOGO_DIMENSIONS.wordmarkDark.width}
        height={LOGO_DIMENSIONS.wordmarkDark.height}
        decoding="async"
        loading="lazy"
        style={imgStyle}
      />
    </Tag>
  );
}
