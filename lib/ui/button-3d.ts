import type { CSSProperties } from "react";
import { COLORS, GOLD_GRADIENT, GOLD_GRADIENT_DISABLED, GOLD_GRADIENT_MUTED } from "@/lib/theme";

/** Sombras 3D — alto relevo, sem encolher o botão */
export const BUTTON_3D_GOLD_SHADOW =
    "inset 0 1px 0 #F5E6D8, 0 4px 0 #5A321C, 0 8px 16px rgba(90, 50, 28, 0.38)";

export const BUTTON_3D_GOLD_SHADOW_ACTIVE =
    "inset 0 2px 4px rgba(90, 50, 28, 0.28), 0 1px 0 #5A321C";

/** @deprecated Preferir goldButton3DStyle — todos os botões são cobre 3D */
export const BUTTON_3D_OUTLINE_SHADOW = BUTTON_3D_GOLD_SHADOW;

/** @deprecated Preferir goldButton3DStyle */
export const BUTTON_3D_DARK_SHADOW = BUTTON_3D_GOLD_SHADOW;

/** Botão cobre com relevo 3D — padrão único do site (cor do logo) */
export const goldButton3DStyle: CSSProperties = {
    background: GOLD_GRADIENT,
    color: COLORS.tinta,
    border: "2px solid #6B3F24",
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
    background: GOLD_GRADIENT_DISABLED,
    color: COLORS.branco,
    border: "2px solid #6B3F24",
    boxShadow: "inset 0 1px 0 rgba(255, 255, 255, 0.08), 0 1px 0 #3a2a08",
    cursor: "not-allowed",
    opacity: 0.75,
};

/** Estado inativo de toggle (ainda cobre 3D, tom mais fechado) */
export const goldButton3DMutedStyle: CSSProperties = {
    background: GOLD_GRADIENT_MUTED,
    color: COLORS.branco,
    border: "2px solid #6B3F24",
    fontWeight: 700,
    cursor: "pointer",
    boxShadow: BUTTON_3D_GOLD_SHADOW,
    borderRadius: 8,
};

/** Alias — secundário também é cobre 3D */
export const outlineButton3DStyle: CSSProperties = {
    ...goldButton3DStyle,
};
