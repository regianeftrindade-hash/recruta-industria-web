# Prioridades pós-auditoria (2026-12-01)

Ordem pedida: e-mail real → JS → publicar #104 → HTTP/3 → CSP.

## 1. Validar SPF, DKIM e DMARC com e-mail real

### DNS ao vivo (Google `8.8.8.8`)

| Registro | Valor | Status |
|----------|-------|--------|
| SPF `@` | `v=spf1 include:_spf.mail.hostinger.com ~all` | OK |
| DKIM `hostingermail-a._domainkey` | CNAME → chave RSA Hostinger | OK |
| DMARC `_dmarc` | `v=DMARC1; p=none` | OK (monitoramento) |
| MX | `mx1`/`mx2.hostinger.com` | OK |

### Envio real — bloqueado neste agente

Não há `SMTP_HOST` / `SMTP_USER` / `SMTP_PASS` no ambiente do Cloud Agent nem em secrets do app Cursor. Sem essas variáveis não dá para disparar um e-mail transacional e ler Authentication-Results (Gmail/Outlook/mail-tester).

**Para fechar o PASS de autenticação:**

1. Garantir `SMTP_*` na Vercel (produção) apontando para `smtp.hostinger.com`.
2. Disparar um fluxo real (código de verificação / “esqueci senha”) para uma caixa sua.
3. Abrir o raw do e-mail e conferir `spf=pass`, `dkim=pass`, `dmarc=pass`.
4. Opcional: https://www.mail-tester.com (nota ≥ 9) ou MXToolbox.

### DMARC — reforço ainda pendente

O TXT atual é só `v=DMARC1; p=none` (sem `rua`). Recomendado (já documentado em `docs/dns-spf-dmarc-hostinger.md`):

`v=DMARC1; p=none; rua=mailto:contato@recrutaindustria.com; ruf=mailto:contato@recrutaindustria.com; fo=1; adkim=r; aspf=r`

Não alterar DNS sem autorização explícita.

---

## 2. JavaScript ~3 MB → redução

### Causa

`lib/i18n/translate.ts` importava **os 11 catálogos estrangeiros** (en + 10 JSON ≈ 1,9 MB) de forma estática. Qualquer `"use client"` que chama `t()` (banner de cookies no layout, seletor de idioma, login na home, etc.) puxava esse peso para o browser.

### Correção (este PR)

- Catálogos estrangeiros: `foreign-catalogs.server.ts` (SSR sync) + `load-foreign-catalog.ts` (await no layout); merge único em `assemble-foreign-catalog.ts`.
- Registry cliente-seguro: `foreign-catalog-registry.ts`.
- Layout passa **só o idioma ativo** a `Providers` (sem Suspense/`fallback={null}` — sem tela vazia).
- `t()` no cliente usa pt-BR embutido + catálogo hidratado; JS inicial sem os outros 10 JSON.
- E2E smoke fixa cookie `ri-locale=pt-BR` (exceto o teste de idioma) — CI em `en_US` não infla i18n.

### Medição home (`npm run build` + `next start`, pt-BR)

| Métrica | Antes (prod pública) | Depois (build local) |
|---------|----------------------|----------------------|
| Maior chunk | ~2,17 MB (i18n multi-idioma) | ~0,44 MB (runtime) |
| JS único da `/` (raw) | ~3 MB | **~1,01 MB** |
| JS único da `/` (gzip est.) | — | **~0,31 MB** |

Próximos cortes (não feitos aqui): fatiar `messagesPtBR` / `fix.u.*` no cliente; code-split de next-auth só nas rotas que usam `SessionProvider`.

---

## 3. Publicar PR #104

PR de auditoria SEO/a11y/headers: **aguardando aprovação explícita** (“publique” / merge). Este agente **não** faz merge sem esse pedido.

---

## 4. HTTP/3

### O que vimos

- Resposta de `https://www.recrutaindustria.com`: **HTTP/2 200**, `server: Vercel`.
- **Sem** cabeçalho `Alt-Svc` na resposta HTTP/2 inspecionada daqui.
- `dig HTTPS www.recrutaindustria.com` → CNAME `cname.vercel-dns.com` (registro HTTPS/SVCB não expõe ALPN daqui).
- O `curl` deste ambiente **não** tem `--http3` / QUIC.

### Interpretação

A Vercel habilita HTTP/3 (QUIC) na edge na maior parte dos projetos; a ausência de `Alt-Svc` na amostra HTTP/2 e a falta de cliente QUIC aqui **impedem prova positiva** neste agente.

**Como validar no browser (Chrome):** DevTools → Network → Protocol = `h3`, ou https://http3check.net no domínio. Se `h3` não aparecer, abrir ticket Vercel / conferir se algum proxy DNS na frente remove QUIC (hoje o A/CNAME é Vercel direto).

Nenhuma mudança de código necessária para “ligar” HTTP/3 no app Next — é propriedade da edge.

---

## 5. CSP sem quebrar Google OAuth e Ads

### Estado atual (`lib/security/security.ts`, prod)

Já libera explicitamente:

- OAuth: `accounts.google.com`, `apis.google.com`, `form-action` → Google
- Ads: `googletagmanager.com`, `googleadservices.com`, `googleads.g.doubleclick.net`, `www.google.com`
- `script-src` / `style-src` com **`'unsafe-inline'`**
- Dev: também `'unsafe-eval'`

O header ao vivo em www confirma a mesma política.

### Remover `'unsafe-inline'` — risco

| Dependência | Impacto se remover inline sem nonce |
|-------------|--------------------------------------|
| Next.js (inline scripts/flight) | Quebra hidratação / runtime |
| `GoogleAdsLoader` (`next/script` + snippet gtag) | Ads deixa de carregar |
| Estilos inline pontuais | UI quebrada |

### Recomendação

1. **Manter** a allowlist Google atual (não apertar `form-action` / `frame-src` / `script-src` dos hosts Ads/OAuth).
2. **Não** remover `'unsafe-inline'` neste ciclo.
3. PoC futura: nonces/`strict-dynamic` no App Router + `Script` do gtag com nonce; testar login Google + conversão Ads + E2E `conformidade-cookies` antes de promover.
4. Score de headers pode ficar “médio” por causa do inline — trade-off consciente até a PoC.

Nenhuma alteração de CSP neste PR (só avaliação).
