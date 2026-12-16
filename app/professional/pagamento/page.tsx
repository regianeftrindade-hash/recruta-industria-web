"use client";

import { fillMessage } from "@/lib/i18n/fill";
import { t } from "@/lib/i18n/translate";
import { localizeServerText } from "@/lib/i18n/server-text";
import { formatUiDate } from "@/lib/i18n/format-ui";
import { exactUi } from "@/lib/i18n/exact-ui";

import React, { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import {
  PROFESSIONAL_PLAN_TIERS,
  type ProfessionalPlanTier,
} from "@/lib/professional-premium-plans";
import {
  formatPlanPriceLabel,
  type BillingMode,
  type BillingPeriod,
} from "@/lib/billing";
import { btnGoldStyle as btnGold } from "@/lib/button-3d";
import { PixQrCode } from "@/app/components/PixQrCode";
import { BillingOptions } from "@/app/components/BillingOptions";
import { AuthAtmosphere } from "@/components/shared/AuthAtmosphere";
import ResumeToolkit from "@/components/curriculum/ResumeToolkit";
import { professionalAccessState, professionalChargeNeedsSync } from "@/lib/professional/subscription-state";

type SubscriptionSnapshot = {
  isPremium: boolean;
  subscriptionExpiresAt: string | null;
  autoRenew: boolean;
  latestCharge: { status: string; reference: string; createdAt: string } | null;
};

type PaymentData = {
  chargeId: string;
  copyPasteKey?: string;
  qrCodeDataUrl?: string;
  boletoUrl?: string;
  checkoutUrl?: string;
  expiresAt?: string;
  recurring?: boolean;
};

export default function PagamentoProfissionalPage() {
  return (
    <Suspense fallback={
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "#E8EAED", color: "#414141" }}>{exactUi("Carregando...")}</div>
    }>
      <PagamentoProfissional />
    </Suspense>
  );
}

