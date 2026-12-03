"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CONTROLLER_PUBLIC_LINE } from "@/lib/legal/controller-identity";
import { t } from "@/lib/i18n/translate";
import { activeBrandName } from "@/lib/site/brand";
import { siteEmails } from "@/lib/site/emails";

export default function SiteEmailFooter() {
  const pathname = usePathname();
  if (pathname === "/") return null;

  const contact = siteEmails().contact;
  const brand = activeBrandName();

  return (
    <footer
      style={{
        padding: "12px 16px 16px",
        textAlign: "center",
        background: "#E8EAED",
        borderTop: "1px solid rgba(74, 85, 96, 0.65)",
      }}
    >
      <div style={{ marginBottom: 8 }}>
        <a
          href={`mailto:${contact}`}
          style={{
            color: "#414141",
            fontSize: "0.84rem",
            textDecoration: "none",
          }}
        >
          {contact}
        </a>
      </div>
      <p
        style={{
          margin: "0 0 8px",
          color: "#414141",
          fontSize: "0.72rem",
        }}
      >
        {brand} · {CONTROLLER_PUBLIC_LINE}
      </p>
      <nav
        aria-label={t("legal.termsOfUse")}
        style={{ fontSize: "0.72rem", color: "#414141" }}
      >
        <Link href="/termos/uso" style={{ color: "#414141", textDecoration: "none" }}>
          {t("legal.linkTermsOfUse")}
        </Link>
        {" · "}
        <Link href="/termos/privacidade" style={{ color: "#414141", textDecoration: "none" }}>
          {t("legal.linkPrivacy")}
        </Link>
        {" · "}
        <button
          type="button"
          onClick={() => {
            try {
              window.dispatchEvent(new Event("ri-open-cookie-settings"));
            } catch {
              // ignore
            }
          }}
          style={{
            color: "#414141",
            background: "none",
            border: "none",
            padding: 0,
            font: "inherit",
            cursor: "pointer",
            textDecoration: "underline",
          }}
        >
          {t("privacy.cookieSettings")}
        </button>
      </nav>
    </footer>
  );
}
