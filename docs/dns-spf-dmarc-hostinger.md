# SPF, DKIM e DMARC — recrutaindustria.com (Hostinger)

Registros DNS para o e-mail `contato@recrutaindustria.com` (SMTP Hostinger).
Cole no painel: **Hostinger → Domínios → recrutaindustria.com → DNS / Zona DNS**
(ou **E-mails → Domínio → Domain settings**, se aparecer “Conectar automaticamente”).

Só pode existir **um** SPF e **um** DMARC no domínio.

## Auditoria ao vivo (2026-12-01)

| Registro | Situação observada | Observação |
|----------|--------------------|------------|
| NS | `ns1.dns-parking.com` / `ns2.dns-parking.com` (Hostinger) | DNS hospedado na Hostinger |
| A / CNAME www | Vercel (`cname.vercel-dns.com`) | Site em `www.recrutaindustria.com` |
| MX | `mx1.hostinger.com` (prio 5), `mx2.hostinger.com` (prio 10) | Recebimento Hostinger **já ativo** |
| SPF TXT `@` | `v=spf1 include:_spf.mail.hostinger.com ~all` | **Já ativo** — único remetente SMTP da plataforma |
| DMARC `_dmarc` | `v=DMARC1; p=none` | **Já ativo** em monitoramento; falta `rua`/`ruf` |
| DKIM | Nenhum seletor público encontrado | **Pendente** — gerar no painel Hostinger |

Remetente transacional no código: SMTP Hostinger via `lib/infra/email.ts` (`SMTP_HOST`/`SMTP_USER`/`SMTP_PASS`; From alinhado ao `SMTP_USER`). Caixas/aliases: `contato@`, `suporte@` e `recrutamento@` (`ADMIN_MAILBOX_ALIAS`). Não há Resend/SendGrid/SES no código atual — **não** adicione `include:` de outros provedores sem necessidade.

---

## 1. SPF (TXT) — já configurado

| Campo | Valor |
|-------|--------|
| Tipo | `TXT` |
| Nome / Host | `@` (ou em branco / `recrutaindustria.com`) |
| Conteúdo | `v=spf1 include:_spf.mail.hostinger.com ~all` |
| TTL | `3600` (ou padrão) |

Se no futuro autorizar outro remetente (ex.: Google Workspace), **una** num só registro, por exemplo:

`v=spf1 include:_spf.mail.hostinger.com include:_spf.google.com ~all`

Não criar um segundo SPF.

---

## 2. DMARC (TXT) — reforçar relatórios (autorização necessária)

Comece em modo monitoramento (`p=none`). Depois de alguns dias sem problema, pode endurecer para `quarantine` ou `reject`.

| Campo | Valor |
|-------|--------|
| Tipo | `TXT` |
| Nome / Host | `_dmarc` |
| Conteúdo atual | `v=DMARC1; p=none` |
| Conteúdo recomendado | `v=DMARC1; p=none; rua=mailto:contato@recrutaindustria.com; ruf=mailto:contato@recrutaindustria.com; fo=1; adkim=r; aspf=r` |
| TTL | `3600` |

**Não** alterar DNS sem autorização explícita. Substitua o TXT `_dmarc` existente pelo valor recomendado (não duplique).

---

## 3. DKIM (Hostinger) — ação pendente (autorização necessária)

Não invente a chave: a Hostinger gera.

1. **E-mails → Domínio → Domain settings** (ou **DKIM personalizado**)
2. Ative / copie o registro **CNAME** ou **TXT** que a Hostinger mostrar (geralmente algo como `hostingermail-a._domainkey`)
3. Cole na zona DNS e aguarde “conectado”

---

## 4. MX — já configurado

Não remova `mx1`/`mx2.hostinger.com` enquanto as caixas `contato@` / `suporte@` forem usadas na Hostinger.

---

## 5. Conferir depois (até 24–48 h)

- https://mxtoolbox.com/spf.aspx → domínio `recrutaindustria.com`
- https://mxtoolbox.com/dmarc.aspx → `_dmarc.recrutaindustria.com`
- Envie um e-mail de teste e abra o cabeçalho: deve aparecer `spf=pass` e `dkim=pass`

---

## Ordem sugerida (após autorização)

1. Confirmar SPF (já ok)  
2. Ativar DKIM no painel Hostinger e publicar o registro gerado  
3. Atualizar DMARC com `rua`/`ruf` mantendo `p=none`  
4. Após 1–2 semanas ok → trocar DMARC para `p=quarantine`