function PagamentoProfissional() {
  const router = useRouter();
  const { status } = useSession();
  const planDef = PROFESSIONAL_PLAN_TIERS.find((p) => p.id === "PREMIUM")!;

  const [billingPeriod, setBillingPeriod] = useState<BillingPeriod>("monthly");
  const [billingMode, setBillingMode] = useState<BillingMode>("one_time");
  const [method, setMethod] = useState<"pix" | "boleto">("pix");
  const [paymentData, setPaymentData] = useState<PaymentData | null>(null);
  const [statusMessage, setStatusMessage] = useState("");
  const [processing, setProcessing] = useState(false);
  const [gatewayReady, setGatewayReady] = useState<boolean | null>(null);
  const [offeringEnabled, setOfferingEnabled] = useState(false);
  const [subscription, setSubscription] = useState<SubscriptionSnapshot | null>(null);
  const [subscriptionNote, setSubscriptionNote] = useState("");
  const [allowNewCharge, setAllowNewCharge] = useState(false);
  const pollRef = useRef<NodeJS.Timeout | null>(null);
  const pollCountRef = useRef(0);
  const POLL_MAX = 30; // ~2 min a cada 4s

  const priceLabel = useMemo(
    () => formatPlanPriceLabel(planDef.precoCentavos, billingPeriod),
    [planDef.precoCentavos, billingPeriod],
  );
  const accessState = professionalAccessState({
    isPremium: Boolean(subscription?.isPremium),
    latestChargeStatus: subscription?.latestCharge?.status,
  });
  const needsSync = professionalChargeNeedsSync({
    isPremium: Boolean(subscription?.isPremium),
    latestChargeStatus: subscription?.latestCharge?.status,
  });
  const accessLabel = accessState === "active"
    ? exactUi("Premium ativo")
    : accessState === "pending"
      ? exactUi("Pagamento pendente")
      : accessState === "declined"
        ? t("pay.access.declined")
        : accessState === "canceled"
          ? t("pay.access.canceled")
          : exactUi("Gratuito");
  const showCheckout = offeringEnabled && subscription !== null && !subscription.isPremium && (
    accessState === "free"
    || accessState === "declined"
    || accessState === "canceled"
    || allowNewCharge
  );

  useEffect(() => {
    void fetch("/api/payment/config")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        const ready = Boolean(data?.professionalPlansEnabled);
        setGatewayReady(ready);
        setOfferingEnabled(data?.professionalPremiumOffering === true);
        if (!ready && data?.professionalMessage && data?.professionalPremiumOffering === true) {
          setStatusMessage(String(data.professionalMessage));
        }
      })
      .catch(() => setGatewayReady(false));
  }, []);

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login?tipo=profissional&redirect=%2Fprofessional%2Fpagamento");
    }
  }, [status, router]);

  useEffect(() => {
    if (status !== "authenticated") return;
    let ativo = true;
    void fetch("/api/professional/subscription", { credentials: "include" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!ativo) return;
        if (!data) {
          setSubscriptionNote(t("pay.status.subscriptionLookupFailed"));
          setSubscription({ isPremium: false, subscriptionExpiresAt: null, autoRenew: false, latestCharge: null });
          return;
        }
        setSubscription({
          isPremium: Boolean(data.isPremium),
          subscriptionExpiresAt: data.subscriptionExpiresAt ?? null,
          autoRenew: Boolean(data.autoRenew),
          latestCharge: data.latestCharge ?? null,
        });
      })
      .catch(() => {
        if (!ativo) return;
        setSubscriptionNote(t("pay.status.subscriptionLookupFailed"));
        setSubscription({ isPremium: false, subscriptionExpiresAt: null, autoRenew: false, latestCharge: null });
      });
    return () => {
      ativo = false;
    };
  }, [status]);

  useEffect(() => () => { if (pollRef.current) clearInterval(pollRef.current); }, []);

  const activatePlan = async (chargeId: string) => {
    const res = await fetch("/api/professional/subscription", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ planTier: "PREMIUM" as ProfessionalPlanTier, chargeId }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(localizeServerText(data.error) || t("pay.status.activatePlanError"));
    return data;
  };

  const finishSuccess = async (chargeId: string, alreadyActivated = false) => {
    try {
      if (!alreadyActivated) {
        await activatePlan(chargeId);
      }
      router.push("/professional/dashboard");
    } catch (e) {
      setStatusMessage(e instanceof Error ? e.message : t("pay.status.activatePlanError"));
      setProcessing(false);
    }
  };

  const stopPolling = () => {
    if (pollRef.current) {
      clearInterval(pollRef.current);
      pollRef.current = null;
    }
  };

  const checkPaymentStatus = async (chargeId: string, opts?: { fromButton?: boolean; isBoleto?: boolean }) => {
    try {
      if (opts?.fromButton) {
        setStatusMessage(t("pay.status.verifying"));
      }
      const res = await fetch(`/api/pagseguro/status?chargeId=${chargeId}`, {
        credentials: "include",
      });
      const data = await res.json();
      if (data?.status === "PAID") {
        setStatusMessage(t("pay.status.confirmedActivatingPremium"));
        stopPolling();
        setTimeout(() => finishSuccess(chargeId, Boolean(data.activated)), 1500);
        return "paid" as const;
      }
      if (["DECLINED", "CANCELED"].includes(data?.status)) {
        setStatusMessage(t("pay.status.notApproved"));
        stopPolling();
        setProcessing(false);
        return "failed" as const;
      }
      if (opts?.fromButton) {
        setStatusMessage(
          opts.isBoleto
            ? t("pay.status.notConfirmedBoleto")
            : t("pay.status.notConfirmedPix"),
        );
      }
      return "pending" as const;
    } catch {
      stopPolling();
      setStatusMessage(t("pay.status.verifyPaymentError"));
      setProcessing(false);
      return "error" as const;
    }
  };

  const startPolling = (chargeId: string, isBoleto: boolean) => {
    stopPolling();
    pollCountRef.current = 0;
    setStatusMessage(
      isBoleto
        ? t("pay.status.waitingBoletoLeave")
        : t("pay.status.waitingPayment"),
    );
    pollRef.current = setInterval(async () => {
      pollCountRef.current += 1;
      const result = await checkPaymentStatus(chargeId, { isBoleto });
      if (result !== "pending") return;
      if (pollCountRef.current >= POLL_MAX) {
        stopPolling();
        setStatusMessage(
          isBoleto
            ? t("pay.status.stillWaitingBoletoPremium")
            : t("pay.status.stillWaitingPix"),
        );
      }
    }, 4000);
  };

  const resetPaymentForm = () => {
    stopPolling();
    setPaymentData(null);
    setProcessing(false);
    setStatusMessage("");
    pollCountRef.current = 0;
  };

  const handleCheckout = async () => {
    setProcessing(true);
    setStatusMessage(t("pay.status.generatingCharge"));
    try {
      const payMethod = billingMode === "one_time" ? method : "boleto";
      const res = await fetch("/api/professional/payments/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          planTier: "PREMIUM",
          billingPeriod,
          billingMode,
          method: payMethod,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setProcessing(false);
        const friendly =
          /ASAAS_|PAGSEGURO_|PAGBANK_|TOKEN|API_KEY|\.env|Vercel|STRIPE_/i.test(
            `${data?.error || ""} ${data?.detail || ""}`,
          )
            ? t("pay.status.temporarilyUnavailable")
            : data?.error || t("pay.status.couldNotCreateCharge");
        setStatusMessage(
          process.env.NODE_ENV === "development" && data?.detail
            ? `${friendly} (${data.detail})`
            : friendly,
        );
        return;
      }

      if (data.provider === "stripe" && data.checkoutUrl) {
        setStatusMessage(t("ui.redirectingSecureCheckout"));
        window.location.href = data.checkoutUrl;
        return;
      }

      setPaymentData(data);
      setStatusMessage("");
      const isBoleto = Boolean(data.boletoUrl) && !data.copyPasteKey;
      if (data.chargeId) startPolling(data.chargeId, isBoleto || payMethod === "boleto");
    } catch {
      setProcessing(false);
      setStatusMessage(t("pay.status.chargeError"));
    }
  };

  if (status === "loading") {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "#E8EAED", color: "#414141" }}>{exactUi("Carregando...")}</div>
    );
  }

  return (
    <div style={{ position: "relative", minHeight: "100vh", background: "#E8EAED", color: "#414141", padding: "32px 20px", overflow: "hidden" }}>
      <AuthAtmosphere />
      <div style={{ position: "relative", zIndex: 1, maxWidth: 900, margin: "0 auto" }}>
        <button
          type="button"
          onClick={() => router.push("/professional/dashboard")}
          style={{ ...btnGold, padding: "8px 14px", fontSize: 12, marginBottom: 20 }}
        >{exactUi("← Voltar ao painel")}</button>

        <p style={{ color: "#6E7884", margin: "0 0 8px", fontWeight: 800, letterSpacing: "0.04em", lineHeight: 1.3 }}>
          {offeringEnabled ? "DEIXE QUE O RECRUITIND FAZ POR VOCÊ." : "SEU PLANO"}
        </p>
        {offeringEnabled ? (
          <p style={{ color: "rgba(242,242,242,0.92)", margin: "0 0 20px", lineHeight: 1.5, maxWidth: 640 }}>
            Ganhe tempo nas candidaturas, descubra empresas interessadas no seu perfil e encontre oportunidades alinhadas à sua experiência.
          </p>
        ) : null}
        <h1 style={{ color: "#6E7884", margin: "0 0 8px" }}>
          {offeringEnabled ? fillMessage(t("pay.cta.subscribePlan"), { emoji: planDef.emoji, name: planDef.nome }) : exactUi("Plano profissional")}
        </h1>
        {offeringEnabled ? (
          <p style={{ color: "rgba(242,242,242,0.82)", margin: "0 0 12px", lineHeight: 1.5 }}>{planDef.descricao}</p>
        ) : null}
        <p style={{ color: offeringEnabled ? "rgba(242,242,242,0.92)" : "#414141", margin: "0 0 24px", lineHeight: 1.5 }}>
          Situação da assinatura: <strong>{subscription ? accessLabel : "Consultando..."}</strong>
          {subscription?.isPremium && subscription.subscriptionExpiresAt
            ? ` até ${formatUiDate(subscription.subscriptionExpiresAt)}.`
            : "."}
          {subscription?.isPremium && subscription.autoRenew
            ? " A renovação segue a assinatura registrada no gateway. O acesso acompanha o estado confirmado dessa cobrança."
            : ""}
          {accessState === "pending"
            ? " O Premium não é ativado enquanto o pagamento estiver pendente."
            : ""}
          {accessState === "declined" || accessState === "canceled"
            ? (offeringEnabled
              ? " O plano continua gratuito. Você pode tentar a contratação de novo."
              : " O plano continua gratuito.")
            : ""}
          {accessState === "free" && subscription
            ? (offeringEnabled
              ? " O plano gratuito continua com perfil, currículo, busca de vagas e candidatura manual."
              : " O plano gratuito continua com perfil, currículo, busca de vagas e candidatura. Novas contratações do Premium estão pausadas.")
            : ""}
          {needsSync
            ? " A última cobrança consta como paga no registro local, mas o Premium ainda não está ativo. Use Verificar agora para consultar o gateway."
            : ""}
        </p>
        {subscriptionNote ? (
          <p style={{ color: "#4A5560", margin: "0 0 16px", fontSize: 13, lineHeight: 1.45 }}>{subscriptionNote}</p>
        ) : null}

        {offeringEnabled && gatewayReady === false && (
          <div style={{ background: "#D5D8DD", border: "2px solid #4A5560", borderRadius: 8, padding: 14, marginBottom: 20, fontSize: 13, lineHeight: 1.5 }}>
            <strong style={{ color: "#6E7884" }}>Pagamento em configuração.</strong>{" "}
            Cobranças reais ainda não estão disponíveis neste ambiente. Tente mais tarde ou fale com o suporte.
          </div>
        )}

        <div style={{ display: "grid", gridTemplateColumns: offeringEnabled ? "repeat(auto-fit, minmax(280px, 1fr))" : "minmax(280px, 1fr)", gap: 24 }}>
          {offeringEnabled ? (
          <div style={{ background: "#D5D8DD", border: "1px solid rgba(110,120,132,0.7)", borderRadius: 16, padding: 20, boxShadow: "0 16px 40px rgba(0,0,0,0.45)" }}>
            <p style={{ color: "#6E7884", fontWeight: "bold", fontSize: 28, margin: "0 0 4px" }}>
              {priceLabel.price}<span style={{ fontSize: 14, color: "var(--dash-text, #414141)" }}>{priceLabel.period}</span>
            </p>
            {priceLabel.savings && (
              <p style={{ color: "#4A5560", fontSize: 11, margin: "0 0 12px" }}>{priceLabel.savings}</p>
            )}
            <p style={{ color: "var(--dash-text, #414141)", fontSize: 12, margin: "0 0 16px" }}>{exactUi("Inclui:")}</p>
            <ul style={{ margin: 0, paddingLeft: 18, fontSize: 12, lineHeight: 1.7 }}>
              {planDef.inclui.map((item) => <li key={item}>✅ {item}</li>)}
            </ul>
          </div>
          ) : null}

          <div style={{ background: "#D5D8DD", border: "1px solid rgba(110,120,132,0.7)", borderRadius: 16, padding: 20, boxShadow: "0 16px 40px rgba(0,0,0,0.45)" }}>
            {!paymentData && subscription === null ? (
              <p style={{ margin: 0, fontSize: 13, lineHeight: 1.5 }}>{exactUi("Consultando a assinatura...")}</p>
            ) : !paymentData && !showCheckout ? (
              <div>
                <h2 style={{ color: "#6E7884", margin: "0 0 12px", fontSize: 16 }}>{accessLabel}</h2>
                <p style={{ margin: "0 0 16px", fontSize: 13, lineHeight: 1.5 }}>
                  {subscription?.isPremium
                    ? "O Premium desta conta já está ativo. Não é necessário pagar de novo."
                    : !offeringEnabled
                      ? "Novas contratações do Premium estão pausadas. O plano gratuito segue com perfil, currículo, busca de vagas e candidatura."
                      : needsSync
                      ? "A confirmação local ainda precisa ser conferida no gateway antes de liberar o Premium."
                      : "A cobrança ainda não está confirmada. O botão de contratação fica disponível só para uma nova tentativa, depois que você escolher gerar outra cobrança."}
                </p>
                {subscription?.latestCharge?.reference && !subscription.isPremium ? (
                  <button
                    type="button"
                    onClick={() => void checkPaymentStatus(subscription.latestCharge!.reference, { fromButton: true })}
                    style={{ ...btnGold, width: "100%", padding: 12, fontSize: 13, marginBottom: 8 }}
                  >
                    Verificar agora
                  </button>
                ) : null}
                {offeringEnabled && !subscription?.isPremium ? (
                  <button
                    type="button"
                    onClick={() => setAllowNewCharge(true)}
                    style={{ ...btnGold, width: "100%", padding: 12, fontSize: 13 }}
                  >
                    Gerar outra cobrança
                  </button>
                ) : null}
              </div>
            ) : !paymentData ? (
              <>
                <h2 style={{ color: "#6E7884", margin: "0 0 16px", fontSize: 16 }}>{exactUi("Pagamento")}</h2>

                <BillingOptions
                  billingPeriod={billingPeriod}
                  billingMode={billingMode}
                  onPeriodChange={setBillingPeriod}
                  onModeChange={setBillingMode}
                  recurringSupported={false}
                />

                {billingMode === "one_time" && (
                  <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
                    {(
                      [
                        { id: "pix" as const, label: "Pix" },
                        { id: "boleto" as const, label: "Boleto" },
                      ]
                    ).map((m) => {
                      const active = method === m.id;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setMethod(m.id)}
                          aria-pressed={active}
                          style={{
                            ...btnGold,
                            flex: 1,
                            padding: "12px 10px",
                            fontSize: 14,
                            fontWeight: 700,
                            cursor: "pointer",
                            color: "#414141",
                            border: "2px solid #4A5560",
                            borderRadius: 12,
                            background: active ? "#8B929A" : "#4A5560",
                            boxShadow: active
                              ? "inset 0 2px 4px rgba(0,0,0,0.45), 0 1px 0 rgba(0,0,0,0.2)"
                              : btnGold.boxShadow,
                            transform: active ? "translateY(1px)" : "none",
                          }}
                        >
                          {m.label}
                        </button>
                      );
                    })}
                  </div>
                )}

                <ResumeToolkit variant="checkout" />

                <button
                  type="button"
                  onClick={handleCheckout}
                  disabled={processing}
                  style={{ ...btnGold, width: "100%", padding: 14, fontSize: 14, opacity: processing ? 0.7 : 1 }}
                >
                  {processing ? exactUi("Processando...") : exactUi("Assinar Premium")}
                </button>
                {statusMessage && (
                  <p style={{ color: "#6E7884", fontSize: 12, marginTop: 12 }}>{statusMessage}</p>
                )}
              </>
            ) : (
              <div>
                <h2 style={{ color: "#6E7884", fontSize: 16, marginBottom: 16 }}>
                  {paymentData.recurring ? exactUi("Finalize sua assinatura") : exactUi("Finalize o pagamento")}
                </h2>
                {paymentData.copyPasteKey && (
                  <PixQrCode
                    copyPasteKey={paymentData.copyPasteKey}
                    qrCodeDataUrl={paymentData.qrCodeDataUrl}
                    expiresAt={paymentData.expiresAt}
                  />
                )}
                {paymentData.boletoUrl && (
                  <a href={paymentData.boletoUrl} target="_blank" rel="noreferrer" style={{ color: "#6E7884", display: "block", marginTop: 12 }}>
                    Abrir boleto {paymentData.recurring ? exactUi("da assinatura") : ""}
                  </a>
                )}
                {paymentData.checkoutUrl && !paymentData.boletoUrl && (
                  <a href={paymentData.checkoutUrl} target="_blank" rel="noreferrer" style={{ color: "#6E7884", display: "block", marginTop: 12 }}>{exactUi("Abrir checkout")}</a>
                )}
                <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 16 }}>
                  <button
                    type="button"
                    onClick={() =>
                      void checkPaymentStatus(paymentData.chargeId, {
                        fromButton: true,
                        isBoleto: Boolean(paymentData.boletoUrl) && !paymentData.copyPasteKey,
                      })
                    }
                    style={{ ...btnGold, width: "100%", padding: 12, fontSize: 13 }}
                  >
                    Verificar agora
                  </button>
                  <button
                    type="button"
                    onClick={resetPaymentForm}
                    style={{ ...btnGold, width: "100%", padding: 12, fontSize: 13 }}
                  >{exactUi("Voltar e escolher outra forma")}</button>
                </div>
                {statusMessage && <p style={{ fontSize: 12, marginTop: 12, color: "#6E7884", lineHeight: 1.45 }}>{statusMessage}</p>}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
