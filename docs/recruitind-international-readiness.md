# RecruitInd — preparação internacional (código)

Documento de **preparação técnica**. Não altera DNS, produção, caixas postais nem o domínio público ativo.

## Estado atual (fallback seguro)

| Item | Valor ativo sem env |
|---|---|
| Origem pública | `https://www.recrutaindustria.com` |
| Marca UI | Recruta Indústria |
| Marca internacional (preparada) | RecruitInd |
| Controladora legal | Imperium Corporate (inalterada) |
| Contato / suporte / admin | `contato@` / `suporte@` / `recrutamento@` no domínio atual |

## Variáveis propostas (não obrigatórias)

Ver `.env.example`. Principais:

- `NEXT_PUBLIC_SITE_ORIGIN` / `SITE_ORIGIN` — domínio canônico
- `NEXT_PUBLIC_BRAND_NAME` / `NEXT_PUBLIC_BRAND_SHORT_NAME`
- `EMAIL_FROM`, `EMAIL_REPLY_TO`, `EMAIL_CONTACT`, `EMAIL_SUPPORT`, `EMAIL_BILLING`, `EMAIL_PRIVACY`
- `NEXT_PUBLIC_SOCIAL_*` — só preencher com URLs oficiais reais

`@recruitind.com` e `www.recruitind.com` estão **documentados**, não são fallback.

## O que este PR mudou no código

1. Origem/marca/e-mails/sociais centralizados em `lib/site/`
2. SEO (metadata, hreflang, robots, sitemap, OG, JSON-LD Organization/WebSite) usa a origem resolvida
3. JobPosting JSON-LD: `employmentType` Schema.org; `baseSalary` só com centavos reais; sem inventar salário
4. Manifest dinâmico (`app/manifest.ts`)
5. Meta description pt-BR encurtada (< 146 caracteres)

## Ações externas ainda pendentes (proprietária / ops)

1. Registrar/apontar `recruitind.com` (quando autorizado)
2. Criar caixas/aliases e SPF/DKIM/DMARC no domínio novo
3. Atualizar OAuth Google, Asaas/Stripe webhooks, Search Console, Analytics
4. Fornecer URLs oficiais de redes sociais
5. Decidir quando trocar `NEXT_PUBLIC_SITE_ORIGIN` e remetentes

## Ativação futura (checklist resumido)

- [ ] DNS + TLS do domínio novo
- [ ] Env de staging com `SITE_ORIGIN` apontando para recruitind
- [ ] Testar login, reset de senha, webhooks e e-mails
- [ ] 301 apex/www e Search Console
- [ ] Só então apontar Production
