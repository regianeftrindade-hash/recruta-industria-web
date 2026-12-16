import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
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
    // No repositório ficam em metade da resolução (só redimensionamento, PNG sem perdas).
    expect(md5(join(root, "public/brand/recruitind-logo-horizontal.png"))).toBe(
      "6150144a3c675a263f891e5a54705fa4",
    );
    expect(md5(join(root, "public/brand/recruitind-simbolo.png"))).toBe(
      "40007aa36a0a81a87d18bbce83f9f8ef",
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

  it("as dimensões declaradas batem com os arquivos", () => {
    expect(jpegSize(join(root, "public/brand/recruitind-logo-horizontal-1536.jpg"))).toEqual(
      LOGO_DIMENSIONS.wordmark,
    );
    expect(jpegSize(join(root, "public/brand/recruitind-simbolo-500.jpg"))).toEqual(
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
});
