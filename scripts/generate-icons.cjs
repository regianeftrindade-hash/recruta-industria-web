/**
 * Gera, a partir do logotipo horizontal oficial (public/brand/recruitind-logo-horizontal.png):
 *  - versões menores para srcset (768, 1152 e 1536 px de largura, JPG);
 *  - versão pequena do símbolo para o componente (500x600, JPG);
 *  - imagem de compartilhamento Open Graph/Twitter 1200x630 (tela preta, logo centralizado, sem corte).
 *
 * Só redimensiona e completa com preto. Não recolore, não recorta a arte.
 * Fontes: PNG oficial enviado pela dona (PDF com a imagem embutida, extraída sem perdas),
 * guardado aqui em metade da resolução (2424x1170 e 1250x1500), que cobre telas 3x.
 * Uso: node scripts/generate-icons.cjs  (ou npm run icons:generate:wordmark)
 */
const fs = require("fs");
const path = require("path");
const sharp = require("sharp");

const BRAND_DIR = path.join(__dirname, "..", "public", "brand");
const SOURCE = path.join(BRAND_DIR, "recruitind-logo-horizontal.png");
const SYMBOL = path.join(BRAND_DIR, "recruitind-simbolo.png");
const BLACK = { r: 0, g: 0, b: 0 };
const OG = { width: 1200, height: 630, logoWidth: 1100 };
const JPEG = { quality: 92, mozjpeg: true, chromaSubsampling: "4:4:4" };

/** Caixa visível (pixels claros) de um buffer RGB, para centralizar sem recortar. */
async function visibleBox(input) {
  const { data, info } = await sharp(input).raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h, channels: c } = info;
  let minX = w, maxX = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * c;
      if (Math.max(data[i], data[i + 1], data[i + 2]) > 40) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
      }
    }
  }
  return { w, centerX: (minX + maxX) / 2 };
}

async function main() {
  for (const file of [SOURCE, SYMBOL]) {
    if (!fs.existsSync(file)) throw new Error(`Arquivo não encontrado: ${file}`);
  }

  for (const width of [768, 1152, 1536]) {
    const file = path.join(BRAND_DIR, `recruitind-logo-horizontal-${width}.jpg`);
    await sharp(SOURCE).resize({ width, kernel: "lanczos3" }).jpeg(JPEG).toFile(file);
    console.log("✓", path.relative(process.cwd(), file));
  }

  const symbolFile = path.join(BRAND_DIR, "recruitind-simbolo-500.jpg");
  await sharp(SYMBOL).resize({ width: 500, kernel: "lanczos3" }).jpeg(JPEG).toFile(symbolFile);
  console.log("✓", path.relative(process.cwd(), symbolFile));

  const logo = await sharp(SOURCE).resize({ width: OG.logoWidth, kernel: "lanczos3" }).toBuffer();
  const meta = await sharp(logo).metadata();
  const box = await visibleBox(logo);
  const left = Math.round(OG.width / 2 - box.centerX);
  const ogFile = path.join(BRAND_DIR, "recruitind-og-1200x630.jpg");
  await sharp({ create: { width: OG.width, height: OG.height, channels: 3, background: BLACK } })
    .composite([{ input: logo, left, top: Math.round((OG.height - meta.height) / 2) }])
    .jpeg(JPEG)
    .toFile(ogFile);
  console.log("✓", path.relative(process.cwd(), ogFile));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
