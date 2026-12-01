import type { CSSProperties } from "react";
import {
  COLORS,
  STEEL_GRADIENT,
  STEEL_GRADIENT_DISABLED,
  STEEL_GRADIENT_MUTED,
} from "@/lib/theme";

/** Sombras 3D — aço escuro polido (liso, sem faixas) */
export const BUTTON_3D_GOLD_SHADOW =
  "inset 0 1px 0 rgba(255,255,255,0.35), inset 0 6px 10px rgba(255,255,255,0.12), inset 0 -1px 2px rgba(0,0,0,0.35), 0 4px 0 #1A1D22, 0 10px 18px rgba(0,0,0,0.3)";

export const BUTTON_3D_GOLD_SHADOW_ACTIVE =
  "inset 0 2px 4px rgba(0,0,0,0.4), 0 1px 0 #1A1D22";

/** @deprecated Preferir goldButton3DStyle */
export const BUTTON_3D_OUTLINE_SHADOW = BUTTON_3D_GOLD_SHADOW;

/** @deprecated Preferir goldButton3DStyle */
export const BUTTON_3D_DARK_SHADOW = BUTTON_3D_GOLD_SHADOW;

/** Botão aço escuro polido com relevo 3D — padrão único do site */
export const goldButton3DStyle: CSSProperties = {
  background: STEEL_GRADIENT,
  color: COLORS.tinta,
  border: "2px solid #1F2328",
  fontWeight: 700,
  cursor: "pointer",
  boxShadow: BUTTON_3D_GOLD_SHADOW,
  borderRadius: 8,
};

/** Atalho usado nos dashboards */
export const btnGoldStyle: CSSProperties = {
  ...goldButton3DStyle,
  fontSize: 13,
};

export const goldButton3DDisabledStyle: CSSProperties = {
  background: STEEL_GRADIENT_DISABLED,
  color: "#C8CDD4",
  border: "2px solid #3A4048",
  boxShadow: "inset 0 1px 0 rgba(255, 255, 255, 0.12), 0 1px 0 #1A1D22",
  cursor: "not-allowed",
  opacity: 0.75,
};

/** Estado inativo de toggle */
export const goldButton3DMutedStyle: CSSProperties = {
  background: STEEL_GRADIENT_MUTED,
  color: COLORS.tinta,
  border: "2px solid #1F2328",
  fontWeight: 700,
  cursor: "pointer",
  boxShadow: BUTTON_3D_GOLD_SHADOW,
  borderRadius: 8,
};

/** Alias — secundário também é aço 3D */
export const outlineButton3DStyle: CSSProperties = {
  ...goldButton3DStyle,
};
