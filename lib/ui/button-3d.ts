import type { CSSProperties } from "react";
import {
  STEEL_BUTTON_TEXT,
  STEEL_GRADIENT,
  STEEL_GRADIENT_DISABLED,
  STEEL_GRADIENT_MUTED,
} from "@/lib/theme";

/** Sombras 3D — cinza médio-claro com relevo */
export const BUTTON_3D_GOLD_SHADOW =
  "inset 0 1px 0 rgba(255,255,255,0.75), inset 0 4px 6px rgba(255,255,255,0.28), inset 0 -1px 2px rgba(70,80,90,0.18), 0 3px 0 #8B929A, 0 7px 14px rgba(40,50,60,0.18)";

/** Estado afundado (clique) */
export const BUTTON_3D_GOLD_SHADOW_ACTIVE =
  "inset 0 2px 4px rgba(70,80,90,0.28), 0 1px 0 #6E7884";

/** @deprecated Preferir goldButton3DStyle */
export const BUTTON_3D_OUTLINE_SHADOW = BUTTON_3D_GOLD_SHADOW;

/** @deprecated Preferir goldButton3DStyle */
export const BUTTON_3D_DARK_SHADOW = BUTTON_3D_GOLD_SHADOW;

/** Botão aço cinza com relevo 3D — padrão único do site */
export const goldButton3DStyle: CSSProperties = {
  background: STEEL_GRADIENT,
  color: STEEL_BUTTON_TEXT,
  border: "2px solid #6E7884",
  fontWeight: 600,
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
  color: "#414141",
  border: "2px solid #9AA3AD",
  boxShadow: "inset 0 1px 0 rgba(255,255,255,0.45), 0 1px 0 #8B929A",
  cursor: "not-allowed",
  opacity: 0.75,
};

/** Estado inativo de toggle */
export const goldButton3DMutedStyle: CSSProperties = {
  background: STEEL_GRADIENT_MUTED,
  color: STEEL_BUTTON_TEXT,
  border: "2px solid #6E7884",
  fontWeight: 600,
  cursor: "pointer",
  boxShadow: BUTTON_3D_GOLD_SHADOW,
  borderRadius: 8,
};

/** Alias — secundário também é aço 3D */
export const outlineButton3DStyle: CSSProperties = {
  ...goldButton3DStyle,
};
