import { describe, expect, it } from "vitest";
import {
  CONTROLLER_CNPJ_DIGITS,
  CONTROLLER_CNPJ_DISPLAY,
  CONTROLLER_LEGAL_NAME,
  CONTROLLER_PUBLIC_LINE,
} from "@/lib/legal/controller-identity";

function cnpjChecksumOk(digits: string): boolean {
  if (!/^\d{14}$/.test(digits) || /^(\d)\1{13}$/.test(digits)) return false;
  const dig = (nums: string, pesos: number[]) => {
    const sum = [...nums].reduce((acc, d, i) => acc + Number(d) * pesos[i]!, 0);
    const r = sum % 11;
    return r < 2 ? "0" : String(11 - r);
  };
  const d1 = dig(digits.slice(0, 12), [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
  const d2 = dig(digits.slice(0, 12) + d1, [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
  return digits.endsWith(d1 + d2);
}

describe("controller-identity", () => {
  it("mantém CNPJ válido e formatado sob Imperium Corporate", () => {
    expect(CONTROLLER_LEGAL_NAME).toBe("Imperium Corporate");
    expect(CONTROLLER_CNPJ_DIGITS).toBe("51989529000110");
    expect(cnpjChecksumOk(CONTROLLER_CNPJ_DIGITS)).toBe(true);
    expect(CONTROLLER_CNPJ_DISPLAY).toBe("51.989.529/0001-10");
    expect(CONTROLLER_PUBLIC_LINE).toContain(CONTROLLER_LEGAL_NAME);
    expect(CONTROLLER_PUBLIC_LINE).toContain(CONTROLLER_CNPJ_DISPLAY);
    expect(CONTROLLER_PUBLIC_LINE).not.toMatch(/Recruta/i);
  });
});
