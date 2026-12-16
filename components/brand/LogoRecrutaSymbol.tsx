import type { CSSProperties } from "react";
import {
  LOGO_ASSETS,
  LOGO_DIMENSIONS,
  LOGO_PADRAO,
  LOGO_PLATE_STYLE,
  LOGO_WRAPPER_STYLE,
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
};

/**
 * Símbolo oficial RecruitInd (engrenagem + monograma).
 * Use em favicon, ícone de app e onde só o símbolo for necessário.
 */
export default function LogoRecrutaSymbol({
  size = LOGO_PADRAO.defaultSymbolSize,
  depth: _depth = LOGO_PADRAO.depth,
  className,
  style,
  label = LOGO_PADRAO.ariaLabel,
}: Props) {
  const width = SYMBOL_SIZES[size];

  return (
    <span
      className={className}
      aria-label={label}
      role="img"
      style={{ ...LOGO_WRAPPER_STYLE, ...LOGO_PLATE_STYLE, ...style }}
    >
      <img
        src={LOGO_ASSETS.symbol}
        alt={label}
        width={LOGO_DIMENSIONS.symbol.width}
        height={LOGO_DIMENSIONS.symbol.height}
        decoding="async"
        style={{
          display: "block",
          height: width,
          width: "auto",
        }}
      />
    </span>
  );
}
