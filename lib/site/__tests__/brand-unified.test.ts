import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { brandOwnerLine } from "@/lib/legal/brand-owner-line";

const root = resolve(__dirname, "../../..");

function walk(dir: string, exts: string[], out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    if (name === "node_modules" || name === ".next" || name === "__tests__") continue;
    const full = join(dir, name);
    if (statSync(full).isDirectory()) walk(full, exts, out);
    else if (exts.some((ext) => full.endsWith(ext))) out.push(full);
  }
  return out;
}

const USER_FACING = [
  ...walk(join(root, "lib/i18n/messages"), [".ts", ".json"]),
  ...walk(join(root, "app"), [".tsx"]),
  ...walk(join(root, "components"), [".tsx"]),
  join(root, "lib/cadastro-termos.ts"),
  join(root, "public/llms.txt"),
];

describe("marca unificada: RecruitInd", () => {
  it("nenhum texto da interface usa Recruta Indústria, Recruta ou Industrial Recruitment", () => {
    const offenders: string[] = [];
    for (const file of USER_FACING) {
      const text = readFileSync(file, "utf8");
      if (/Recruta[ -]Ind[uú]stria|(?<![A-Za-z])Recruta(?![A-Za-z])|(?<![A-Za-z])RECRUTA(?![A-Za-z])|Industrial Recruitment/.test(text.replace(/RECRUTAMENTO/g, ""))) {
        const hit = text
          .split("\n")
          .findIndex((line) => /Recruta[ -]Ind[uú]stria|(?<![A-Za-z])Recruta(?![A-Za-z])|(?<![A-Za-z])RECRUTA(?![A-Za-z])|Industrial Recruitment/.test(line));
        offenders.push(`${file.replace(root, "")}:${hit + 1}`);
      }
    }
    expect(offenders).toEqual([]);
  });

  it("Imperium Corporate aparece só nos textos jurídicos e na linha 'marca operada por'", () => {
    const offenders = USER_FACING.filter((file) => /Imperium/i.test(readFileSync(file, "utf8")));
    expect(offenders.map((f) => f.replace(root, ""))).toEqual([]);
  });

  it("linha do rodapé deixa claro que RecruitInd é a marca e Imperium Corporate a operadora", () => {
    expect(brandOwnerLine("pt-BR")).toBe(
      "RecruitInd é uma marca comercial operada por Imperium Corporate · CNPJ 51.989.529/0001-10",
    );
    expect(brandOwnerLine("en")).toBe(
      "RecruitInd is a commercial brand operated by Imperium Corporate · CNPJ 51.989.529/0001-10",
    );
  });
});
