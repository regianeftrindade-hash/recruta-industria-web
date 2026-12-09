"use client";

import type { CSSProperties } from "react";
import { t } from "@/lib/i18n/translate";

type HomePasswordEyeProps = {
  visible: boolean;
  disabled?: boolean;
  onToggle: () => void;
  className?: string;
  /** Estilo inline para telas sem classe própria (ex.: cadastro de empresa). */
  style?: CSSProperties;
  /** Rótulos acessíveis; padrão: "Mostrar senha" / "Ocultar senha" traduzidos. */
  showLabel?: string;
  hideLabel?: string;
  /** id do input controlado (aria-controls). */
  controls?: string;
  iconSize?: number;
};

/** Estilo padrão do olho sobreposto ao campo (posição absoluta à direita). */
export const PASSWORD_EYE_INLINE_STYLE: CSSProperties = {
  position: "absolute",
  top: "50%",
  right: 8,
  transform: "translateY(-50%)",
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  width: 36,
  height: 36,
  padding: 0,
  border: "none",
  borderRadius: 8,
  background: "transparent",
  color: "#6E7884",
  cursor: "pointer",
};

/** Botão mostrar/ocultar senha reutilizado na home, login e cadastros. */
export default function HomePasswordEye({
  visible,
  disabled,
  onToggle,
  className,
  style,
  showLabel,
  hideLabel,
  controls,
  iconSize = 16,
}: HomePasswordEyeProps) {
  const label = visible
    ? hideLabel ?? t("registration.simple.hidePassword")
    : showLabel ?? t("registration.simple.showPassword");
  return (
    <button
      type="button"
      className={className}
      style={style}
      onClick={onToggle}
      aria-label={label}
      title={label}
      aria-pressed={visible}
      aria-controls={controls}
      disabled={disabled}
    >
      {visible ? (
        <svg viewBox="0 0 24 24" width={iconSize} height={iconSize} aria-hidden fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
          <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
          <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" />
          <line x1="1" y1="1" x2="23" y2="23" />
        </svg>
      ) : (
        <svg viewBox="0 0 24 24" width={iconSize} height={iconSize} aria-hidden fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
          <circle cx="12" cy="12" r="3" />
        </svg>
      )}
    </button>
  );
}
