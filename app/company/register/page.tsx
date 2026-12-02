"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { t } from "@/lib/i18n/translate";
import { localizeServerText } from "@/lib/i18n/server-text";
import RegistrationCountryField from "@/components/identity/RegistrationCountryField";
import LocationFields from "@/components/geo/LocationFields";
import { AuthAtmosphere } from "@/components/shared/AuthAtmosphere";
import LogoRecruta from "@/app/components/LogoRecruta";
import layout from "./cadastro-empresa.module.css";

/**
 * Cadastro de empresa — Brasil (CNPJ/CPF) e internacional (sem documentos BR).
 */
function CadastroEmpresaForm({ incorporado = false }: { incorporado?: boolean }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isEdit = incorporado || searchParams.get("edit") === "1";

  const [pais, setPais] = useState("BR");
  const [nome, setNome] = useState("");
  const [responsavelNome, setResponsavelNome] = useState("");
  const [email, setEmail] = useState("");
  const [emailCorporativo, setEmailCorporativo] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [telefone, setTelefone] = useState("");
  const [cnpj, setCnpj] = useState("");
  const [responsavelCpf, setResponsavelCpf] = useState("");
  const [endereco, setEndereco] = useState("");
  const [estado, setEstado] = useState("");
  const [cidade, setCidade] = useState("");
  const [aceitoPrivacidade, setAceitoPrivacidade] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");

  const isBrazil = pais === "BR";

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setOk("");
    if (!nome.trim()) {
      setError(t("registration.ui.informe-a-razao-social-da-empresa"));
      return;
    }
    if (!responsavelNome.trim()) {
      setError(t("registration.ui.nome-do-responsavel-e-obrigatorio"));
      return;
    }
    if (!email.trim()) {
      setError(t("registration.ui.informe-o-e-mail-pessoal-de-login"));
      return;
    }
    if (!isEdit && (!password || password !== confirmPassword)) {
      setError(t("registration.simple.passwordMismatch"));
      return;
    }
    if (isBrazil && !cnpj.replace(/\D/g, "")) {
      setError(t("registration.ui.cnpj-invalido"));
      return;
    }
    if (isBrazil && !responsavelCpf.replace(/\D/g, "")) {
      setError(t("registration.ui.cpf-do-responsavel-invalido"));
      return;
    }
    if (!isBrazil && telefone && !telefone.trim().startsWith("+")) {
      setError(t("registration.company.phoneIntlError"));
      return;
    }
    if (!isEdit && !aceitoPrivacidade) {
      setError(t("privacy.acceptRequired"));
      return;
    }

    setLoading(true);
    try {
      const body: Record<string, unknown> = {
        userType: "company",
        countryCode: pais,
        name: nome.trim(),
        responsavelNome: responsavelNome.trim(),
        email: email.trim().toLowerCase(),
        // Confirmação é do e-mail pessoal (login). Corporativo opcional só como contato.
        emailCorporativo: emailCorporativo.trim().toLowerCase(),
        telefone: telefone.trim(),
        endereco: endereco.trim(),
        estado: estado.trim(),
        cidade: cidade.trim(),
        password,
        confirmPassword,
      };
      if (isBrazil) {
        body.cnpj = cnpj.replace(/\D/g, "");
        body.responsavelCpf = responsavelCpf.replace(/\D/g, "");
      }

      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(localizeServerText(data?.error) || data?.error || t("registration.simple.createFailed"));
        setLoading(false);
        return;
      }
      setOk(t("registration.company.createdLoginHint"));
      if (!incorporado) {
        setTimeout(() => router.push("/login?tipo=empresa"), 1200);
      }
    } catch {
      setError(t("registration.simple.networkError"));
    } finally {
      setLoading(false);
    }
  };

  const field = {
    width: "100%",
    padding: "10px 12px",
    borderRadius: 8,
    border: "2px solid #4A5560",
    background: "#E8EAED",
    color: "#414141",
    marginBottom: 12,
    boxSizing: "border-box" as const,
  };
  const label = { display: "block", fontWeight: 600, marginBottom: 4, color: "#414141", fontSize: 13 };

  return (
    <div
      style={{
        position: "relative",
        minHeight: incorporado ? undefined : "100vh",
        background: "#E8EAED",
        color: "#414141",
        padding: incorporado ? "16px" : "32px 16px",
      }}
    >
      {!incorporado ? <AuthAtmosphere /> : null}
      <div style={{ position: "relative", zIndex: 1, maxWidth: 560, margin: "0 auto" }}>
        {!incorporado ? (
          <nav className={layout.voltarHome} aria-label={t("registration.ui.voltar-a-pagina-inicial")}>
            <Link href="/" className={layout.voltarHomeLink}>
              {t("registration.ui.voltar-a-pagina-inicial")}
            </Link>
          </nav>
        ) : null}
        <div style={{ textAlign: "center", marginBottom: 20 }}>
          {!incorporado ? <LogoRecruta /> : null}
          <h1 style={{ color: "#6E7884", margin: "12px 0 4px" }}>{t("registration.ui.cadastro-empresa")}</h1>
          <p style={{ fontSize: 13, opacity: 0.85 }}>
            {isBrazil
              ? t("registration.company.brDocumentsHint")
              : t("registration.company.intlDocumentsHint")}
          </p>
        </div>

        <form onSubmit={submit} style={{ background: "#D5D8DD", border: "1px solid rgba(110,120,132,0.7)", borderRadius: 16, padding: 20 }}>
          <RegistrationCountryField
            id="empresa-pais"
            value={pais}
            onChange={(next) => {
              setPais(next);
              setEstado("");
              setCidade("");
            }}
          />

          <LocationFields
            showCountry={false}
            className={layout.geoRow}
            labelClassName={layout.geoLabel}
            selectClassName={layout.geoControl}
            value={{ countryCode: pais, stateCode: estado, city: cidade }}
            onChange={(next) => {
              setEstado(next.stateCode);
              setCidade(next.city);
            }}
          />

          <label style={label} htmlFor="empresa-razao-social">{t("registration.ui.razao-social")}</label>
          <input id="empresa-razao-social" name="organization" autoComplete="organization" style={field} value={nome} onChange={(e) => setNome(e.target.value)} required />

          <label style={label} htmlFor="empresa-responsavel">{t("registration.ui.nome-do-responsavel")}</label>
          <input id="empresa-responsavel" name="name" autoComplete="name" style={field} value={responsavelNome} onChange={(e) => setResponsavelNome(e.target.value)} required />

          <label style={label} htmlFor="empresa-email">{t("registration.simple.email")}</label>
          <input id="empresa-email" name="email" autoComplete="email" style={field} type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />

          <label style={label} htmlFor="empresa-email-corporativo">{t("registration.ui.email-corporativo-label")}</label>
          <input
            id="empresa-email-corporativo"
            name="email-corporativo"
            autoComplete="email"
            style={field}
            type="email"
            value={emailCorporativo}
            onChange={(e) => setEmailCorporativo(e.target.value)}
            placeholder={email || "company@example.com"}
          />

          <label style={label} htmlFor="empresa-telefone">
            {isBrazil ? t("registration.simple.phone") : t("registration.company.phoneIntlLabel")}
          </label>
          <input
            id="empresa-telefone"
            name="tel"
            autoComplete="tel"
            style={field}
            value={telefone}
            onChange={(e) => setTelefone(e.target.value)}
            placeholder={isBrazil ? "(11) 99999-9999" : "+351 912 345 678"}
          />

          <label style={label} htmlFor="empresa-endereco">{t("registration.ui.endereco")}</label>
          <input id="empresa-endereco" name="street-address" autoComplete="street-address" style={field} value={endereco} onChange={(e) => setEndereco(e.target.value)} />

          {isBrazil && (
            <>
              <label style={label} htmlFor="empresa-cnpj">{t("registration.ui.cnpj")}</label>
              <input id="empresa-cnpj" name="cnpj" autoComplete="off" style={field} value={cnpj} onChange={(e) => setCnpj(e.target.value)} placeholder="00.000.000/0000-00" required />
              <label style={label} htmlFor="empresa-cpf">{t("registration.ui.cpf-do-responsavel")}</label>
              <input id="empresa-cpf" name="cpf" autoComplete="off" style={field} value={responsavelCpf} onChange={(e) => setResponsavelCpf(e.target.value)} placeholder="000.000.000-00" required />
            </>
          )}

          {!isEdit && (
            <>
              <label style={label} htmlFor="empresa-senha">{t("registration.simple.password")}</label>
              <input id="empresa-senha" name="new-password" autoComplete="new-password" style={field} type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} />
              <label style={label} htmlFor="empresa-confirma-senha">{t("registration.simple.confirmPassword")}</label>
              <input id="empresa-confirma-senha" name="confirm-password" autoComplete="new-password" style={field} type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required minLength={8} />
            </>
          )}

          {error && (
            <p role="alert" aria-live="assertive" style={{ color: "#8B0000", fontSize: 13 }}>
              {error}
            </p>
          )}
          {ok && (
            <p role="status" aria-live="polite" style={{ color: "#2E7D32", fontSize: 13 }}>
              {ok}
            </p>
          )}

          {!isEdit ? (
            <label style={{ display: "flex", gap: 8, alignItems: "flex-start", margin: "8px 0 4px", fontSize: 12, lineHeight: 1.4 }}>
              <input
                type="checkbox"
                checked={aceitoPrivacidade}
                onChange={(e) => setAceitoPrivacidade(e.target.checked)}
                required
                style={{ marginTop: 2 }}
              />
              <span>
                {t("privacy.acceptPrefix")}{" "}
                <Link href="/termos/uso" style={{ color: "#414141" }}>
                  {t("legal.linkTermsOfUse")}
                </Link>
                {" · "}
                <Link href="/termos/privacidade" style={{ color: "#414141" }}>
                  {t("legal.linkPrivacy")}
                </Link>
              </span>
            </label>
          ) : null}

          <button
            type="submit"
            disabled={loading}
            style={{
              width: "100%",
              marginTop: 8,
              padding: 14,
              borderRadius: 12,
              border: "2px solid #4A5560",
              background: "radial-gradient(ellipse 120% 55% at 50% 0%, rgba(255,255,255,0.55) 0%, transparent 50%), linear-gradient(180deg, #F2F4F6 0%, #D5D8DD 48%, #B0B7C0 100%)",
              color: "#414141",
              fontWeight: 700,
              cursor: loading ? "wait" : "pointer",
            }}
          >
            {loading ? "…" : t("registration.simple.submit")}
          </button>

          <p style={{ marginTop: 14, fontSize: 12, lineHeight: 1.45, color: "#414141" }}>
            {t("legal.registrationLinksHint")}{" "}
            <Link href="/termos/uso" style={{ color: "#414141" }}>
              {t("legal.linkTermsOfUse")}
            </Link>
            {" · "}
            <Link href="/termos/privacidade" style={{ color: "#414141" }}>
              {t("legal.linkPrivacy")}
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}

function CadastroEmpresaPageInner({ incorporado = false }: { incorporado?: boolean }) {
  return (
    <Suspense fallback={<div style={{ minHeight: incorporado ? 120 : "100vh", background: "#E8EAED" }} />}>
      <CadastroEmpresaForm incorporado={incorporado} />
    </Suspense>
  );
}

/** Default export: page + dashboard embed (`incorporado`). */
export default function CadastroEmpresa({ incorporado = false }: { incorporado?: boolean } = {}) {
  return <CadastroEmpresaPageInner incorporado={incorporado} />;
}
