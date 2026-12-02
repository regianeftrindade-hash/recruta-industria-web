import type { CSSProperties } from "react";
import {
  COLORS,
  STEEL_GRADIENT,
  STEEL_GRADIENT_DISABLED,
  STEEL_GRADIENT_MUTED,
} from "@/lib/theme";

/** Sombras 3D — aço claro (sem fundo quase preto) */
export const BUTTON_3D_GOLD_SHADOW =
  "inset 0 1px 0 rgba(255,255,255,0.85), inset 0 5px 8px rgba(255,255,255,0.35), inset 0 -1px 1px rgba(90,100,110,0.18), 0 3px 0 #8B929A, 0 8px 14px rgba(40,50,60,0.16)";

export const BUTTON_3D_GOLD_SHADOW_ACTIVE =
  "inset 0 2px 3px rgba(90,100,110,0.22), 0 1px 0 #8B929A";

/** @deprecated Preferir goldButton3DStyle */
export const BUTTON_3D_OUTLINE_SHADOW = BUTTON_3D_GOLD_SHADOW;

/** @deprecated Preferir goldButton3DStyle */
export const BUTTON_3D_DARK_SHADOW = BUTTON_3D_GOLD_SHADOW;

/** Botão aço claro com relevo 3D — padrão único do site */
export const goldButton3DStyle: CSSProperties = {
  background: STEEL_GRADIENT,
  color: COLORS.tinta,
  border: "2px solid #4A5560",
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
  color: COLORS.branco,
  border: "2px solid #8A939E",
  boxShadow: "inset 0 1px 0 rgba(255, 255, 255, 0.5), 0 1px 0 #8B929A",
  cursor: "not-allowed",
  opacity: 0.75,
};

/** Estado inativo de toggle */
export const goldButton3DMutedStyle: CSSProperties = {
  background: STEEL_GRADIENT_MUTED,
  color: COLORS.tinta,
  border: "2px solid #4A5560",
  fontWeight: 600,
  cursor: "pointer",
  boxShadow: BUTTON_3D_GOLD_SHADOW,
  borderRadius: 8,
};

/** Alias — secundário também é aço 3D */
export const outlineButton3DStyle: CSSProperties = {
  ...goldButton3DStyle,
};
