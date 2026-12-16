import type { CSSProperties } from "react";
import {
  LOGO_ASSETS,
  LOGO_DIMENSIONS,
  LOGO_PADRAO,
  LOGO_WRAPPER_STYLE,
  SYMBOL_ASPECT,
  SYMBOL_SIZES,
  type SymbolSize,
} from "@/lib/logo-recruta";

type Props = {
  size?: SymbolSize;
  /** Mantido por compatibilidade */
  depth?: boolean;
  className?: string;
  style?: CSSProperties;
  label?: string;
  eager?: boolean;
};

/**
 * Símbolo oficial RecruitInd (engrenagem + monograma), SEM fundo, para qualquer tema.
 * É o logo usado em todo o site, exceto na home (que usa o logotipo completo).
 */
export default function LogoRecrutaSymbol({
  size = LOGO_PADRAO.defaultSymbolSize,
  depth: _depth = LOGO_PADRAO.depth,
  className,
  style,
  label = LOGO_PADRAO.ariaLabel,
  eager = false,
}: Props) {
  const height = SYMBOL_SIZES[size];

  return (
    <span
      className={className}
      style={{ ...LOGO_WRAPPER_STYLE, ...style }}
    >
      <picture>
        <source
          type="image/webp"
          srcSet={LOGO_ASSETS.symbolSrcSet}
          sizes={`calc(${height} * ${SYMBOL_ASPECT.toFixed(3)})`}
        />
        <img
          src={LOGO_ASSETS.symbol}
          alt={label}
          width={LOGO_DIMENSIONS.symbol.width}
          height={LOGO_DIMENSIONS.symbol.height}
          decoding="async"
          loading={eager ? "eager" : "lazy"}
          style={{ display: "block", height, width: "auto", maxWidth: "100%" }}
        />
      </picture>
    </span>
  );
}
