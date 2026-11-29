# Download do pack visual do login

## Opção 1 — arquivos soltos (recomendado)

Abra a pasta no GitHub e baixe cada arquivo (botão Raw → Salvar como):

https://github.com/regianeftrindade-hash/recruta-industria-web/tree/artifacts/login-visual-pack/login-visual-pack

Links diretos (Raw):

- page.tsx: https://raw.githubusercontent.com/regianeftrindade-hash/recruta-industria-web/artifacts/login-visual-pack/login-visual-pack/app/login/page.tsx
- login.module.css: https://raw.githubusercontent.com/regianeftrindade-hash/recruta-industria-web/artifacts/login-visual-pack/login-visual-pack/app/login/login.module.css
- surfaces-body-a.ts: https://raw.githubusercontent.com/regianeftrindade-hash/recruta-industria-web/artifacts/login-visual-pack/login-visual-pack/lib/i18n/messages/surfaces-body-a.ts
- surfaces.en.ts: https://raw.githubusercontent.com/regianeftrindade-hash/recruta-industria-web/artifacts/login-visual-pack/login-visual-pack/lib/i18n/messages/surfaces.en.ts

## Opção 2 — ZIP via base64

No terminal (Linux/macOS):

```bash
curl -sL https://raw.githubusercontent.com/regianeftrindade-hash/recruta-industria-web/artifacts/login-visual-pack/login-visual-pack/login-visual-login-pack.zip.b64.part1 > pack.b64
curl -sL https://raw.githubusercontent.com/regianeftrindade-hash/recruta-industria-web/artifacts/login-visual-pack/login-visual-pack/login-visual-login-pack.zip.b64.part2 >> pack.b64
base64 -d pack.b64 > login-visual-login-pack.zip
unzip -l login-visual-login-pack.zip
```

Esta branch é só artefato. Não faça merge na main.
