/**
 * Gera, a partir do logotipo horizontal oficial (public/brand/recruitind-logo-horizontal.jpg):
 *  - versões menores para srcset (768 e 1152 px de largura);
 *  - imagem de compartilhamento Open Graph/Twitter 1200x630 (tela preta, logo centralizado, sem corte).
 *
 * Só redimensiona e completa com preto. Não recolore, não recorta a arte.
 * Uso: node scripts/generate-icons.cjs  (ou npm run icons:generate:wordmark)
 */
const fs = require("fs");
const path = require("path");
const sharp = require("sharp");

const BRAND_DIR = path.join(__dirname, "..", "public", "brand");
const SOURCE = path.join(BRAND_DIR, "recruitind-logo-horizontal.jpg");
const BLACK = { r: 0, g: 0, b: 0 };
const OG = { width: 1200, height: 630, logoWidth: 1100 };

async function main() {
  if (!fs.existsSync(SOURCE)) throw new Error(`Logotipo não encontrado: ${SOURCE}`);

  for (const width of [768, 1152]) {
    const file = path.join(BRAND_DIR, `recruitind-logo-horizontal-${width}.jpg`);
    await sharp(SOURCE)
      .resize({ width, kernel: "lanczos3" })
      .jpeg({ quality: 92, mozjpeg: true, chromaSubsampling: "4:4:4" })
      .toFile(file);
    console.log("✓", path.relative(process.cwd(), file));
  }

  const logo = await sharp(SOURCE).resize({ width: OG.logoWidth, kernel: "lanczos3" }).toBuffer();
  const meta = await sharp(logo).metadata();
  const ogFile = path.join(BRAND_DIR, "recruitind-og-1200x630.jpg");
  await sharp({ create: { width: OG.width, height: OG.height, channels: 3, background: BLACK } })
    .composite([
      {
        input: logo,
        left: Math.round((OG.width - meta.width) / 2),
        top: Math.round((OG.height - meta.height) / 2),
      },
    ])
    .jpeg({ quality: 92, mozjpeg: true, chromaSubsampling: "4:4:4" })
    .toFile(ogFile);
  console.log("✓", path.relative(process.cwd(), ogFile));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
