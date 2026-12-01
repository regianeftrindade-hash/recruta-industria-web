# Auditoria técnica — Segurança, Performance, SEO, GEO e Infra (2026-12-01)

Site auditado: https://www.recrutaindustria.com  
Escopo: melhorias internas seguras + inventário do que exige autorização (DNS, trackers, CNPJ, WhatsApp).

## Tabela-resumo

| Item | Situação atual | Melhoria necessária | Resultado |
|------|----------------|---------------------|-----------|
| SPF | Presente (`include:_spf.mail.hostinger.com ~all`) | Manter único; só expandir se houver novo remetente | OK (sem mudança DNS) |
| DKIM | Ausente em consultas públicas | Ativar DKIM no painel Hostinger e publicar registro gerado | **Aguarda autorização** |
| DMARC | `p=none` sem `rua`/`ruf` | Atualizar TXT `_dmarc` com relatórios, manter `p=none` | **Aguarda autorização** |
| MX | `mx1`/`mx2.hostinger.com` ativos | Não remover enquanto caixas Hostinger existirem | OK |
| Performance | Brotli, AVIF/WebP, cache de estáticos, SSR | Meta/LCP já razoáveis; HTTP/3 na Vercel; evitar trackers sem consent | Melhorias de cache `llms`/`robots` + a11y/SEO |
| HTTP/3 | Vercel gerencia QUIC quando disponível | Confirmar no painel Vercel / CDN; Alt-Svc pode não aparecer em todos os clientes | **Aguarda verificação na Vercel** |
| SEO | Title bom; description ~115 chars | Description 120–155; robots privado ampliado; Twitter large image | **Implementado no código** |
| Acessibilidade | main/footer; nav ausente na home | `<nav>` nos caminhos e links legais; `<address>`; alts das imagens de caminho | **Implementado** |
| GEO/IA | `llms.txt` + Organization/WebSite | Expandir `llms.txt` (vagas/termos); SearchAction real | **Implementado** |
| Schema.org | Organization, WebSite, JobPosting (vaga) | BreadcrumbList na vaga; contactPoint; SearchAction | **Implementado** |
| Analytics | Google Ads gtag só com consentimento; visitas 1º partido | GA4/GTM/Clarity/Meta/TikTok: avaliar — não instalar à força | **Recomendação (autorização)** |
| WhatsApp | Não há número institucional público | Só adicionar se houver número oficial confirmado | **Aguarda dados** |
| Identificação jurídica | Sem CNPJ no rodapé (proposital) | Publicar razão social/CNPJ após validação jurídica | **Aguarda dados** |
| Segurança app | HSTS, CSP, XFO, XCTO, Referrer, CORP/COOP | Permissions-Policy anti-topics; CSP ainda com `unsafe-inline` (Next) | **Parcialmente reforçado** |
| Internacionalização | 12 idiomas + hreflang + RTL | SEO description traduzida nos 12; não reduzir catálogos | **Implementado** |

## 1. Melhorias implementadas e testadas (código)

- Meta description / OG / Twitter alinhadas (~133 chars pt-BR) nos 12 idiomas.
- `robots.txt`: bloqueio de pagamentos, perfil candidato empresa, reset/esqueci senha, etc.
- Home: `<nav>` nos CTAs principais, `<address>` nos e-mails, `<nav>` nos links legais; ALT das imagens de caminho.
- Layout: Twitter `summary_large_image`; Organization com `contactPoint`; WebSite com `SearchAction` para `/vagas?q=`.
- Página de vaga: `BreadcrumbList` + breadcrumb visível (JobPosting JSON-LD já existia).
- `llms.txt` atualizado (vagas, termos, suporte, 12 idiomas).
- Cache headers para `/llms.txt` e `/robots.txt`.
- `Permissions-Policy` com `browsing-topics=()` / `interest-cohort=()`.
- Doc DNS atualizada com estado **real** da zona (SPF/MX/DMARC presentes; DKIM pendente).

## 2. Melhorias que dependem de configuração externa

| Ação | Onde | Valor / passo |
|------|------|----------------|
| Publicar DKIM Hostinger | Hostinger → e-mail → Domain settings | Usar **somente** o CNAME/TXT gerado pelo painel |
| Completar DMARC com relatórios | DNS TXT `_dmarc` | Ver `docs/dns-spf-dmarc-hostinger.md` |
| HTTP/3 | Vercel (projeto) | Confirmar HTTP/3 habilitado para o domínio |
| Google Search Console | GSC | Validar propriedade + enviar sitemap |
| GA4 (opcional) | Consentimento + ID | Só após opt-in marketing; eventos sem PII |

