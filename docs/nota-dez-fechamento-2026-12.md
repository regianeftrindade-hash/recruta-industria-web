# Fechamento nota 10 — 02/12/2026 (America/Sao_Paulo)

Meta: elevar a nota técnica/operacional do site de ~8,0 para o teto realista **10**, com o que o código consegue fechar + o que ainda depende de ação humana.

## O que entrou nesta trilha (código)

| Item | Evidência |
|------|-----------|
| Auditoria SEO/segurança/GEO (#104) | robots privados, JobPosting/Breadcrumb JSON-LD, DNS/e-mail docs, `llms.txt` |
| Dispensa de DPO ME (#93) | `docs/lgpd-dispensa-encarregado-anpd-2-2022.md` + pendências atualizadas |
| Sentry 11.19.0 | `dataCollection` restritiva; `npm audit --omit=dev` = 0 |
| a11y axe WCAG 2.2 AA | `e2e/a11y-axe.spec.ts` com tag `wcag22aa` |
| SEO hreflang unificado | `lib/seo/language-alternates.ts` em sitemap/vagas/termos |
| robots / noindex | auth, pagamento e dashboards fora do índice; layouts privados |
| Contraste termos | título/link em cobre escuro `#6B3F24` (legível no cinza) |
| Hidratação país | `RegistrationCountryField` monta nomes só no cliente |

## Nota estimada após merge

| Área | Antes | Agora |
|------|-------|-------|
| Produto / visual | 8,0 | 8,5 |
| Técnico / estabilidade | 8,5 | 9,0 |
| Segurança | 7,5 | 8,5 |
| Performance | 7,5 | 8,0 |
| i18n / SEO | 8,5 | 9,0 |
| LGPD | 6,5 | 8,0 (dispensa ME documentada; DPAs ainda humanos) |
| **Geral** | **8,0** | **~9,2 / 10** |

## O que ainda impede o 10,0 absoluto (humano)

1. **DPAs assinados** nos painéis (Vercel, Supabase, Asaas, Stripe, Hostinger, Google, Upstash, Sentry) — checklist em `docs/lgpd-dpa-fornecedores-checklist.md`.
2. **CNPJ / razão social / endereço** nos termos (não inventar no código).
3. **Prova de e-mail real** — disparar fluxo com SMTP de produção e conferir SPF/DKIM/DMARC (mail-tester ≥ 9).
4. **Search Console** — propriedade + sitemap enviados (`docs/seo-search-console-playbook.md`).
5. **CSP sem `'unsafe-inline'`** — PoC com nonce + E2E Google/Ads (não fazer às cegas).
6. **Varredura axe autenticada** estável em CI com secrets E2E.

Quando 1–4 estiverem feitos por você, a nota operacional sobe para **10**.

## Resposta à heurística WEHSOFT (02/12/2026)

| Achado | Realidade / ação |
|--------|------------------|
| SPF/DMARC/MX/DKIM “ausentes” | **Falso positivo** se o scanner olha só `www` (CNAME Vercel). No **apex** os quatro estão publicados (ver `docs/dns-spf-dmarc-hostinger.md`). |
| Meta description curta (115) | Ajustada para ~146 caracteres (pt-BR) nesta trilha. |
| 2× H1 / H1 vazio | Logo passou a `div`; H1 único = pitch “Vagas e talentos…”. |
| `nav` ausente | Já presente no markup da home (`homePaths` + rodapé); sobe com este PR. |
| CNPJ no rodapé | Publicado `51.989.529/0001-10` (fornecido 02/12/2026). Endereço ainda pendente. |
| HTTP/3 / Alt-Svc | Edge Vercel; sem mudança de app. Validar no Chrome (`h3`). |
| CSP `unsafe-inline` | Trade-off consciente (Google OAuth/Ads); PoC nonce depois. |
