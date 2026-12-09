"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import RegistrationCountryField from "@/components/identity/RegistrationCountryField";
import { validatePasswordStrength } from "@/lib/password-strength";
import { safeJobReturnPath } from "@/lib/jobs/public-job-link";
import { isValidCNPJ } from "@/lib/security";
import { t } from "@/lib/i18n/translate";
import styles from "./login.module.css";
import HomePasswordEye from "@/app/components/HomePasswordEye";

const SIMPLE_STORAGE_KEY = "dadosCadastroSimples";

function chavePorEmail(base: string, email: string): string {
  const slug = email.toLowerCase().trim().replace(/[^a-z0-9]/g, "_");
  return `${base}__${slug}`;
}

function mascaraCnpj(value: string): string {
  const digitos = value.replace(/\D/g, "").slice(0, 14);
  if (digitos.length <= 2) return digitos;
  if (digitos.length <= 5) return `${digitos.slice(0, 2)}.${digitos.slice(2)}`;
  if (digitos.length <= 8) return `${digitos.slice(0, 2)}.${digitos.slice(2, 5)}.${digitos.slice(5)}`;
  if (digitos.length <= 12) {
    return `${digitos.slice(0, 2)}.${digitos.slice(2, 5)}.${digitos.slice(5, 8)}/${digitos.slice(8)}`;
  }
  return `${digitos.slice(0, 2)}.${digitos.slice(2, 5)}.${digitos.slice(5, 8)}/${digitos.slice(8, 12)}-${digitos.slice(12)}`;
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
  const [razaoSocial, setRazaoSocial] = useState("");
  const [responsavel, setResponsavel] = useState("");
  const [cnpj, setCnpj] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [aceitoPrivacidade, setAceitoPrivacidade] = useState(false);
  const [marketingConsent, setMarketingConsent] = useState(false);

  const isCompany = role === "company";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage("");

    if (!aceitoPrivacidade) {
      setErrorMessage(t("privacy.acceptRequired"));
      return;
    }

    const emailTrim = email.toLowerCase().trim();

    if (!emailTrim.includes("@")) {
      setErrorMessage(t("registration.simple.emailInvalid"));
      return;
    }

    const strength = validatePasswordStrength(password);
    if (!strength.isStrong) {
      setErrorMessage(strength.feedback?.[0] || t("registration.simple.passwordWeak"));
      return;
    }

    if (isCompany) {
      const razao = razaoSocial.trim();
      const resp = responsavel.trim();
      const cnpjLimpo = cnpj.replace(/\D/g, "");

      if (razao.length < 2) {
        setErrorMessage(t("registration.ui.informe-a-razao-social-ou-nome-da-empresa"));
        return;
      }
      if (resp.length < 2) {
        setErrorMessage(t("registration.ui.nome-do-responsavel-e-obrigatorio"));
        return;
      }
      if (!isValidCNPJ(cnpjLimpo)) {
        setErrorMessage(t("registration.ui.cnpj-invalido"));
        return;
      }

      setLoading(true);
      try {
        const res = await fetch("/api/auth/register-simple", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            userType: "company",
            name: razao,
            responsavelNome: resp,
            countryCode: "BR",
            cnpj: cnpjLimpo,
            email: emailTrim,
            password,
            confirmPassword: password,
            marketingConsent: Boolean(marketingConsent),
          }),
        });
        const data = await res.json().catch(() => ({}));

        if (!res.ok) {
          setErrorMessage(data.error || t("registration.simple.createFailed"));
          setLoading(false);
          return;
        }

        const sign = await signIn("credentials", {
          email: emailTrim,
          password,
          redirect: false,
        });

        if (sign?.error) {
          setErrorMessage(t("registration.simple.autoLoginFailed"));
          setLoading(false);
          router.push("/");
          return;
        }

        router.replace("/company/dashboard-empresa");
      } catch {
        setErrorMessage(t("registration.simple.networkError"));
        setLoading(false);
      }
      return;
    }

    const nomeTrim = nome.trim();
    if (nomeTrim.length < 2) {
      setErrorMessage(t("registration.simple.nameRequired"));
      return;
    }
    if (password !== confirmPassword) {
      setErrorMessage(t("registration.simple.passwordMismatch"));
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
          email: emailTrim,
          password,
          confirmPassword,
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
            email: emailTrim,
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

        {isCompany ? (
          <>
            <div className={styles.fieldGroup}>
              <label className={styles.fieldLabel} htmlFor="login-cadastro-cnpj">
                {t("registration.ui.cnpj")}
              </label>
              <input
                id="login-cadastro-cnpj"
                className={styles.input}
                type="text"
                inputMode="numeric"
                autoComplete="off"
                placeholder="00.000.000/0000-00"
                value={cnpj}
                onChange={(e) => setCnpj(mascaraCnpj(e.target.value))}
                required
              />
            </div>

            <div className={styles.fieldGroup}>
              <label className={styles.fieldLabel} htmlFor="login-cadastro-razao">
                {t("registration.ui.razao-social")}
              </label>
              <input
                id="login-cadastro-razao"
                className={styles.input}
                type="text"
                autoComplete="organization"
                value={razaoSocial}
                onChange={(e) => setRazaoSocial(e.target.value)}
                required
                minLength={2}
              />
            </div>

            <div className={styles.fieldGroup}>
              <label className={styles.fieldLabel} htmlFor="login-cadastro-responsavel">
                {t("registration.ui.nome-do-responsavel")}
              </label>
              <input
                id="login-cadastro-responsavel"
                className={styles.input}
                type="text"
                autoComplete="name"
                value={responsavel}
                onChange={(e) => setResponsavel(e.target.value)}
                required
                minLength={2}
              />
            </div>
          </>
        ) : (
          <>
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
          </>
        )}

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
          <label className={styles.fieldLabel} htmlFor="login-cadastro-senha">
            {t("registration.simple.password")}
          </label>
          <div className={styles.passwordField}>
            <input
              id="login-cadastro-senha"
              className={styles.input}
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={8}
            />
            <HomePasswordEye
              visible={showPassword}
              onToggle={() => setShowPassword((v) => !v)}
              className={styles.passwordEyeBtn}
              controls="login-cadastro-senha"
              iconSize={20}
            />
          </div>
        </div>

        {!isCompany && (
          <div className={styles.fieldGroup}>
            <label className={styles.fieldLabel} htmlFor="login-cadastro-confirma">
              {t("registration.simple.confirmPassword")}
            </label>
            <div className={styles.passwordField}>
              <input
                id="login-cadastro-confirma"
                className={styles.input}
                type={showConfirmPassword ? "text" : "password"}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                minLength={8}
              />
              <HomePasswordEye
                visible={showConfirmPassword}
                onToggle={() => setShowConfirmPassword((v) => !v)}
                className={styles.passwordEyeBtn}
                controls="login-cadastro-confirma"
                iconSize={20}
                showLabel={t("registration.simple.showConfirm")}
                hideLabel={t("registration.simple.hideConfirm")}
              />
            </div>
          </div>
        )}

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
