"use client";

import React, { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { t } from "@/lib/i18n/translate";
import { localizeServerText } from "@/lib/i18n/server-text";
import RegistrationCountryField from "@/components/identity/RegistrationCountryField";
import LocationFields from "@/components/geo/LocationFields";
import { AuthAtmosphere } from "@/components/shared/AuthAtmosphere";
import LogoRecruta from "@/app/components/LogoRecruta";
import HomePasswordEye, { PASSWORD_EYE_INLINE_STYLE } from "@/app/components/HomePasswordEye";
import layout from "./cadastro-empresa.module.css";
import styles from "@/app/professional/register/register.module.css";

/**
 * Cadastro de empresa — Brasil (CNPJ/CPF) e internacional (sem documentos BR).
 * Único campo de texto opcional: e-mail corporativo.
 * Anexos opcionais: logotipo, foto do responsável e cartão CNPJ.
 */
function CadastroEmpresaForm({ incorporado = false }: { incorporado?: boolean }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data: session, status: sessionStatus } = useSession();
  const isEdit = incorporado || searchParams.get("edit") === "1";

  const [pais, setPais] = useState("BR");
  const [nome, setNome] = useState("");
  const [responsavelNome, setResponsavelNome] = useState("");
  const [email, setEmail] = useState("");
  const [emailCorporativo, setEmailCorporativo] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [telefone, setTelefone] = useState("");
  const [cnpj, setCnpj] = useState("");
  const [responsavelCpf, setResponsavelCpf] = useState("");
  const [endereco, setEndereco] = useState("");
  const [estado, setEstado] = useState("");
  const [cidade, setCidade] = useState("");
  const [cartaoCnpjUrl, setCartaoCnpjUrl] = useState("");
  const [cartaoCnpjNome, setCartaoCnpjNome] = useState("");
  const [logoUrl, setLogoUrl] = useState("");
  const [fotoResponsavelUrl, setFotoResponsavelUrl] = useState("");
  const [enviandoCartao, setEnviandoCartao] = useState(false);
  const [enviandoLogo, setEnviandoLogo] = useState(false);
  const [enviandoFoto, setEnviandoFoto] = useState(false);
  const [aceitoPrivacidade, setAceitoPrivacidade] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");

  const cartaoInputRef = useRef<HTMLInputElement>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);
  const fotoInputRef = useRef<HTMLInputElement>(null);

  const isBrazil = pais === "BR";

  useEffect(() => {
    if (!isEdit || sessionStatus !== "authenticated" || !session?.user?.email) return;
    let cancelled = false;
    void fetch("/api/company/check-registration", { credentials: "include" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled || !data?.user) return;
        const userData = data.user as Record<string, unknown>;
        setEmail(String(session.user?.email || ""));
        if (userData.razaoSocial) setNome(String(userData.razaoSocial));
        if (userData.responsavelNome) setResponsavelNome(String(userData.responsavelNome));
        if (userData.emailCorporativo) setEmailCorporativo(String(userData.emailCorporativo));
        if (userData.telefone) setTelefone(String(userData.telefone));
        if (userData.endereco) setEndereco(String(userData.endereco));
        if (userData.estado) setEstado(String(userData.estado));
        if (userData.cidade) setCidade(String(userData.cidade));
        if (userData.countryCode) setPais(String(userData.countryCode).toUpperCase() || "BR");
        if (userData.cnpj) setCnpj(String(userData.cnpj));
        if (userData.responsavelCpf) setResponsavelCpf(String(userData.responsavelCpf));
        if (userData.cartaoCnpjUrl) {
          setCartaoCnpjUrl(String(userData.cartaoCnpjUrl));
          setCartaoCnpjNome(t("registration.ui.cartao-cnpj-enviado"));
        }
        if (userData.logoUrl) setLogoUrl(String(userData.logoUrl));
        if (userData.fotoResponsavelUrl) setFotoResponsavelUrl(String(userData.fotoResponsavelUrl));
      })
      .catch(() => {
        /* edição segue com campos vazios se a checagem falhar */
      });
    return () => {
      cancelled = true;
    };
  }, [isEdit, sessionStatus, session?.user?.email]);

  const reqLabel = (text: string) => `${text} *`;
  const optLabel = (text: string) => `${text} (${t("registration.ui.opcional")})`;

  const uploadFile = async (file: File, type: string): Promise<string | null> => {
    const body = new FormData();
    body.append("file", file);
    body.append("type", type);
    const res = await fetch("/api/upload", { method: "POST", body });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.file?.url) {
      setError(localizeServerText(data?.error) || data?.error || t("registration.ui.erro-ao-enviar-a-imagem"));
      return null;
    }
    return String(data.file.url);
  };

  const handleCartaoCnpjUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setEnviandoCartao(true);
    setError("");
    try {
      const url = await uploadFile(file, "company-cnpj");
      if (!url) return;
      setCartaoCnpjUrl(url);
      setCartaoCnpjNome(file.name);
    } catch {
      setError(t("registration.ui.erro-de-rede-ao-enviar-o-cartao-cnpj"));
    } finally {
      setEnviandoCartao(false);
      e.target.value = "";
    }
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError(t("registration.ui.erro-ao-enviar-a-imagem"));
      return;
    }
    setEnviandoLogo(true);
    setError("");
    try {
      const url = await uploadFile(file, "company-logo");
      if (url) setLogoUrl(url);
    } catch {
      setError(t("registration.ui.erro-de-rede-ao-enviar-o-logotipo"));
    } finally {
      setEnviandoLogo(false);
      e.target.value = "";
    }
  };

  const handleFotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError(t("registration.ui.erro-ao-enviar-a-imagem"));
      return;
    }
    setEnviandoFoto(true);
    setError("");
    try {
      const url = await uploadFile(file, "company-responsavel");
      if (url) setFotoResponsavelUrl(url);
    } catch {
      setError(t("registration.ui.erro-de-rede-ao-enviar-a-foto-do-responsavel"));
    } finally {
      setEnviandoFoto(false);
      e.target.value = "";
    }
  };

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
    if (!telefone.trim()) {
      setError(t("registration.ui.informe-um-telefone-valido-com-ddd"));
      return;
    }
    if (!endereco.trim()) {
      setError(t("registration.ui.complete-obrigatorios-etapa"));
      return;
    }
    if (!estado.trim() || !cidade.trim()) {
      setError(t("registration.ui.complete-obrigatorios-etapa"));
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
    if (!isBrazil && !telefone.trim().startsWith("+")) {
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
        nome: nome.trim(),
        responsavelNome: responsavelNome.trim(),
        email: email.trim().toLowerCase(),
        emailCorporativo: emailCorporativo.trim().toLowerCase(),
        telefone: telefone.trim(),
        endereco: endereco.trim(),
        estado: estado.trim(),
        cidade: cidade.trim(),
      };
      if (cartaoCnpjUrl) body.cartaoCnpjUrl = cartaoCnpjUrl;
      if (logoUrl) body.logoUrl = logoUrl;
      if (fotoResponsavelUrl) body.fotoResponsavelUrl = fotoResponsavelUrl;
      if (isBrazil) {
        body.cnpj = cnpj.replace(/\D/g, "");
        body.responsavelCpf = responsavelCpf.replace(/\D/g, "");
      }
      if (!isEdit) {
        body.password = password;
        body.confirmPassword = confirmPassword;
      }

      const res = await fetch(isEdit ? "/api/company/update-registration" : "/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(localizeServerText(data?.error) || data?.error || t("registration.simple.createFailed"));
        setLoading(false);
        return;
      }
      setOk(isEdit ? t("registration.ui.cadastro-atualizado-com-sucesso") : t("registration.company.createdLoginHint"));
      if (!incorporado && !isEdit) {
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
  const btnSteel = {
    padding: "8px 14px",
    borderRadius: 8,
    border: "2px solid #4A5560",
    background:
      "radial-gradient(ellipse 120% 55% at 50% 0%, rgba(255,255,255,0.55) 0%, transparent 50%), linear-gradient(180deg, #F2F4F6 0%, #D5D8DD 48%, #B0B7C0 100%)",
    color: "#414141",
    fontWeight: 700,
    cursor: "pointer" as const,
    fontSize: 12,
  };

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
          <h1 style={{ color: "#4A5560", margin: "12px 0 4px" }}>{t("registration.ui.cadastro-empresa")}</h1>
          <p style={{ fontSize: 13, opacity: 0.85 }}>
            {isBrazil
              ? t("registration.company.brDocumentsHint")
              : t("registration.company.intlDocumentsHint")}
          </p>
          <p style={{ fontSize: 12, marginTop: 6, color: "#4A5560" }}>
            {t("registration.ui.preenchimento-obrigatorio")} (*)
          </p>
          {!incorporado ? (
            <p style={{ fontSize: 13, marginTop: 6 }}>
              <Link href="/planos" target="_blank" rel="noopener" style={{ color: "#414141", fontWeight: 700 }}>
                {t("public.plans.registerLink")}
              </Link>
            </p>
          ) : null}
        </div>

        <form onSubmit={submit} style={{ background: "#D5D8DD", border: "1px solid rgba(110,120,132,0.7)", borderRadius: 16, padding: 20 }}>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12, marginBottom: 16 }}>
            <div className={styles.brandCircles} aria-hidden={!logoUrl && !fotoResponsavelUrl}>
              <div className={`${styles.logoCircle}${logoUrl ? ` ${styles.logoCircleFilled}` : ""}`}>
                {logoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={logoUrl} alt={t("registration.ui.logotipo-da-empresa")} />
                ) : (
                  <span className={styles.circlePlaceholder}>
                    {t("registration.ui.logo")}
                    <br />
                    {t("registration.ui.empresa")}
                  </span>
                )}
              </div>
              <div className={styles.fotoCircle}>
                {fotoResponsavelUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={fotoResponsavelUrl} alt={t("registration.ui.foto-do-responsavel")} />
                ) : (
                  <span className={styles.circlePlaceholder}>{t("registration.ui.foto")}</span>
                )}
              </div>
            </div>
            <div className={styles.brandActions}>
              <input ref={logoInputRef} type="file" accept="image/*" style={{ display: "none" }} onChange={(e) => void handleLogoUpload(e)} />
              <input ref={fotoInputRef} type="file" accept="image/*" style={{ display: "none" }} onChange={(e) => void handleFotoUpload(e)} />
              <button type="button" style={btnSteel} onClick={() => logoInputRef.current?.click()} disabled={enviandoLogo}>
                {enviandoLogo ? t("registration.ui.enviando") : logoUrl ? t("registration.ui.trocar-logotipo") : t("registration.ui.enviar-logotipo")}
              </button>
              <button type="button" style={btnSteel} onClick={() => fotoInputRef.current?.click()} disabled={enviandoFoto}>
                {enviandoFoto ? t("registration.ui.enviando") : fotoResponsavelUrl ? t("registration.ui.trocar-foto") : t("registration.ui.foto-do-responsavel")}
              </button>
            </div>
            <p className={styles.brandHint}>{t("registration.ui.opcional-logotipo")}</p>
          </div>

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
            required
          />

          <label style={label} htmlFor="empresa-razao-social">{reqLabel(t("registration.ui.razao-social"))}</label>
          <input id="empresa-razao-social" name="organization" autoComplete="organization" style={field} value={nome} onChange={(e) => setNome(e.target.value)} required />

          <label style={label} htmlFor="empresa-responsavel">{reqLabel(t("registration.ui.nome-do-responsavel"))}</label>
          <input id="empresa-responsavel" name="name" autoComplete="name" style={field} value={responsavelNome} onChange={(e) => setResponsavelNome(e.target.value)} required />

          <label style={label} htmlFor="empresa-email">{reqLabel(t("registration.simple.email"))}</label>
          <input
            id="empresa-email"
            name="email"
            autoComplete="email"
            style={field}
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            disabled={isEdit}
          />

          <label style={label} htmlFor="empresa-email-corporativo">{optLabel(t("registration.ui.email-corporativo-label"))}</label>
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
            {reqLabel(isBrazil ? t("registration.simple.phone") : t("registration.company.phoneIntlLabel"))}
          </label>
          <input
            id="empresa-telefone"
            name="tel"
            autoComplete="tel"
            style={field}
            value={telefone}
            onChange={(e) => setTelefone(e.target.value)}
            placeholder={isBrazil ? "(11) 99999-9999" : "+351 912 345 678"}
            required
          />

          <label style={label} htmlFor="empresa-endereco">{reqLabel(t("registration.ui.endereco"))}</label>
          <input id="empresa-endereco" name="street-address" autoComplete="street-address" style={field} value={endereco} onChange={(e) => setEndereco(e.target.value)} required />

          {isBrazil && (
            <>
              <label style={label} htmlFor="empresa-cnpj">{reqLabel(t("registration.ui.cnpj"))}</label>
              <input id="empresa-cnpj" name="cnpj" autoComplete="off" style={field} value={cnpj} onChange={(e) => setCnpj(e.target.value)} placeholder="00.000.000/0000-00" required />
              <label style={label} htmlFor="empresa-cpf">{reqLabel(t("registration.ui.cpf-do-responsavel"))}</label>
              <input id="empresa-cpf" name="cpf" autoComplete="off" style={field} value={responsavelCpf} onChange={(e) => setResponsavelCpf(e.target.value)} placeholder="000.000.000-00" required />

              <label style={label}>{optLabel(t("registration.ui.cartao-cnpj"))}</label>
              <div className={styles.anexoCampoInline} style={{ marginBottom: 12 }}>
                <div className={styles.anexoCampoInput}>
                  {cartaoCnpjNome ? (
                    <span className={styles.anexoCampoNome}>{cartaoCnpjNome}</span>
                  ) : (
                    <span className={styles.anexoCampoPlaceholder}>{t("registration.ui.nenhum-arquivo-selecionado")}</span>
                  )}
                </div>
                <button
                  type="button"
                  className={styles.anexoCampoBtn}
                  onClick={() => cartaoInputRef.current?.click()}
                  disabled={enviandoCartao}
                >
                  {enviandoCartao ? t("registration.ui.enviando") : cartaoCnpjUrl ? t("registration.ui.trocar") : t("registration.ui.selecionar")}
                </button>
              </div>
              <input
                ref={cartaoInputRef}
                type="file"
                accept=".pdf,.jpg,.jpeg,.png,.webp"
                style={{ display: "none" }}
                onChange={(e) => void handleCartaoCnpjUpload(e)}
              />
              {cartaoCnpjUrl && !enviandoCartao ? (
                <p style={{ margin: "-4px 0 12px", fontSize: 12, color: "#414141" }}>
                  ✓ {t("registration.ui.cartao-cnpj-enviado")}{" "}
                  <a href={cartaoCnpjUrl} target="_blank" rel="noreferrer" style={{ color: "#414141" }}>
                    {t("registration.ui.ver-arquivo")}
                  </a>
                </p>
              ) : null}
            </>
          )}

          {!isEdit && (
            <>
              <label style={label} htmlFor="empresa-senha">{reqLabel(t("registration.simple.password"))}</label>
              <div style={{ position: "relative", marginBottom: field.marginBottom }}>
                <input id="empresa-senha" name="new-password" autoComplete="new-password" style={{ ...field, marginBottom: 0, paddingRight: 46 }} type={showPassword ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} />
                <HomePasswordEye visible={showPassword} onToggle={() => setShowPassword((v) => !v)} style={PASSWORD_EYE_INLINE_STYLE} controls="empresa-senha" iconSize={20} />
              </div>
              <label style={label} htmlFor="empresa-confirma-senha">{reqLabel(t("registration.simple.confirmPassword"))}</label>
              <div style={{ position: "relative", marginBottom: field.marginBottom }}>
                <input id="empresa-confirma-senha" name="confirm-password" autoComplete="new-password" style={{ ...field, marginBottom: 0, paddingRight: 46 }} type={showConfirmPassword ? "text" : "password"} value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required minLength={8} />
                <HomePasswordEye visible={showConfirmPassword} onToggle={() => setShowConfirmPassword((v) => !v)} style={PASSWORD_EYE_INLINE_STYLE} controls="empresa-confirma-senha" iconSize={20} showLabel={t("registration.simple.showConfirm")} hideLabel={t("registration.simple.hideConfirm")} />
              </div>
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
            {loading ? "…" : isEdit ? t("registration.ui.salvar") : t("registration.simple.submit")}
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
