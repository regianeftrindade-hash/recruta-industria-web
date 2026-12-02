"use client";
import { exactUi } from "@/lib/i18n/exact-ui";

import { DASH } from "@/lib/dashboard-theme";
import { btnGoldStyle as btnGold } from "@/lib/button-3d";

type Props = {
  overlay: boolean;
  overlayPip: boolean;
  minimized: boolean;
  onToggleOverlay: () => void;
  onToggleMinimized: () => void;
};

/** Botões Sobrepor / minimizar do PIP. */
export default function PlatformVideoCallChromeControls({
  overlay,
  overlayPip,
  minimized,
  onToggleOverlay,
  onToggleMinimized,
}: Props) {
  return (
    <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
      <button
        type="button"
        onClick={onToggleOverlay}
        style={{
          ...btnGold,
          padding: overlayPip ? "4px 8px" : "5px 10px",
          fontSize: overlayPip ? 9 : 10,
          background: "radial-gradient(ellipse 120% 55% at 50% 0%, rgba(255,255,255,0.55) 0%, transparent 50%), linear-gradient(180deg, #F2F4F6 0%, #D5D8DD 48%, #B0B7C0 100%)",
          color: "#000",
          border: "2px solid #4A5560",
          borderRadius: 14,
        }}
        title={exactUi("Mantém o vídeo no lugar enquanto você rola a página")}
      >
        {overlay ? (overlayPip ? exactUi("Fixo") : exactUi("Fixo ✓")) : exactUi("Sobrepor")}
      </button>
      {overlay && (
        <button
          type="button"
          onClick={onToggleMinimized}
          style={{
            background: "transparent",
            border: `2px solid #4A5560`,
            color: DASH.gold,
            borderRadius: 8,
            padding: overlayPip ? "4px 6px" : "5px 8px",
            fontSize: overlayPip ? 9 : 10,
            cursor: "pointer",
          }}
        >
          {minimized ? "+" : "−"}
        </button>
      )}
    </div>
  );
}
