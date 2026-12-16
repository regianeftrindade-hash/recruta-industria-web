/**
 * Gera favicon, ícones PWA e ícones de app a partir do símbolo oficial
 * (public/brand/recruitind-simbolo.png, PNG sobre preto, 1250x1500).
 *
 * Só redimensiona e completa com preto. Não recolore, não recorta a arte
 * e não remove o fundo. O símbolo é centralizado pela sua caixa visível.
 *
 * Uso: node scripts/generate-symbol-icons.cjs  (usa o `sharp` que o Next já instala)
 */
const fs = require("fs");
const path = require("path");
const sharp = require("sharp");

const ROOT = path.join(__dirname, "..");
const SOURCE = path.join(ROOT, "public", "brand", "recruitind-simbolo.png");
const ICONS_DIR = path.join(ROOT, "public", "icons");
const APP_DIR = path.join(ROOT, "app");
const PUBLIC_DIR = path.join(ROOT, "public");
const BLACK = { r: 0, g: 0, b: 0 };

/** Fração da tela ocupada pela altura do símbolo (ícones "any"). */
const FILL_ANY = 0.94;
/** Favicons minúsculos: sem corte no desenho, então dá para ocupar quase toda a tela. */
const FILL_TINY = 0.98;
/** Apple touch: o iOS arredonda os cantos, deixa uma folga a mais. */
const FILL_APPLE = 0.86;
/** Maskable: todo o desenho dentro do círculo central de 80% (zona segura). */
const SAFE_DIAMETER = 0.8;

function encodeIco(pngBuffers) {
  const count = pngBuffers.length;
  let offset = 6 + count * 16;
  const entries = [];
  for (const buf of pngBuffers) {
    entries.push({
      width: buf.readUInt32BE(16) >= 256 ? 0 : buf.readUInt32BE(16),
      height: buf.readUInt32BE(20) >= 256 ? 0 : buf.readUInt32BE(20),
      size: buf.length,
      offset,
      buf,
    });
    offset += buf.length;
  }
  const out = Buffer.alloc(offset);
  out.writeUInt16LE(0, 0);
  out.writeUInt16LE(1, 2);
  out.writeUInt16LE(count, 4);
  entries.forEach((e, i) => {
    const o = 6 + i * 16;
    out.writeUInt8(e.width, o);
    out.writeUInt8(e.height, o + 1);
    out.writeUInt8(0, o + 2);
    out.writeUInt8(0, o + 3);
    out.writeUInt16LE(1, o + 4);
    out.writeUInt16LE(32, o + 6);
    out.writeUInt32LE(e.size, o + 8);
    out.writeUInt32LE(e.offset, o + 12);
  });
  entries.forEach((e) => e.buf.copy(out, e.offset));
  return out;
}

/** Caixa visível do desenho (pixels claros) e raio máximo a partir do centro dela. */
async function measure() {
  const { data, info } = await sharp(SOURCE).raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h, channels: c } = info;
  let minX = w, minY = h, maxX = 0, maxY = 0;
  const lit = (x, y) => Math.max(data[(y * w + x) * c], data[(y * w + x) * c + 1], data[(y * w + x) * c + 2]) > 40;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (lit(x, y)) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  let rMax = 0;
  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      if (lit(x, y)) rMax = Math.max(rMax, Math.hypot(x - cx, y - cy));
    }
  }
  return { w, h, cx, cy, rMax, boxH: maxY - minY + 1 };
}

/** Quadrado preto com o símbolo em `scale` (fator sobre o arquivo original), centralizado pela caixa visível. */
async function square(size, scale, m) {
  const sw = Math.max(1, Math.round(m.w * scale));
  const sh = Math.max(1, Math.round(m.h * scale));
  const resized = await sharp(SOURCE).resize(sw, sh, { kernel: "lanczos3" }).toBuffer();
  const left = Math.round(size / 2 - m.cx * scale);
  const top = Math.round(size / 2 - m.cy * scale);
  const canvas = sharp({ create: { width: size, height: size, channels: 3, background: BLACK } });
  const visibleLeft = Math.max(0, left);
  const visibleTop = Math.max(0, top);
  const cropLeft = Math.max(0, -left);
  const cropTop = Math.max(0, -top);
  const cropW = Math.min(sw - cropLeft, size - visibleLeft);
  const cropH = Math.min(sh - cropTop, size - visibleTop);
  const piece = await sharp(resized)
    .extract({ left: cropLeft, top: cropTop, width: cropW, height: cropH })
    .toBuffer();
  return canvas.composite([{ input: piece, left: visibleLeft, top: visibleTop }]).png().toBuffer();
}

async function main() {
  if (!fs.existsSync(SOURCE)) throw new Error(`Símbolo não encontrado: ${SOURCE}`);
  fs.mkdirSync(ICONS_DIR, { recursive: true });
  const m = await measure();
  const any = (size) => square(size, ((size <= 48 ? FILL_TINY : FILL_ANY) * size) / m.boxH, m);
  const apple = (size) => square(size, (FILL_APPLE * size) / m.boxH, m);
  const maskable = (size) => square(size, (SAFE_DIAMETER * size) / 2 / m.rMax, m);

  const files = [
    [path.join(ICONS_DIR, "ri-16.png"), await any(16)],
    [path.join(ICONS_DIR, "ri-32.png"), await any(32)],
    [path.join(ICONS_DIR, "ri-192.png"), await any(192)],
    [path.join(ICONS_DIR, "ri-512.png"), await any(512)],
    [path.join(ICONS_DIR, "ri-512-maskable.png"), await maskable(512)],
    [path.join(ICONS_DIR, "ri-apple-touch.png"), await apple(180)],
    [path.join(APP_DIR, "icon.png"), await any(512)],
    [path.join(APP_DIR, "apple-icon.png"), await apple(180)],
  ];
  for (const [file, buf] of files) {
    fs.writeFileSync(file, buf);
    console.log("✓", path.relative(ROOT, file));
  }

  const ico = encodeIco(await Promise.all([16, 32, 48].map((s) => any(s))));
  for (const file of [
    path.join(PUBLIC_DIR, "favicon.ico"),
    path.join(PUBLIC_DIR, "favicon-ri.ico"),
    path.join(APP_DIR, "favicon.ico"),
  ]) {
    fs.writeFileSync(file, ico);
    console.log("✓", path.relative(ROOT, file));
  }
  console.log("Ícones gerados a partir do símbolo oficial (só redimensionamento e preenchimento preto).");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
