/**
 * ⚠️ PÁGINA BLOQUEADA - NÃO MODIFICAR
 * 
 * Esta página foi bloqueada para manter a estabilidade do sistema de upgrade
 * e plano premium. Alterações podem impactar a lógica de cobrança e acesso
 * aos recursos premium.
 * 
 * Se necessário alterar, consulte o desenvolvedor principal.
 * Veja: PROFESSIONAL_UPGRADE_LOCK.md
 */

"use client";

import React from 'react';
// ...existing code...
// ...existing code...
import { useRouter } from 'next/navigation';
import { t } from '@/lib/i18n/translate';

function UpgradePageContent() {
  const router = useRouter();
  const [offering, setOffering] = React.useState<boolean | null>(null);

  React.useEffect(() => {
    let ativo = true;
    void fetch("/api/payment/config", { credentials: "same-origin" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (ativo) setOffering(data?.professionalPremiumOffering === true);
      })
      .catch(() => {
        if (ativo) setOffering(false);
      });
    return () => {
      ativo = false;
    };
  }, []);

  if (offering !== true) {
    return (
      <div style={{ minHeight: "100vh", backgroundColor: "#F3E6C8", color: "#414141", display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }}>
        <div style={{ maxWidth: 520, backgroundColor: "#E8D5A3", border: "2px solid #6B3F24", borderRadius: 15, padding: 32, textAlign: "center" }}>
          <p style={{ margin: "0 0 16px", lineHeight: 1.5 }}>
            {offering === null
              ? t("fix.upgrade.loading")
              : t("fix.upgrade.closed")}
          </p>
          <button
            type="button"
            onClick={() => router.push("/professional/dashboard")}
            style={{
              background: "linear-gradient(180deg, #FFFFFF 0%, #FCFCFE 6%, #E6E5E7 14%, #CAC9CC 24%, #B3B2B4 34%, #F5F4F6 44%, #C5C4C6 54%, #A9A6A8 64%, #E6E5E7 76%, #B3B2B4 88%, #CAC9CC 100%)",
              color: "#000",
              padding: "14px 40px",
              border: "1px solid #5A321C",
              borderRadius: "8px",
              cursor: "pointer",
              fontWeight: "bold",
              fontSize: "16px",
            }}
          >
            {t("fix.upgrade.back")}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={{
      minHeight: '100vh',
      backgroundColor: '#F3E6C8',
      color: '#414141',
    }}>
      {/* CABEÇALHO */}
      <div style={{
        backgroundColor: '#E8D5A3',
        color: '#414141',
        borderBottom: '2px solid #6B3F24',
        padding: '20px 40px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center'
      }}>
        <div>
          <h1 style={{ margin: '0 0 5px 0', fontSize: '28px' }}>
            {t("fix.upgrade.title")}
          </h1>
          <p style={{ margin: 0, fontSize: '14px', color: '#414141' }}>
            {t("fix.upgrade.subtitle")}
          </p>
        </div>
      </div>

      {/* CONTEÚDO */}
      <div style={{ padding: '40px', maxWidth: '1000px', margin: '0 auto' }}>
        <div style={{
          backgroundColor: '#E8D5A3',
          padding: '40px',
          borderRadius: '15px',
          border: '2px solid #6B3F24',
          boxShadow: '0 5px 15px rgba(0,0,0,0.3)',
          textAlign: 'center'
        }}>
          <h2 style={{ color: '#B06A3A', marginBottom: '30px', fontSize: '32px' }}>
            👑 {t("fix.upgrade.plan")}
          </h2>

          {/* CARD DE PREÇO */}
          <div style={{
            backgroundColor: '#F3E6C8',
            padding: '40px',
            borderRadius: '15px',
            border: '2px solid #6B3F24',
            borderLeft: '6px solid #B06A3A',
            marginBottom: '40px'
          }}>
            <p style={{ color: '#414141', fontSize: '16px', margin: '0 0 10px 0' }}>
              {t("fix.upgrade.invest")}
            </p>
            <p style={{
              color: '#414141',
              fontSize: '48px',
              fontWeight: 'bold',
              margin: '0 0 10px 0'
            }}>
              {t("fix.upgrade.price")}
            </p>
            <p style={{ color: '#414141', fontSize: '14px', margin: 0 }}>
              {t("fix.upgrade.perMonth")}
            </p>
          </div>

          {/* BENEFÍCIOS */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '30px',
            marginBottom: '40px'
          }}>
            <div>
              <h3 style={{ color: '#B06A3A', marginBottom: '20px' }}>
                ✓ {t("fix.upgrade.included")}
              </h3>
              <ul style={{
                textAlign: 'left',
                color: '#414141',
                lineHeight: '2',
                fontSize: '14px',
                listStyle: 'none',
                padding: 0,
                margin: 0
              }}>
                <li>✅ {t("fix.upgrade.profile")}</li>
                <li>✅ {t("fix.upgrade.tips")}</li>
                <li>✅ {t("fix.upgrade.companies")}</li>
                <li>✅ {t("fix.upgrade.support")}</li>
                <li>✅ {t("fix.upgrade.priority")}</li>
              </ul>
            </div>
            <div>
              <h3 style={{ color: '#B06A3A', marginBottom: '20px' }}>
                🎯 {t("fix.upgrade.advantages")}
              </h3>
              <ul style={{
                textAlign: 'left',
                color: '#414141',
                lineHeight: '2',
                fontSize: '14px',
                listStyle: 'none',
                padding: 0,
                margin: 0
              }}>
                <li>📈 {t("fix.upgrade.visibility")}</li>
                <li>📊 {t("fix.upgrade.opportunities")}</li>
                <li>🚀 {t("fix.upgrade.highlight")}</li>
                <li>💬 {t("fix.upgrade.support247")}</li>
                <li>🎁 {t("fix.upgrade.exclusive")}</li>
              </ul>
            </div>
          </div>

          {/* BOTÕES */}
          <div style={{
            display: 'flex',
            gap: '20px',
            justifyContent: 'center',
            marginBottom: '30px'
          }}>
            <button
              onClick={() => router.push('/professional/dashboard')}
              style={{
                background: 'linear-gradient(180deg, #FFFFFF 0%, #FCFCFE 6%, #E6E5E7 14%, #CAC9CC 24%, #B3B2B4 34%, #F5F4F6 44%, #C5C4C6 54%, #A9A6A8 64%, #E6E5E7 76%, #B3B2B4 88%, #CAC9CC 100%)',
                color: '#000',
                padding: '14px 40px',
                border: '1px solid #5A321C',
                borderRadius: '8px',
                cursor: 'pointer',
                fontWeight: 'bold',
                fontSize: '16px',
                boxShadow: 'inset 0 1px 0 rgba(200, 155, 60, 0.45), inset 0 -2px 0 rgba(74, 50, 12, 0.42), 0 3px 0 #4A2A18, 0 4px 10px rgba(0, 0, 0, 0.45)',
              }}
            >
              {t("fix.upgrade.back")}
            </button>
            <button
              onClick={() => router.push('/professional/pagamento')}
              style={{
                background: 'linear-gradient(180deg, #FFFFFF 0%, #FCFCFE 6%, #E6E5E7 14%, #CAC9CC 24%, #B3B2B4 34%, #F5F4F6 44%, #C5C4C6 54%, #A9A6A8 64%, #E6E5E7 76%, #B3B2B4 88%, #CAC9CC 100%)',
                color: '#000',
                padding: '14px 40px',
                border: '1px solid #5A321C',
                borderRadius: '8px',
                cursor: 'pointer',
                fontWeight: 'bold',
                fontSize: '16px',
                boxShadow: 'inset 0 1px 0 rgba(200, 155, 60, 0.45), inset 0 -2px 0 rgba(74, 50, 12, 0.42), 0 3px 0 #4A2A18, 0 4px 10px rgba(0, 0, 0, 0.45)',
              }}
            >
              💳 {t("fix.upgrade.now")}
            </button>
          </div>

          {/* GARANTIA */}
          <p style={{
            color: '#414141',
            fontSize: '13px',
            fontStyle: 'italic'
          }}>
            {t("fix.upgrade.notice")}
          </p>
        </div>
      </div>
    </div>
  );
}

export default function UpgradePage() {
  return (
      <UpgradePageContent />
  );
}
