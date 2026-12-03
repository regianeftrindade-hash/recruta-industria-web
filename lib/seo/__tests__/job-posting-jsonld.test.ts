import { describe, expect, it } from "vitest";
import {
  buildBaseSalary,
  buildJobPostingJsonLd,
  schemaEmploymentType,
} from "@/lib/seo/job-posting-jsonld";

describe("JobPosting JSON-LD", () => {
  it("mapeia tipos de contratação para enums Schema.org", () => {
    expect(schemaEmploymentType("CLT")).toBe("FULL_TIME");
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

  it("não inventa salário a partir de label e usa employmentType válido", () => {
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
    });
    expect(json.employmentType).toBe("FULL_TIME");
    expect(json.baseSalary).toBeUndefined();
    expect(json.validThrough).toBeUndefined();
    expect(json.url).toContain("/vagas/cmvig4kmr0000jm01gv6sr929");
  });

  it("inclui validThrough e TELECOMMUTE quando disponíveis", () => {
    const json = buildJobPostingJsonLd({
      id: "cmvig4kmr0000jm01gv6sr929",
      title: "Analista",
      description: "Remoto",
      companyLabel: "Empresa",
      salaryCents: 500000,
      salaryNegotiable: false,
      contractType: "PJ",
      workMode: "HOME_OFFICE",
      validThroughIso: "2027-01-31",
      currency: "USD",
      countryCode: "US",
    });
    expect(json.validThrough).toBe("2027-01-31");
    expect(json.jobLocationType).toBe("TELECOMMUTE");
    expect(json.employmentType).toBe("CONTRACTOR");
    expect(json.baseSalary).toMatchObject({
      currency: "USD",
      value: { value: 5000 },
    });
  });
});
