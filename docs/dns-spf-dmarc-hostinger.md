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
| MX | `mx1.hostinger.com` (prio 5), `mx2.hostinger.com` (prio 10) | Recebimento Hostinger **já publicado** |
| SPF TXT `@` | `v=spf1 include:_spf.mail.hostinger.com ~all` | **Já publicado** — único remetente SMTP da plataforma |
| DKIM | `hostingermail-a._domainkey` → CNAME Hostinger com chave RSA válida; `b`/`c` com `p=` vazio (reserva) | **Já publicado** (revalidado 2026-12-01) — não recriar |
| DMARC `_dmarc` | `v=DMARC1; p=none; rua=mailto:contato@recrutaindustria.com; adkim=r; aspf=r` | **Já publicado** com `rua` (sem `ruf`); política ainda em monitoramento |

Remetente transacional no código: SMTP Hostinger via `lib/infra/email.ts` (`SMTP_HOST`/`SMTP_USER`/`SMTP_PASS`; From alinhado ao `SMTP_USER`). Caixas/aliases: `contato@`, `suporte@` e `recrutamento@` (`ADMIN_MAILBOX_ALIAS`). Não há Resend/SendGrid/SES no código atual — **não** adicione `include:` de outros provedores sem necessidade.

### Publicação DNS × autenticação real

- **Publicado na zona** (consulta pública / Google DNS): SPF, MX, DKIM (`hostingermail-a`) e DMARC com `rua` — conforme tabela acima.
- **Autenticação real ainda não validada nesta auditoria:** cabeçalhos `Authentication-Results` / mail-tester em um envio transacional com `SMTP_*` na Vercel. Publicar o registro **não** substitui o teste de e-mail real.
- Detalhes e fila de prioridades: `docs/prioridades-pos-auditoria-2026-12.md`.

### Falso positivo em scanners no `www`

Ferramentas que consultam **apenas** `www.recrutaindustria.com` (CNAME → Vercel) **não** veem MX/SPF/DKIM/DMARC — esses registros vivem no **apex** `recrutaindustria.com`. Em 2026-12-02 a zona apex continua com SPF + MX Hostinger + DKIM + DMARC (`p=none` + `rua`). Não republicar registros no `www`.

---

## 1. SPF (TXT) — já publicado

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

## 2. DMARC (TXT) — estado atual e reforço opcional

Comece em modo monitoramento (`p=none`). Depois de alguns dias sem problema, pode endurecer para `quarantine` ou `reject`.

| Campo | Valor |
|-------|--------|
| Tipo | `TXT` |
| Nome / Host | `_dmarc` |
| Conteúdo atual (publicado) | `v=DMARC1; p=none; rua=mailto:contato@recrutaindustria.com; adkim=r; aspf=r` |
| Reforço opcional (só com autorização) | incluir `ruf=mailto:contato@recrutaindustria.com; fo=1` mantendo `p=none` |
| TTL | `3600` |

**Não** alterar DNS sem autorização explícita. Não duplique o TXT `_dmarc`.

---

## 3. DKIM (Hostinger) — já publicado na zona

Conferido em 2026-12-01 (Google DNS / 8.8.8.8):

| Nome | Tipo | Conteúdo |
|------|------|----------|
| `hostingermail-a._domainkey` | CNAME | `hostingermail-a.dkim.mail.hostinger.com.` → TXT `v=DKIM1;k=rsa;p=…` (chave completa) |
| `hostingermail-b._domainkey` | CNAME | `hostingermail-b.dkim.mail.hostinger.com.` → TXT `v=DKIM1;p=` (vazio) |
| `hostingermail-c._domainkey` | CNAME | `hostingermail-c.dkim.mail.hostinger.com.` → TXT `v=DKIM1;p=` (vazio) |

**Não** inventar TXT DKIM, **não** apagar esses CNAME e **não** republicar chave artificial. Se o painel Hostinger pedir “conectar”, use apenas o que o painel gerar e compare com a tabela acima.

---

## 4. MX — já publicado

Não remova `mx1`/`mx2.hostinger.com` enquanto as caixas `contato@` / `suporte@` forem usadas na Hostinger.

---

## 5. Conferir depois (até 24–48 h)

- https://mxtoolbox.com/spf.aspx → domínio `recrutaindustria.com`
- https://mxtoolbox.com/dmarc.aspx → `_dmarc.recrutaindustria.com`
- Envie um e-mail de teste e abra o cabeçalho: deve aparecer `spf=pass` e `dkim=pass` (validação **real**, distinta da mera publicação DNS)

---

## Ordem sugerida (após autorização)

1. Confirmar SPF (já publicado)  
2. Confirmar DKIM `hostingermail-a` (já publicado na zona pública)  
3. Confirmar DMARC com `rua` (já publicado); `ruf`/`fo` só com nova autorização  
4. Validar autenticação com **e-mail real** (ver `docs/prioridades-pos-auditoria-2026-12.md`)  
5. Após 1–2 semanas ok → considerar `p=quarantine` (nova autorização)
