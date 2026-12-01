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
          background: "radial-gradient(ellipse 120% 55% at 50% 0%, rgba(255,255,255,0.32) 0%, transparent 52%), linear-gradient(180deg, #6E747C 0%, #3F454C 52%, #2A2E34 100%)",
          color: "#000",
          border: "2px solid #6B3F24",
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
            border: `2px solid #6B3F24`,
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
