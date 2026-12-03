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
2. SEO canônico = `resolveConfiguredSiteOrigin()` / `getSeoSiteOrigin()` (nunca `NEXTAUTH_URL` de preview)
3. Links operacionais (reset, e-mail, checkout Preview) = `resolveOperationalSiteOrigin()`
4. `EMAIL_FROM` / `EMAIL_REPLY_TO` aplicados em `lib/infra/email.ts` com fallback Hostinger
5. JobPosting: `validThrough` alinhado ao prazo da UI; CLT sem `FULL_TIME` automático; sem salário inventado
6. Manifest: `app/manifest.ts` é a fonte de `/manifest.webmanifest`; `/manifest.json` reescreve para ele
7. Meta description pt-BR encurtada (< 146 caracteres)

## Hardcodes restantes (classificação)

| Tipo | Exemplos | Ação |
|---|---|---|
| Runtime público atual | `public/llms.txt`, fallbacks `DEFAULT_*` | Mantidos no domínio atual até cutover |
| Legal | `lib/legal/**`, `cadastro-termos.ts` | **Não alterar** sem autorização |
| Admin/help | hints IMAP em `app/admin/**` | Cosmético; fora do cutover |
| Comentários | webhooks Stripe/Asaas | Documentação |
| Testes | fixtures com www.recrutaindustria.com | OK |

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
