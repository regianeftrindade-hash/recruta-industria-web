# RecruitInd — migração de domínio (Fase 1)

Documento da **Fase 1** (código + testes + instruções DNS).  
Não altera DNS, Production env, caixas postais nem faz deploy.

## Estado dos defaults no código (esta branch)

| Item | Valor padrão sem env |
|---|---|
| Origem pública | `https://www.recruitind.com` |
| Marca UI | RecruitInd |
| Controladora legal | Imperium Corporate (inalterada) |
| Contato | `contact@recruitind.com` |
| Suporte | `support@recruitind.com` |
| Billing | `billing@recruitind.com` |
| Privacidade / LGPD | `privacy@recruitind.com` |
| Alias inbox admin | `admin@recruitind.com` |
| Allowlist admin | `admin@recruitind.com` **+** `admin@recrutaindustria.com` **+** Gmail legado |

Legado BR permanece em `LEGACY_*` (`lib/site/origin.ts`, `lib/site/emails.ts`) e em `allowedPublicOrigins`.

## Segurança de cutover

Até DNS/TLS/caixas do domínio novo estarem prontos, **não** faça merge+deploy sem pin no env de Production:

```
NEXT_PUBLIC_SITE_ORIGIN=https://www.recrutaindustria.com
SITE_ORIGIN=https://www.recrutaindustria.com
NEXTAUTH_URL=https://www.recrutaindustria.com
EMAIL_CONTACT=contato@recrutaindustria.com
EMAIL_SUPPORT=suporte@recrutaindustria.com
# …demais EMAIL_* / SMTP_* nas caixas atuais
```

## Fase 2 (ainda não executada)

Identidade admin `admin@recruitind.com`:

1. Criar User com esse e-mail (sem excluir o admin antigo)
2. Senha: **reset por e-mail** após a caixa `admin@recruitind.com` enviar/receber
3. Validar login → 2FA → `/admin`
4. Só então remover allowlist antiga

## DNS

Ver `docs/dns-recruitind-hostinger.md`.

## O que esta Fase 1 NÃO faz

- Merge em `main`, deploy, alteração de DNS/Hostinger
- Env de Production
- Criação do User admin / definição de senha
- Mudança de webhooks ativos, preços ou credenciais de pagamento
- Remoção dos administradores atuais
