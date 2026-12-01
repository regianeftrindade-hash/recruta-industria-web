"use client";
import { localizeServerText } from "@/lib/i18n/server-text";
import { exactUi } from "@/lib/i18n/exact-ui";

import React, { useState } from "react";
import { DASH } from "@/lib/dashboard-theme";
import { btnGoldStyle } from "@/lib/button-3d";

type Props = {
  /** compact = botão pequeno no header empresa */
  variant?: "compact" | "card";
};

/**
 * Exclusão da própria conta (profissional ou empresa).
 * Exige digitar EXCLUIR; chama POST /api/account/delete e redireciona para a home.
 */
export default function DeleteAccountControl({ variant = "card" }: Props) {
  const [open, setOpen] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canSubmit = confirmText.trim().toUpperCase() === "EXCLUIR" && !loading;

  const reset = () => {
    setOpen(false);
    setConfirmText("");
    setError(null);
    setLoading(false);
  };

  const handleDelete = async () => {
    if (!canSubmit) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/account/delete", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirm: "EXCLUIR" }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string; success?: boolean };
      if (!res.ok || !data.success) {
        setError(localizeServerText(data.error) || exactUi("Não foi possível excluir o cadastro."));
        setLoading(false);
        return;
      }
      window.location.href = "/api/auth/logout?redirect=/";
    } catch {
      setError(exactUi("Erro de rede ao excluir o cadastro."));
      setLoading(false);
    }
  };

  const triggerStyle: React.CSSProperties = {
    ...btnGoldStyle,
    padding: variant === "compact" ? "6px 10px" : "8px 12px",
    fontSize: variant === "compact" ? 10 : 12,
    background: "linear-gradient(180deg, #FFFFFF 0%, #FCFCFE 6%, #E6E5E7 14%, #CAC9CC 24%, #B3B2B4 34%, #F5F4F6 44%, #C5C4C6 54%, #A9A6A8 64%, #E6E5E7 76%, #B3B2B4 88%, #CAC9CC 100%)",
    color: "#000",
    border: "2px solid #6B3F24",
    borderRadius: 8,
    flexShrink: 0,
    lineHeight: 1.2,
  };

  return (
    <div style={{ position: "relative" }}>
      {!open ? (
        <button type="button" onClick={() => setOpen(true)} style={triggerStyle}>{exactUi("Excluir cadastro")}</button>
      ) : (
        <div
          role="dialog"
          aria-label={exactUi("Confirmar exclusão de cadastro")}
          style={{
            padding: 12,
            borderRadius: 10,
            border: `1px solid rgba(229, 57, 53, 0.55)`,
            background: "rgba(20, 20, 20, 0.92)",
            minWidth: variant === "compact" ? 260 : "100%",
            maxWidth: 360,
            boxSizing: "border-box",
            ...(variant === "compact"
              ? {
                  position: "absolute",
                  right: 0,
                  top: "100%",
                  marginTop: 8,
                  zIndex: 40,
                  boxShadow: "0 8px 24px rgba(0,0,0,0.45)",
                }
              : { marginTop: 10 }),
          }}
        >
          <p style={{ margin: "0 0 8px", fontSize: 12, color: DASH.text || "#F2F2F2", lineHeight: 1.45 }}>
            Isso apaga permanentemente sua conta e dados. Digite <strong>EXCLUIR</strong> para confirmar.
          </p>
          <label htmlFor="delete-account-confirm" style={{ display: "block", fontSize: 10, color: DASH.muted, marginBottom: 4 }}>{exactUi("Confirmação")}</label>
          <input
            id="delete-account-confirm"
            type="text"
            autoComplete="off"
            placeholder="EXCLUIR"
            value={confirmText}
            onChange={(e) => setConfirmText(e.target.value)}
            disabled={loading}
            style={{
              width: "100%",
              boxSizing: "border-box",
              padding: "8px 10px",
              borderRadius: 8,
              border: `1px solid ${DASH.border}`,
              background: "#F3E6C8",
              color: "#414141",
              fontSize: 13,
              marginBottom: 8,
            }}
          />
          {error && (
            <p style={{ margin: "0 0 8px", fontSize: 11, color: "#ffcdd2", lineHeight: 1.4 }}>{error}</p>
          )}
          <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", flexWrap: "wrap" }}>
            <button
              type="button"
              onClick={reset}
              disabled={loading}
              style={{
                padding: "6px 10px",
                fontSize: 11,
                fontWeight: 600,
                color: DASH.muted,
                background: "transparent",
                border: `1px solid ${DASH.border}`,
                borderRadius: 8,
                cursor: loading ? "wait" : "pointer",
              }}
            >{exactUi("Cancelar")}</button>
            <button
              type="button"
              onClick={() => void handleDelete()}
              disabled={!canSubmit}
              style={{
                padding: "6px 10px",
                fontSize: 11,
                fontWeight: 700,
                color: canSubmit ? "#fff" : "#888",
                background: canSubmit ? "#c62828" : "rgba(198, 40, 40, 0.35)",
                border: "1px solid #b71c1c",
                borderRadius: 8,
                cursor: canSubmit ? "pointer" : "not-allowed",
              }}
            >
              {loading ? exactUi("Excluindo…") : exactUi("Excluir definitivamente")}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
