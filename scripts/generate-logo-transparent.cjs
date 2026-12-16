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
 * SÍMBOLO SEM FUNDO: vem do arquivo oficial do símbolo em fundo branco
 * (public/brand/recruitind-simbolo-fundo-branco.jpg, 1875x2250, branco nas 4 bordas, sem corte).
 * Mesmo "branco -> transparente" (passos 1 a 4) aplicado na resolução total; depois só:
 *   - recorte retangular mínimo dos pixels visíveis + 12 px de margem transparente
 *     (seleção de retângulo, nenhum pixel é alterado);
 *   - redimensionamento (Lanczos, alfa pré-multiplicado) para 750, 498, 360 e 240 px de largura.
 * O script falha se algum pixel visível encostar na borda (engrenagem cortada).
 * Saída: recruitind-simbolo-sem-fundo.png (498 px, fallback) e WebP sem perdas
 * recruitind-simbolo-sem-fundo-{750,498,360,240}.webp.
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
const SYMBOL_MARGIN = 12;
const SYMBOL_SOURCE = path.join(BRAND_DIR, "recruitind-simbolo-fundo-branco.jpg");

/** Aplica "branco -> transparente" a um RGB de 3 canais; devolve RGBA. */
function whiteToAlpha(data, width, height) {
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
  return out;
}

async function writeWebpSet(prefix, pngBuffer, baseWidth, widths) {
  for (const w of widths) {
    const file = path.join(BRAND_DIR, `${prefix}-${w}.webp`);
    const base = w === baseWidth ? sharp(pngBuffer) : sharp(pngBuffer).resize({ width: w, kernel: "lanczos3" });
    const buf = await base.webp({ lossless: true, effort: 6 }).toBuffer();
    fs.writeFileSync(file, buf);
    console.log("✓", path.relative(process.cwd(), file), `${(buf.length / 1024).toFixed(0)} KB`);
  }
}

async function main() {
  if (!fs.existsSync(SOURCE)) throw new Error(`Arquivo não encontrado: ${SOURCE}`);
  const { data, info } = await sharp(SOURCE).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width, height, channels } = info;
  if (channels !== 3) throw new Error("Esperava RGB de 3 canais");

  const out = whiteToAlpha(data, width, height);
  const full = await sharp(out, { raw: { width, height, channels: 4 } }).png({ compressionLevel: 9 }).toBuffer();
  const pngFile = path.join(BRAND_DIR, "recruitind-logo-sem-fundo-1457.png");
  fs.writeFileSync(pngFile, full);
  console.log("✓", path.relative(process.cwd(), pngFile), `${(full.length / 1024).toFixed(0)} KB`);
  await writeWebpSet("recruitind-logo-sem-fundo", full, width, [1457, 1152, 768]);

  // --- Símbolo isolado (arquivo próprio em fundo branco) ---
  if (!fs.existsSync(SYMBOL_SOURCE)) throw new Error(`Arquivo não encontrado: ${SYMBOL_SOURCE}`);
  const sym = await sharp(SYMBOL_SOURCE).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: sW, height: sH } = sym.info;
  const symRgba = whiteToAlpha(sym.data, sW, sH);
  let minX = sW, minY = sH, maxX = 0, maxY = 0;
  for (let y = 0; y < sH; y++) {
    for (let x = 0; x < sW; x++) {
      if (symRgba[(y * sW + x) * 4 + 3] > 0) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (minX === 0 || minY === 0 || maxX === sW - 1 || maxY === sH - 1) {
    throw new Error("Há pixel visível na borda do símbolo: a engrenagem estaria cortada");
  }
  const left = Math.max(0, minX - SYMBOL_MARGIN);
  const top = Math.max(0, minY - SYMBOL_MARGIN);
  const cw = Math.min(sW, maxX + 1 + SYMBOL_MARGIN) - left;
  const ch = Math.min(sH, maxY + 1 + SYMBOL_MARGIN) - top;
  const cropped = await sharp(symRgba, { raw: { width: sW, height: sH, channels: 4 } })
    .extract({ left, top, width: cw, height: ch })
    .png({ compressionLevel: 9 })
    .toBuffer();
  console.log(`símbolo: recorte ${cw}x${ch} (x ${left}-${left + cw - 1}, y ${top}-${top + ch - 1}) de ${sW}x${sH}`);
  const pngBuf = await sharp(cropped).resize({ width: 498, kernel: "lanczos3" }).png({ compressionLevel: 9 }).toBuffer();
  const symbolFile = path.join(BRAND_DIR, "recruitind-simbolo-sem-fundo.png");
  fs.writeFileSync(symbolFile, pngBuf);
  console.log("✓", path.relative(process.cwd(), symbolFile), `${(pngBuf.length / 1024).toFixed(0)} KB`);
  for (const w of [750, 498, 360, 240]) {
    const file = path.join(BRAND_DIR, `recruitind-simbolo-sem-fundo-${w}.webp`);
    const buf = await sharp(cropped).resize({ width: w, kernel: "lanczos3" }).webp({ lossless: true, effort: 6 }).toBuffer();
    fs.writeFileSync(file, buf);
    console.log("✓", path.relative(process.cwd(), file), `${(buf.length / 1024).toFixed(0)} KB`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
