"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { t } from "@/lib/i18n/translate";
import {
  COOKIE_CONSENT_NAME,
  type CookieConsentLevel,
  readBrowserCookieConsent,
  writeBrowserCookieConsent,
} from "@/lib/privacy/cookie-consent";

/**
 * Banner mínimo e compacto: essenciais sempre; marketing (Google Ads) só com opt-in.
 * Dispara evento para o GoogleAdsLoader reagir sem reload.
 */
export default function CookieConsentBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    setVisible(readBrowserCookieConsent() == null);
    function onReopen() {
      setVisible(true);
    }
    window.addEventListener("ri-open-cookie-settings", onReopen);
    return () => window.removeEventListener("ri-open-cookie-settings", onReopen);
  }, []);

  function choose(level: CookieConsentLevel) {
    writeBrowserCookieConsent(level);
    setVisible(false);
    try {
      window.dispatchEvent(
        new CustomEvent("ri-cookie-consent", { detail: { level } }),
      );
    } catch {
      // ignore
    }
  }

  if (!visible) return null;

  return (
    <div
      role="dialog"
      aria-label={t("privacy.cookieBannerTitle")}
      aria-describedby="ri-cookie-consent-desc"
      style={{
        position: "fixed",
        zIndex: 10000,
        left: 10,
        right: 10,
        bottom: 10,
        maxWidth: 720,
        margin: "0 auto",
        padding: "10px 12px",
        borderRadius: 10,
        background: "rgba(243, 230, 200, 0.97)",
        border: "1px solid rgba(141, 107, 31, 0.55)",
        color: "#414141",
        boxShadow: "0 6px 18px rgba(0,0,0,0.14)",
        display: "flex",
        flexWrap: "wrap",
        alignItems: "center",
        gap: "8px 12px",
      }}
    >
      <p
        id="ri-cookie-consent-desc"
        style={{
          margin: 0,
          flex: "1 1 220px",
          fontSize: "0.78rem",
          lineHeight: 1.35,
          minWidth: 0,
        }}
      >
        {t("privacy.cookieBannerBody")}{" "}
        <Link href="/termos/privacidade" style={{ color: "#414141", fontWeight: 650 }}>
          {t("legal.linkPrivacy")}
        </Link>
        .
      </p>
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: 6,
          flex: "0 1 auto",
          marginLeft: "auto",
        }}
      >
        <button
          type="button"
          onClick={() => choose("essential")}
          style={{
            padding: "7px 12px",
            borderRadius: 8,
            border: "2px solid #6B3F24",
            background: "linear-gradient(180deg, #FFFFFF 0%, #F7F6F8 8%, #E5E2E4 16%, #C4BDBB 26%, #8F8A88 38%, #6A6664 46%, #A8A3A1 56%, #EDEBED 70%, #FFFFFF 82%, #C9C3C1 92%, #8A8583 100%)",
            color: "#414141",
            fontWeight: 700,
            fontSize: "0.8rem",
            cursor: "pointer",
            whiteSpace: "nowrap",
          }}
        >
          {t("privacy.cookieEssentialOnly")}
        </button>
        <button
          type="button"
          onClick={() => choose("marketing")}
          data-consent={COOKIE_CONSENT_NAME}
          style={{
            padding: "7px 12px",
            borderRadius: 8,
            border: "1.5px solid rgba(141, 107, 31, 0.65)",
            background: "#E8D5A3",
            color: "#414141",
            fontWeight: 600,
            fontSize: "0.8rem",
            cursor: "pointer",
            whiteSpace: "nowrap",
          }}
        >
          {t("privacy.cookieAcceptMarketing")}
        </button>
      </div>
    </div>
  );
}
