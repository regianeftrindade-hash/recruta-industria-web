"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import RegistrationCountryField from "@/components/identity/RegistrationCountryField";
import {
  isProfessionalAgeAllowed,
  professionalAgeGateErrorMessage,
} from "@/lib/privacy/age-gate";
import { validatePasswordStrength } from "@/lib/password-strength";
import { safeJobReturnPath } from "@/lib/jobs/public-job-link";
import { isValidCPF, isValidPhoneBR } from "@/lib/security";
import { t } from "@/lib/i18n/translate";
import styles from "./login.module.css";

const SIMPLE_STORAGE_KEY = "dadosCadastroSimples";

function chavePorEmail(base: string, email: string): string {
  const slug = email.toLowerCase().trim().replace(/[^a-z0-9]/g, "_");
  return `${base}__${slug}`;
}

function mascaraCpf(value: string): string {
  const digitos = value.replace(/\D/g, "").slice(0, 11);
  if (digitos.length <= 3) return digitos;
  if (digitos.length <= 6) return `${digitos.slice(0, 3)}.${digitos.slice(3)}`;
  if (digitos.length <= 9) return `${digitos.slice(0, 3)}.${digitos.slice(3, 6)}.${digitos.slice(6)}`;
  return `${digitos.slice(0, 3)}.${digitos.slice(3, 6)}.${digitos.slice(6, 9)}-${digitos.slice(9)}`;
}

function mascaraTelefone(value: string): string {
  const digitos = value.replace(/\D/g, "").slice(0, 11);
  if (digitos.length === 0) return "";
  if (digitos.length <= 2) return `(${digitos}`;
  if (digitos.length <= 7) return `(${digitos.slice(0, 2)}) ${digitos.slice(2)}`;
  return `(${digitos.slice(0, 2)}) ${digitos.slice(2, 7)}-${digitos.slice(7)}`;
}