## 3. Melhorias que dependem de autorização / dados seus

- Alterar qualquer registro DNS (DKIM / DMARC).
- Instalar GA4, GTM, Meta Pixel, TikTok Pixel, Clarity, RD Station, JivoChat.
- Publicar CNPJ / razão social / endereço no rodapé ou termos.
- Exibir WhatsApp institucional (número oficial).
- Endurecer DMARC para `quarantine`/`reject`.
- Remover `unsafe-inline` do CSP (exige PoC de nonces no Next sem quebrar Ads/OAuth).

## 4. Problemas que ainda permanecem

- DKIM ausente → entregabilidade e alinhamento DMARC incompletos.
- DMARC sem `rua` → sem telemetria de falhas de autenticação.
- CSP com `'unsafe-inline'` (comum em Next + gtag) — score de “segurança de headers” pode ficar médio.
- Relatório externo que marcou SPF/MX/DMARC “ausentes” está **desatualizado** frente à zona atual.
- Sem CNPJ institucional público (pendência LGPD já documentada).

## 5. Riscos identificados

- Publicar DMARC `reject` antes do DKIM → e-mails legítimos podem falhar.
- Instalar vários pixels sem consentimento → risco LGPD.
- Inventar CNPJ/WhatsApp → risco legal e de confiança.
- Cache agressivo em páginas dinâmicas/auth → não aplicado (mantido `no-store` em HTML dinâmico).

## Inventário de e-mail (código)

| Uso | Remetente / canal | Infra |
|-----|-------------------|--------|
| Transacional (verificação, reset, candidaturas, notificações) | SMTP `SMTP_USER` (tipicamente `contato@`); From forçado a coincidir com o usuário SMTP | Hostinger `smtp.hostinger.com` (`lib/infra/email.ts`) |
| Contato institucional (site) | `contato@recrutaindustria.com` | Caixa Hostinger (MX) |
| Suporte (site) | `suporte@recrutaindustria.com` | Caixa Hostinger (MX) |
| Alias admin / caixa | `recrutamento@recrutaindustria.com` (`ADMIN_MAILBOX_ALIAS`) | Mesma infra Hostinger |
| Admin IMAP | `IMAP_*` (fallback `SMTP_*`) | Hostinger IMAP |

Não há provedores extras (Resend/SES/SendGrid) no repositório nesta data. Asaas é só pagamento.

### Performance — resíduos (não alterados nesta entrega)

- Logo hero usa `<img>`/`<picture>` (não `next/image`) com `fetchPriority=high` — adequado ao LCP; não mexer sem pedido explícito de logo.
- Home carrega `SessionProvider` via `HomeAuthProvider` e fonte `Dancing_Script` — trade-off funcional; evitar “otimizar” a home além do escopo semântico já feito.

## Analytics — recomendação (não instalado nesta entrega)

| Ferramenta | Benefício | Risco / custo | Recomendação |
|------------|-----------|---------------|--------------|
| GA4 | Tráfego, funis, conversões agregadas | Cookies 3º partido; precisa consentimento | Autorizar depois; gated pelo banner |
| GTM | Centralizar tags | Complexidade + superfície de scripts | Só se houver várias tags |
| Search Console | Indexação / sitemap | Baixo | **Sim**, configuração externa |
| Meta / TikTok Pixel | Ads pagos | Alto se sem campanha | Só com campanha ativa + consent |
| Clarity | Heatmaps | Pode capturar PII na UI | Só com máscaras fortes + consent |
| RD Station / JivoChat | CRM/chat | Não há necessidade técnica agora | Não |

Já existe: visitas 1º partido (`SiteVisitTracker`) e Google Ads **somente** com consentimento de marketing (`GoogleAdsLoader`).

## Performance — notas

- Produção: Brotli, HSTS, imagens AVIF/WebP, preload de fonte crítica, HTML dinâmico sem cache indevido.
- Home: imagens de caminho com `priority` (LCP); hero secundário sem priority.
- HTTP/3: responsabilidade Vercel — não configurável no código Next.

## Comparativo de scores

| Área | Antes (relatório) | Depois (esperado no próximo scan) |
|------|-------------------|-----------------------------------|
| SEO técnico | 93 | ↑ com description + robots + schema |
| Segurança (headers/DNS) | 60 | ↑ leve nos headers; DNS depende de DKIM |
| GEO/IA | 100 | Mantido / reforçado `llms.txt` |
| Performance | 72 | Neutro a leve ↑ (cache estático GEO) |
