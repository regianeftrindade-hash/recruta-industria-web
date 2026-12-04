import type { CSSProperties } from "react";
import {
  COLORS,
  STEEL_BUTTON_TEXT,
  STEEL_GRADIENT,
  STEEL_GRADIENT_DISABLED,
  STEEL_GRADIENT_MUTED,
} from "@/lib/theme";

/** Sombras 3D — aço escuro com relevo e “borda” inferior */
export const BUTTON_3D_GOLD_SHADOW =
  "inset 0 1px 0 rgba(255,255,255,0.35), inset 0 4px 6px rgba(255,255,255,0.12), inset 0 -2px 3px rgba(0,0,0,0.28), 0 4px 0 #2A3238, 0 8px 16px rgba(20,24,28,0.35)";

/** Estado afundado (clique) */
export const BUTTON_3D_GOLD_SHADOW_ACTIVE =
  "inset 0 3px 6px rgba(0,0,0,0.45), inset 0 1px 0 rgba(255,255,255,0.08), 0 1px 0 #1A1F24";

/** @deprecated Preferir goldButton3DStyle */
export const BUTTON_3D_OUTLINE_SHADOW = BUTTON_3D_GOLD_SHADOW;

/** @deprecated Preferir goldButton3DStyle */
export const BUTTON_3D_DARK_SHADOW = BUTTON_3D_GOLD_SHADOW;

/** Botão aço escuro com relevo 3D — padrão único do site */
export const goldButton3DStyle: CSSProperties = {
  background: STEEL_GRADIENT,
  color: STEEL_BUTTON_TEXT,
  border: "2px solid #2A3238",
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
  color: "#E8EAED",
  border: "2px solid #4A5560",
  boxShadow: "inset 0 1px 0 rgba(255,255,255,0.2), 0 1px 0 #3A424A",
  cursor: "not-allowed",
  opacity: 0.7,
};

/** Estado inativo de toggle */
export const goldButton3DMutedStyle: CSSProperties = {
  background: STEEL_GRADIENT_MUTED,
  color: STEEL_BUTTON_TEXT,
  border: "2px solid #2A3238",
  fontWeight: 600,
  cursor: "pointer",
  boxShadow: BUTTON_3D_GOLD_SHADOW,
  borderRadius: 8,
};

/** Alias — secundário também é aço 3D */
export const outlineButton3DStyle: CSSProperties = {
  ...goldButton3DStyle,
};
