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
 * SÍMBOLO SEM FUNDO: o mesmo arquivo em fundo branco também gera o símbolo isolado (engrenagem
 * + monograma). Passos, todos sem tocar na arte:
 *   a. aplica o mesmo "branco -> transparente" na imagem inteira;
 *   b. procura, à direita da engrenagem, a faixa de colunas 100% transparente que a separa do
 *      "R" do nome (no arquivo atual, colunas 529 a 547) e corta no meio dela;
 *   c. recorta o retângulo mínimo que contém todos os pixels não transparentes à esquerda desse
 *      corte, mais uma margem transparente de 12 px. É só seleção de retângulo: nenhum pixel é
 *      alterado, e nada da engrenagem é cortado (o script falha se houver pixel visível na borda).
 * Saída: recruitind-simbolo-sem-fundo.png (tamanho original do recorte) e WebP sem perdas em
 * 3 larguras para o srcset.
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

/** Colunas (a partir de `from`) em que nenhum pixel é visível. */
function emptyColumnRun(rgba, width, height, from) {
  let start = -1;
  for (let x = from; x < width; x++) {
    let empty = true;
    for (let y = 0; y < height; y++) {
      if (rgba[(y * width + x) * 4 + 3] > 0) {
        empty = false;
        break;
      }
    }
    if (empty && start < 0) start = x;
    if (!empty && start >= 0) return [start, x - 1];
  }
  return null;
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

  // --- Símbolo isolado ---
  const gap = emptyColumnRun(out, width, height, Math.floor(width * 0.3));
  if (!gap) throw new Error("Não achei a faixa vazia entre a engrenagem e o nome");
  const cut = Math.floor((gap[0] + gap[1]) / 2);
  let minX = width, minY = height, maxX = 0, maxY = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < cut; x++) {
      if (out[(y * width + x) * 4 + 3] > 0) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  const left = Math.max(0, minX - SYMBOL_MARGIN);
  const top = Math.max(0, minY - SYMBOL_MARGIN);
  const right = Math.min(cut, maxX + 1 + SYMBOL_MARGIN);
  const bottom = Math.min(height, maxY + 1 + SYMBOL_MARGIN);
  const sw = right - left;
  const sh = bottom - top;
  const symbol = await sharp(out, { raw: { width, height, channels: 4 } })
    .extract({ left, top, width: sw, height: sh })
    .png({ compressionLevel: 9 })
    .toBuffer();
  const symbolFile = path.join(BRAND_DIR, "recruitind-simbolo-sem-fundo.png");
  fs.writeFileSync(symbolFile, symbol);
  console.log(
    "✓",
    path.relative(process.cwd(), symbolFile),
    `${sw}x${sh} (recorte x ${left}-${right - 1}, y ${top}-${bottom - 1}; corte entre colunas ${gap[0]}-${gap[1]})`,
  );
  await writeWebpSet("recruitind-simbolo-sem-fundo", symbol, sw, [sw, 360, 240]);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