export default function LoginQuickRegister({
  role,
  redirectTo,
}: {
  role: "professional" | "company";
  redirectTo: string | null;
}) {
  const router = useRouter();
  const [pais, setPais] = useState("BR");
  const [nome, setNome] = useState("");
  const [cpf, setCpf] = useState("");
  const [email, setEmail] = useState("");
  const [telefone, setTelefone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [aceitoPrivacidade, setAceitoPrivacidade] = useState(false);
  const [dataNascimento, setDataNascimento] = useState("");
  const [marketingConsent, setMarketingConsent] = useState(false);

  if (role === "company") {
    return (
      <div className={styles.card}>
        <div className={styles.loginHeader}>
          <p className={styles.subtitle}>
            <span className={styles.accessTag}>{t("surface.auth.register")}</span>
          </p>
        </div>
        <button
          type="button"
          className={styles.btnPrimary}
          onClick={() => router.push("/company/register")}
        >
          {t("surface.auth.register")}
        </button>
        <div className={styles.footer}>
          <Link href="/" className={styles.footerLink}>
            {t("surface.auth.backHome")}
          </Link>
        </div>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage("");

    if (!aceitoPrivacidade) {
      setErrorMessage(t("privacy.acceptRequired"));
      return;
    }

    const isBrazil = pais === "BR";
    const nomeTrim = nome.trim();
    const emailTrim = email.toLowerCase().trim();
    const cpfLimpo = cpf.replace(/\D/g, "");

    const ageGate = isProfessionalAgeAllowed(dataNascimento);
    if (!ageGate.ok) {
      setErrorMessage(professionalAgeGateErrorMessage(ageGate.reason));
      return;
    }

    if (nomeTrim.length < 2) {
      setErrorMessage(t("registration.simple.nameRequired"));
      return;
    }
    if (isBrazil) {
      if (!isValidCPF(cpfLimpo)) {
        setErrorMessage(t("registration.simple.cpfInvalid"));
        return;
      }
    } else if (cpfLimpo) {
      setErrorMessage(t("rest.cadastro.cpfBrazilOnly"));
      return;
    }
    if (!emailTrim.includes("@")) {
      setErrorMessage(t("registration.simple.emailInvalid"));
      return;
    }
    if (telefone) {
      if (isBrazil) {
        if (!isValidPhoneBR(telefone)) {
          setErrorMessage(t("registration.simple.phoneInvalid"));
          return;
        }
      } else if (!telefone.trim().startsWith("+")) {
        setErrorMessage(t("rest.cadastro.phoneIntl"));
        return;
      }
    }
    if (password !== confirmPassword) {
      setErrorMessage(t("registration.simple.passwordMismatch"));
      return;
    }
    const strength = validatePasswordStrength(password);
    if (!strength.isStrong) {
      setErrorMessage(strength.feedback?.[0] || t("registration.simple.passwordWeak"));
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/register-simple", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: nomeTrim,
          countryCode: pais,
          ...(isBrazil && cpfLimpo ? { cpf: cpfLimpo } : {}),
          email: emailTrim,
          telefone,
          password,
          confirmPassword,
          dataNascimento,
          marketingConsent: Boolean(marketingConsent),
        }),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setErrorMessage(data.error || t("registration.simple.createFailed"));
        setLoading(false);
        return;
      }

      try {
        localStorage.setItem(
          chavePorEmail(SIMPLE_STORAGE_KEY, emailTrim),
          JSON.stringify({
            nome: nomeTrim,
            ...(isBrazil ? { cpf } : {}),
            email: emailTrim,
            telefone,
            _ownerEmail: emailTrim,
          }),
        );
      } catch {
        /* ignore */
      }

      const sign = await signIn("credentials", {
        email: emailTrim,
        password,
        redirect: false,
      });

      if (sign?.error) {
        setErrorMessage(t("registration.simple.autoLoginFailed"));
        setLoading(false);
        const back = safeJobReturnPath(redirectTo);
        router.push(back ? `/?redirect=${encodeURIComponent(back)}` : "/");
        return;
      }

      const back = safeJobReturnPath(redirectTo);
      router.replace(back ?? "/professional/dashboard");
    } catch {
      setErrorMessage(t("registration.simple.networkError"));
      setLoading(false);
    }
  };

  return (
    <div className={styles.card}>
      <div className={styles.loginHeader}>
        <p className={styles.subtitle}>
          <span className={styles.accessTag}>{t("registration.simple.accessTag")}</span>
        </p>
      </div>

      <form onSubmit={handleSubmit} className={styles.form}>
        {errorMessage ? (
          <p className={styles.error} role="alert">
            {errorMessage}
          </p>
        ) : null}

        <div className={styles.fieldGroup}>
          <RegistrationCountryField
            id="login-cadastro-pais"
            value={pais}
            onChange={setPais}
            labelClassName={styles.fieldLabel}
            selectClassName={styles.input}
            hintClassName={styles.error}
          />
        </div>

        <div className={styles.fieldGroup}>
          <label className={styles.fieldLabel} htmlFor="login-cadastro-nome">
            {t("registration.simple.fullName")}
          </label>
          <input
            id="login-cadastro-nome"
            className={styles.input}
            type="text"
            autoComplete="name"
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            required
            minLength={2}
          />
        </div>

        {pais === "BR" && (
          <div className={styles.fieldGroup}>
            <label className={styles.fieldLabel} htmlFor="login-cadastro-cpf">
              {t("registration.simple.cpf")}
            </label>
            <input
              id="login-cadastro-cpf"
              className={styles.input}
              type="text"
              inputMode="numeric"
              autoComplete="off"
              placeholder={t("registration.simple.cpfPlaceholder")}
              value={cpf}
              onChange={(e) => setCpf(mascaraCpf(e.target.value))}
              required
            />
          </div>
        )}

        <div className={styles.fieldGroup}>
          <label className={styles.fieldLabel} htmlFor="login-cadastro-nascimento">
            {t("privacy.birthDateLabel")}
          </label>
          <input
            id="login-cadastro-nascimento"
            className={styles.input}
            type="date"
            autoComplete="bday"
            value={dataNascimento}
            onChange={(e) => setDataNascimento(e.target.value)}
            required
          />
        </div>

        <div className={styles.fieldGroup}>
          <label className={styles.fieldLabel} htmlFor="login-cadastro-email">
            {t("registration.simple.email")}
          </label>
          <input
            id="login-cadastro-email"
            className={styles.input}
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>

        <div className={styles.fieldGroup}>
          <label className={styles.fieldLabel} htmlFor="login-cadastro-telefone">
            {t("registration.simple.phone")}
          </label>
          <input
            id="login-cadastro-telefone"
            className={styles.input}
            type="tel"
            autoComplete="tel"
            placeholder={pais === "BR" ? t("registration.simple.phonePlaceholder") : "+1 555 123 4567"}
            value={telefone}
            onChange={(e) => setTelefone(pais === "BR" ? mascaraTelefone(e.target.value) : e.target.value)}
            required={pais === "BR"}
          />
        </div>

        <div className={styles.fieldGroup}>
          <label className={styles.fieldLabel} htmlFor="login-cadastro-senha">
            {t("registration.simple.password")}
          </label>
          <input
            id="login-cadastro-senha"
            className={styles.input}
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={8}
          />
        </div>

        <div className={styles.fieldGroup}>
          <label className={styles.fieldLabel} htmlFor="login-cadastro-confirma">
            {t("registration.simple.confirmPassword")}
          </label>
          <input
            id="login-cadastro-confirma"
            className={styles.input}
            type="password"
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
            minLength={8}
          />
        </div>

        <label className={styles.checkboxLabel}>
          <input
            type="checkbox"
            checked={aceitoPrivacidade}
            onChange={(e) => setAceitoPrivacidade(e.target.checked)}
            required
          />
          <span>
            {t("privacy.acceptPrefix")}{" "}
            <a href="/termos/uso">{t("legal.linkTermsOfUse")}</a>
            {" · "}
            <a href="/termos/privacidade">{t("legal.linkPrivacy")}</a>
          </span>
        </label>

        <label className={styles.checkboxLabel}>
          <input
            type="checkbox"
            checked={marketingConsent}
            onChange={(e) => setMarketingConsent(e.target.checked)}
          />
          <span>{t("privacy.marketingConsentOptional")}</span>
        </label>

        <button type="submit" className={styles.btnPrimary} disabled={loading}>
          {loading ? t("registration.simple.loading") : t("registration.simple.submit")}
        </button>
      </form>
    </div>
  );
}
