# DNS e e-mail — recruitind.com (Hostinger)

Instruções manuais. **Não aplicar automaticamente.** Só publicar após a proprietária autorizar o cutover e as caixas existirem.

Painel: **Hostinger → Domínios → recruitind.com → DNS / Zona DNS**
(ou **E-mails → Domínio → Domain settings**).

Só pode existir **um** SPF e **um** DMARC no apex.

## 1. Site (Vercel)

Após adicionar o domínio no projeto Vercel, use os valores que o painel Vercel mostrar. Em geral:

| Tipo | Nome | Conteúdo (típico) | Finalidade |
|------|------|-------------------|------------|
| A | `@` | IP indicado pela Vercel (ex.: `76.76.21.21`) | Apex → Vercel |
| CNAME | `www` | `cname.vercel-dns.com` | `www.recruitind.com` |

Canônico da aplicação: `https://www.recruitind.com`. O código em `proxy.ts` redireciona apex → www quando a origem ativa for o domínio canônico.

## 2. Caixas a criar (Hostinger E-mail)

| Caixa | Uso |
|-------|-----|
| `admin@recruitind.com` | Login administrativo + 2FA + From da inbox admin |
| `contact@recruitind.com` | Contato institucional / Reply-To padrão |
| `support@recruitind.com` | Suporte a usuários |
| `billing@recruitind.com` | Financeiro / pagamentos |
| `privacy@recruitind.com` | LGPD / titulares / security.txt |

Não misturar `admin@` com atendimento público (`contact@` / `support@`).

## 3. MX (recebimento)

| Tipo | Nome | Prioridade | Conteúdo |
|------|------|------------|----------|
| MX | `@` | 5 | `mx1.hostinger.com` |
| MX | `@` | 10 | `mx2.hostinger.com` |

(Confirme os hosts MX exatos no painel Hostinger do domínio.)

## 4. SPF (TXT)

| Tipo | Nome | Conteúdo |
|------|------|----------|
| TXT | `@` | `v=spf1 include:_spf.mail.hostinger.com ~all` |

Um único SPF. Não misturar outros `include:` sem necessidade.

## 5. DKIM

No painel Hostinger (E-mail → Domain settings / DKIM), ative e publique o CNAME indicado (geralmente `hostingermail-a._domainkey`). **Não inventar** a chave — copie o valor gerado pela Hostinger.

## 6. DMARC (TXT)

Começar em monitoramento:

| Tipo | Nome | Conteúdo |
|------|------|----------|
| TXT | `_dmarc` | `v=DMARC1; p=none; rua=mailto:privacy@recruitind.com; adkim=r; aspf=r` |

## 7. SMTP na aplicação (após caixas)

Na Vercel (staging primeiro; Production só com autorização):

- `SMTP_HOST=smtp.hostinger.com`
- `SMTP_PORT=465` e `SMTP_SECURE=true` (ou 587 / `false`)
- `SMTP_USER` = caixa autenticada (ex.: `contact@recruitind.com` ou a caixa que enviará)
- `SMTP_PASS` = senha da **caixa**, não da conta Hostinger
- `EMAIL_FROM` / `EMAIL_REPLY_TO` / `EMAIL_CONTACT` / `EMAIL_SUPPORT` / `EMAIL_BILLING` / `EMAIL_PRIVACY` / `EMAIL_ADMIN_ALIAS` alinhados às caixas acima
- From no código continua forçado a coincidir com `SMTP_USER`

## 8. Domínio legado (recrutaindustria.com)

Manter ativo até validar o novo (~30 dias antes do vencimento):

1. Após cutover: 301 apex/www antigos → `https://www.recruitind.com`
2. Manter MX/SPF do legado enquanto ainda houver recebimento em caixas antigas
3. Não remover admins legados da allowlist até Fase 2 validada

## 9. Checklist rápido

- [ ] Domínio na Vercel com TLS em `www` e apex
- [ ] Cinco caixas criadas e testadas (envio/recebimento)
- [ ] SPF + DKIM + DMARC publicados no **apex**
- [ ] Teste real de SMTP (cabeçalhos Authentication-Results)
- [ ] OAuth Google atualizado para o host novo
- [ ] Webhooks Stripe/Asaas apontando para o host novo (manual)
- [ ] Search Console + sitemap no domínio novo
