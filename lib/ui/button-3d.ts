import type { CSSProperties } from "react";
import {
  COLORS,
  STEEL_GRADIENT,
  STEEL_GRADIENT_DISABLED,
  STEEL_GRADIENT_MUTED,
} from "@/lib/theme";

/** Sombras 3D — aço claro polido, sem faixa preta */
export const BUTTON_3D_GOLD_SHADOW =
  "inset 0 2px 1px rgba(255,255,255,1), inset 0 6px 8px rgba(255,255,255,0.45), inset 0 -2px 2px rgba(90,100,110,0.22), 0 4px 0 #8A939E, 0 10px 18px rgba(70,80,90,0.28)";

export const BUTTON_3D_GOLD_SHADOW_ACTIVE =
  "inset 0 2px 4px rgba(90,100,110,0.28), 0 1px 0 #8A939E";

/** @deprecated Preferir goldButton3DStyle */
export const BUTTON_3D_OUTLINE_SHADOW = BUTTON_3D_GOLD_SHADOW;

/** @deprecated Preferir goldButton3DStyle */
export const BUTTON_3D_DARK_SHADOW = BUTTON_3D_GOLD_SHADOW;

/** Botão aço polido claro com relevo 3D — padrão único do site */
export const goldButton3DStyle: CSSProperties = {
  background: STEEL_GRADIENT,
  color: COLORS.tinta,
  border: "2px solid #8A939E",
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
  color: COLORS.branco,
  border: "2px solid #8A939E",
  boxShadow: "inset 0 1px 0 rgba(255, 255, 255, 0.5), 0 1px 0 #6E7884",
  cursor: "not-allowed",
  opacity: 0.75,
};

/** Estado inativo de toggle (aço mais fechado) */
export const goldButton3DMutedStyle: CSSProperties = {
  background: STEEL_GRADIENT_MUTED,
  color: COLORS.tinta,
  border: "2px solid #8A939E",
  fontWeight: 700,
  cursor: "pointer",
  boxShadow: BUTTON_3D_GOLD_SHADOW,
  borderRadius: 8,
};

/** Alias — secundário também é aço 3D */
export const outlineButton3DStyle: CSSProperties = {
  ...goldButton3DStyle,
};
