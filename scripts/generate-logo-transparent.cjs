/**
 * Gera o logotipo horizontal SEM FUNDO (PNG com transparência) a partir do arquivo
 * oficial em fundo branco (public/brand/recruitind-logo-fundo-branco.jpg, 1457x704).
 *
 * ÚNICA operação sobre a arte: remover o branco do fundo (branco -> transparente).
 * Não há redesenho, recolor nem retoque.
 *
 * Método ("white to alpha"):
 *   1. m = menor canal (R, G, B) do pixel.
 *   2. alfa = clamp((247,3 - m) / (247,3 - 209,1), 0, 1)
 *      m >= 247,3  -> totalmente transparente (fundo branco, inclusive o ruído do JPEG)
 *      m <= 209,1  -> totalmente opaco; a cor do pixel NÃO é alterada
 *      entre os dois -> borda suave (anti-aliasing do contorno)
 *   3. Nos pixels semitransparentes a cor é "desmultiplicada" contra o branco:
 *        F = (c - 255 * (1 - alfa)) / alfa      (por canal, limitado a 0..255)
 *      ou seja, a cor volta a ser a da própria arte, sem halo branco nas bordas.
 *   4. Pixels totalmente transparentes ficam com RGB = 0.
 * Os limiares 209,1 e 247,3 reproduzem o PNG transparente enviado pela dona
 * (alfa idêntico em todos os pixels; cor com diferença de até 1 nível onde alfa > 15/255).
 *
 * Saída:
 *   - recruitind-logo-sem-fundo-1457.png  (PNG RGBA, tamanho original; fallback e JSON-LD)
 *   - recruitind-logo-sem-fundo-{1457,1152,768}.webp  (WebP SEM perdas com alfa, para o srcset)
 * As versões menores vêm só de redimensionamento do resultado já com transparência
 * (o sharp redimensiona com alfa pré-multiplicado, sem halos). Nunca usar `effort` alto
 * em png(): no sharp ele ativa quantização e deixa de ser sem perdas.
 *
 * Uso: node scripts/generate-logo-transparent.cjs  (usa o `sharp` que o Next já instala)
 */
const fs = require("fs");
const path = require("path");
const sharp = require("sharp");

const BRAND_DIR = path.join(__dirname, "..", "public", "brand");
const SOURCE = path.join(BRAND_DIR, "recruitind-logo-fundo-branco.jpg");
const OPAQUE_BELOW = 209.1;
const TRANSPARENT_FROM = 247.3;

async function main() {
  if (!fs.existsSync(SOURCE)) throw new Error(`Arquivo não encontrado: ${SOURCE}`);
  const { data, info } = await sharp(SOURCE).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width, height, channels } = info;
  if (channels !== 3) throw new Error("Esperava RGB de 3 canais");

  const out = Buffer.alloc(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    const r = data[i * 3];
    const g = data[i * 3 + 1];
    const b = data[i * 3 + 2];
    const m = Math.min(r, g, b);
    const alpha = Math.max(0, Math.min(1, (TRANSPARENT_FROM - m) / (TRANSPARENT_FROM - OPAQUE_BELOW)));
    const o = i * 4;
    if (alpha <= 0) continue;
    if (alpha >= 1) {
      out[o] = r;
      out[o + 1] = g;
      out[o + 2] = b;
      out[o + 3] = 255;
      continue;
    }
    for (let c = 0; c < 3; c++) {
      const v = data[i * 3 + c];
      out[o + c] = Math.max(0, Math.min(255, Math.round((v - 255 * (1 - alpha)) / alpha)));
    }
    out[o + 3] = Math.floor(alpha * 255);
  }

  const full = await sharp(out, { raw: { width, height, channels: 4 } })
    .png({ compressionLevel: 9 })
    .toBuffer();
  const pngFile = path.join(BRAND_DIR, "recruitind-logo-sem-fundo-1457.png");
  fs.writeFileSync(pngFile, full);
  console.log("✓", path.relative(process.cwd(), pngFile), `${(full.length / 1024).toFixed(0)} KB`);

  for (const w of [1457, 1152, 768]) {
    const file = path.join(BRAND_DIR, `recruitind-logo-sem-fundo-${w}.webp`);
    const base = w === width ? sharp(full) : sharp(full).resize({ width: w, kernel: "lanczos3" });
    const buf = await base.webp({ lossless: true, effort: 6 }).toBuffer();
    fs.writeFileSync(file, buf);
    console.log("✓", path.relative(process.cwd(), file), `${(buf.length / 1024).toFixed(0)} KB`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
