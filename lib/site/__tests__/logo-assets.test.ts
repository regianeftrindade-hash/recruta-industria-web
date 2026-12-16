import { createHash } from "node:crypto";
import { readdirSync, statSync } from "node:fs";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { LOGO_ASSETS, LOGO_DIMENSIONS } from "@/lib/logo-recruta";

const root = process.cwd();

function jpegSize(file: string): { width: number; height: number } {
  const buf = readFileSync(file);
  let i = 2;
  while (i < buf.length) {
    if (buf[i] !== 0xff) throw new Error("JPEG inválido");
    const marker = buf[i + 1]!;
    const len = buf.readUInt16BE(i + 2);
    if (marker >= 0xc0 && marker <= 0xc3) {
      return { height: buf.readUInt16BE(i + 5), width: buf.readUInt16BE(i + 7) };
    }
    i += 2 + len;
  }
  throw new Error("SOF não encontrado");
}

function pngSize(file: string): { width: number; height: number } {
  const buf = readFileSync(file);
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}

const md5 = (file: string) => createHash("md5").update(readFileSync(file)).digest("hex");

describe("logo oficial RecruitInd", () => {
  it("a arte-mestra enviada pela dona está no repositório sem alteração posterior", () => {
    // Fontes: PDFs oficiais (imagem embutida extraída sem perdas):
    //   horizontal 4848x2340 (md5 b1bbd93d9173ea7397eabf7d5b268868)
    //   símbolo 1875x2250 (md5 09c4c5bbaa49f7734d0c142de9184f67)
    // No repositório ficam em metade da resolução (só redimensionamento, PNG sem perdas:
    // gerar com png({ compressionLevel: 9 }); `effort` alto no sharp quantiza e perde cores).
    expect(md5(join(root, "public/brand/recruitind-logo-horizontal.png"))).toBe(
      "0762700e66c28fef92f61beb01ae42b4",
    );
    expect(md5(join(root, "public/brand/recruitind-simbolo.png"))).toBe(
      "534124b311cacb4c27be8db01612015f",
    );
    expect(pngSize(join(root, "public/brand/recruitind-logo-horizontal.png"))).toEqual({
      width: 2424,
      height: 1170,
    });
    expect(pngSize(join(root, "public/brand/recruitind-simbolo.png"))).toEqual({
      width: 1250,
      height: 1500,
    });
  });

  it("o logo em fundo branco enviado pela dona está no repositório sem alteração", () => {
    expect(md5(join(root, "public/brand/recruitind-logo-fundo-branco.jpg"))).toBe(
      "89a00772435213edb179815ce7fa3849",
    );
    expect(jpegSize(join(root, "public/brand/recruitind-logo-fundo-branco.jpg"))).toEqual({
      width: 1457,
      height: 704,
    });
  });

  it("o logo sem fundo tem canal alfa: cantos e bordas transparentes, miolo opaco", async () => {
    for (const file of [
      "public/brand/recruitind-logo-sem-fundo-1457.png",
      "public/brand/recruitind-logo-sem-fundo-1457.webp",
      "public/brand/recruitind-logo-sem-fundo-1152.webp",
      "public/brand/recruitind-logo-sem-fundo-768.webp",
    ]) {
      const { data, info } = await sharp(join(root, file)).raw().toBuffer({ resolveWithObject: true });
      expect(info.channels, file).toBe(4);
      const alphaAt = (x: number, y: number) => data[(y * info.width + x) * 4 + 3]!;
      const { width: w, height: h } = info;
      for (const [x, y] of [
        [0, 0],
        [w - 1, 0],
        [0, h - 1],
        [w - 1, h - 1],
        [Math.floor(w / 2), 0],
        [Math.floor(w / 2), h - 1],
      ] as const) {
        expect(alphaAt(x, y), `${file} (${x},${y})`).toBe(0);
      }
      let opaque = 0;
      let transparent = 0;
      for (let i = 3; i < data.length; i += 4) {
        if (data[i] === 255) opaque++;
        else if (data[i] === 0) transparent++;
      }
      const total = w * h;
      expect(opaque / total, file).toBeGreaterThan(0.1);
      expect(transparent / total, file).toBeGreaterThan(0.5);
    }
    const png = await sharp(join(root, "public/brand/recruitind-logo-sem-fundo-1457.png")).metadata();
    expect({ w: png.width, h: png.height, alpha: png.hasAlpha }).toEqual({ w: 1457, h: 704, alpha: true });
  });

  it("o símbolo em fundo branco enviado pela dona está no repositório sem alteração", () => {
    expect(md5(join(root, "public/brand/recruitind-simbolo-fundo-branco.jpg"))).toBe(
      "603459cfc9d430ca46a244d9251e4f61",
    );
    expect(jpegSize(join(root, "public/brand/recruitind-simbolo-fundo-branco.jpg"))).toEqual({
      width: 1875,
      height: 2250,
    });
  });

  it("o símbolo sem fundo está completo (nenhum pixel visível na borda) e transparente nos cantos", async () => {
    for (const file of [
      "public/brand/recruitind-simbolo-sem-fundo.png",
      "public/brand/recruitind-simbolo-sem-fundo-750.webp",
      "public/brand/recruitind-simbolo-sem-fundo-498.webp",
      "public/brand/recruitind-simbolo-sem-fundo-360.webp",
      "public/brand/recruitind-simbolo-sem-fundo-240.webp",
    ]) {
      const { data, info } = await sharp(join(root, file)).raw().toBuffer({ resolveWithObject: true });
      expect(info.channels, file).toBe(4);
      const { width: w, height: h } = info;
      const alpha = (x: number, y: number) => data[(y * w + x) * 4 + 3]!;
      let visibleOnBorder = 0;
      for (let x = 0; x < w; x++) {
        if (alpha(x, 0) > 8) visibleOnBorder++;
        if (alpha(x, h - 1) > 8) visibleOnBorder++;
      }
      for (let y = 0; y < h; y++) {
        if (alpha(0, y) > 8) visibleOnBorder++;
        if (alpha(w - 1, y) > 8) visibleOnBorder++;
      }
      expect(visibleOnBorder, `${file}: engrenagem cortada na borda`).toBe(0);
      for (const [x, y] of [
        [0, 0],
        [w - 1, 0],
        [0, h - 1],
        [w - 1, h - 1],
      ] as const) {
        expect(alpha(x, y), `${file} (${x},${y})`).toBe(0);
      }
      let opaque = 0;
      for (let i = 3; i < data.length; i += 4) if (data[i] === 255) opaque++;
      expect(opaque / (w * h), file).toBeGreaterThan(0.1);
    }
    const png = await sharp(join(root, "public/brand/recruitind-simbolo-sem-fundo.png")).metadata();
    expect({ w: png.width, h: png.height, alpha: png.hasAlpha }).toEqual({ w: 498, h: 601, alpha: true });
  });

  it("as dimensões declaradas batem com os arquivos", () => {
    expect(pngSize(join(root, "public/brand/recruitind-logo-sem-fundo-1457.png"))).toEqual(
      LOGO_DIMENSIONS.wordmark,
    );
    expect(pngSize(join(root, "public/brand/recruitind-simbolo-sem-fundo.png"))).toEqual(
      LOGO_DIMENSIONS.symbol,
    );
    expect(jpegSize(join(root, "public/brand/recruitind-og-1200x630.jpg"))).toEqual(
      LOGO_DIMENSIONS.share,
    );
  });

  it("todo caminho de LOGO_ASSETS existe em public/", () => {
    const paths = [
      LOGO_ASSETS.wordmark,
      LOGO_ASSETS.symbol,
      LOGO_ASSETS.share,
      ...LOGO_ASSETS.wordmarkSrcSet.split(",").map((part) => part.trim().split(" ")[0]!),
      ...LOGO_ASSETS.symbolSrcSet.split(",").map((part) => part.trim().split(" ")[0]!),
    ];
    for (const p of paths) {
      expect(existsSync(join(root, "public", p.split("?")[0]!)), p).toBe(true);
    }
  });

  it("ícones PWA e de app são quadrados nos tamanhos esperados", () => {
    const expected: Array<[string, number]> = [
      ["public/icons/ri-16.png", 16],
      ["public/icons/ri-32.png", 32],
      ["public/icons/ri-192.png", 192],
      ["public/icons/ri-512.png", 512],
      ["public/icons/ri-512-maskable.png", 512],
      ["public/icons/ri-apple-touch.png", 180],
      ["app/icon.png", 512],
      ["app/apple-icon.png", 180],
    ];
    for (const [file, size] of expected) {
      expect(pngSize(join(root, file)), file).toEqual({ width: size, height: size });
    }
  });

  it("a arte antiga (com 'INDUSTRIAL RECRUITMENT' e símbolo antigo) não existe mais", () => {
    for (const old of [
      "public/logo-recruta.png",
      "public/logo-recruta.webp",
      "public/logo-recruta-trim.png",
      "public/logo-recruta-trim.webp",
      "public/logo-recruta-full.png",
      "public/logo-recruitind-home.png",
      "public/logo-recruitind-home.webp",
      "public/simbolo-recruta.png",
      "public/symbol-ri.png",
      "public/icons/symbol-ri.png",
    ]) {
      expect(existsSync(join(root, old)), old).toBe(false);
    }
  });

  it("o logotipo completo (variant horizontal) só é usado na home; o resto do site usa o símbolo", () => {
    const hits: string[] = [];
    const walk = (dir: string) => {
      for (const name of readdirSync(dir)) {
        if (name === "node_modules" || name === ".next" || name === "__tests__") continue;
        const full = join(dir, name);
        if (statSync(full).isDirectory()) walk(full);
        else if (/\.tsx$/.test(name) && /variant=["']horizontal["']/.test(readFileSync(full, "utf8"))) {
          hits.push(full.replace(root + "/", ""));
        }
      }
    };
    walk(join(root, "app"));
    walk(join(root, "components"));
    expect(hits.filter((f) => !f.startsWith("components/brand/"))).toEqual(["app/page.tsx"]);
  });
});
