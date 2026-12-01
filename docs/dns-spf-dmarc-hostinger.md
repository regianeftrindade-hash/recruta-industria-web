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
| DKIM | `hostingermail-a._domainkey` → CNAME Hostinger com chave RSA válida; `b`/`c` com `p=` vazio (reserva) | **Já publicado** (revalidado 2026-12-01) — não recriar |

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

## 3. DKIM (Hostinger) — já ativo na zona

Conferido em 2026-12-01 (Google DNS / 8.8.8.8):

| Nome | Tipo | Conteúdo |
|------|------|----------|
| `hostingermail-a._domainkey` | CNAME | `hostingermail-a.dkim.mail.hostinger.com.` → TXT `v=DKIM1;k=rsa;p=…` (chave completa) |
| `hostingermail-b._domainkey` | CNAME | `hostingermail-b.dkim.mail.hostinger.com.` → TXT `v=DKIM1;p=` (vazio) |
| `hostingermail-c._domainkey` | CNAME | `hostingermail-c.dkim.mail.hostinger.com.` → TXT `v=DKIM1;p=` (vazio) |

**Não** inventar TXT DKIM, **não** apagar esses CNAME e **não** republicar chave artificial. Se o painel Hostinger pedir “conectar”, use apenas o que o painel gerar e compare com a tabela acima.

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
2. Confirmar DKIM `hostingermail-a` (já ok na zona pública)  
3. Atualizar **somente** DMARC `_dmarc` com `rua`/`ruf` mantendo `p=none` (precisa painel Hostinger ou `HOSTINGER_API_TOKEN`)  
4. Após 1–2 semanas ok → considerar `p=quarantine` (nova autorização)
