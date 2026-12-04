import type { CSSProperties } from "react";
import {
  LOGO_ASSETS,
  LOGO_PADRAO,
  LOGO_SIZES,
  LOGO_WRAPPER_STYLE,
  type LogoSize,
} from "@/lib/logo-recruta";

interface LogoRecrutaProps {
  size?: LogoSize;
  as?: "h1" | "h2" | "div" | "span";
  /** Mantido por compatibilidade — a arte oficial já inclui o relevo 3D */
  depth?: boolean;
  style?: CSSProperties;
  className?: string;
}

/**
 * Logotipo oficial Recruta Indústria (imagem enviada pelo usuário).
 * Use em páginas, login, dashboards e cabeçalhos.
 */
const LOGO_DROP_SHADOW =
  "drop-shadow(0 2px 2px rgba(20, 24, 28, 0.28)) drop-shadow(0 8px 16px rgba(20, 24, 28, 0.22)) drop-shadow(0 1px 0 rgba(255, 255, 255, 0.35))";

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
        ...style,
      }}
    >
      <picture>
        <source srcSet={LOGO_ASSETS.wordmarkWebp} type="image/webp" />
        <img
          src={LOGO_ASSETS.wordmark}
          alt={LOGO_PADRAO.ariaLabel}
          width={989}
          height={425}
          decoding="async"
          loading={size === "hero" ? "eager" : "lazy"}
          fetchPriority={size === "hero" ? "high" : "auto"}
          style={{
            display: "block",
            width: config.width,
            height: "auto",
            maxWidth: "100%",
            filter: LOGO_DROP_SHADOW,
          }}
        />
      </picture>
    </Tag>
  );
}
