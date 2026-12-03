import { describe, expect, it } from "vitest";
import {
  buildBaseSalary,
  buildJobPostingJsonLd,
  deadlineToValidThroughIso,
  isValidThroughExpired,
  resolveJobValidThroughIso,
  schemaEmploymentType,
} from "@/lib/seo/job-posting-jsonld";

describe("JobPosting JSON-LD", () => {
  it("não mapeia CLT para FULL_TIME sem evidência de jornada", () => {
    expect(schemaEmploymentType("CLT")).toBeUndefined();
    expect(schemaEmploymentType("PJ")).toBe("CONTRACTOR");
    expect(schemaEmploymentType("ESTAGIO")).toBe("INTERN");
    expect(schemaEmploymentType("TEMPORARIO")).toBe("TEMPORARY");
    expect(schemaEmploymentType("FREELANCER")).toBe("CONTRACTOR");
    expect(schemaEmploymentType("OUTRO")).toBe("OTHER");
    expect(schemaEmploymentType(null)).toBeUndefined();
  });

  it("não emite baseSalary sem valor numérico confiável", () => {
    expect(buildBaseSalary(null, false, "BRL")).toBeUndefined();
    expect(buildBaseSalary(350000, true, "BRL")).toBeUndefined();
    expect(buildBaseSalary(0, false, "BRL")).toBeUndefined();
  });

  it("emite baseSalary com valor em unidade principal quando há centavos", () => {
    const salary = buildBaseSalary(350000, false, "BRL");
    expect(salary).toMatchObject({
      "@type": "MonetaryAmount",
      currency: "BRL",
      value: { "@type": "QuantitativeValue", value: 3500, unitText: "MONTH" },
    });
  });

  it("alinha validThrough ao prazo DD/MM/YYYY da UI", () => {
    expect(deadlineToValidThroughIso("30/10/2026")).toBe("2026-10-30");
    expect(
      resolveJobValidThroughIso({
        applicationInstructions: "Prazo: até 30/10/2026.",
      }),
    ).toBe("2026-10-30");
  });

  it("omite JobPosting quando o prazo já venceu", () => {
    const json = buildJobPostingJsonLd({
      id: "cmvig4kmr0000jm01gv6sr929",
      title: "Soldador",
      description: "Vaga industrial",
      companyLabel: "Empresa Exemplo",
      publicationDateIso: "2026-01-01",
      contractType: "CLT",
      applicationInstructions: "até 01/01/2020",
    });
    expect(json).toBeNull();
    expect(isValidThroughExpired("2020-01-01", new Date("2026-12-03T00:00:00Z"))).toBe(true);
  });

  it("inclui validThrough futuro e omite employmentType para CLT", () => {
    const json = buildJobPostingJsonLd({
      id: "cmvig4kmr0000jm01gv6sr929",
      title: "Soldador",
      description: "Vaga industrial",
      companyLabel: "Empresa Exemplo",
      publicationDateIso: "2026-12-01",
      salaryCents: null,
      salaryNegotiable: true,
      contractType: "CLT",
      currency: "BRL",
      countryCode: "BR",
      workplace: "Campinas/SP",
      observations: "Candidaturas abertas até 31/12/2099, conforme o anúncio.",
    });
    expect(json).not.toBeNull();
    expect(json?.employmentType).toBeUndefined();
    expect(json?.baseSalary).toBeUndefined();
    expect(json?.validThrough).toBe("2099-12-31");
  });

  it("sem prazo confiável omite validThrough e ainda emite o JobPosting", () => {
    const json = buildJobPostingJsonLd({
      id: "cmvig4kmr0000jm01gv6sr929",
      title: "Analista",
      description: "Sem prazo",
      companyLabel: "Empresa",
      contractType: "PJ",
      salaryCents: 500000,
      salaryNegotiable: false,
      currency: "USD",
    });
    expect(json?.validThrough).toBeUndefined();
    expect(json?.employmentType).toBe("CONTRACTOR");
    expect(json?.baseSalary).toMatchObject({
      currency: "USD",
      value: { value: 5000 },
    });
  });
});
