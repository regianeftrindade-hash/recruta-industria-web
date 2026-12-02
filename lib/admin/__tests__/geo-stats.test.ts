import { describe, expect, it } from "vitest";
import {
  GEO_UNKNOWN,
  aggregateJobsByGeo,
  groupCountRows,
  mergeSupplyDemand,
  rowsToCsv,
  withPercentages,
} from "@/lib/admin/geo-stats";

describe("geo-stats", () => {
  it("agrega vagas por país/estado/cidade a partir de workplace real", () => {
    const result = aggregateJobsByGeo([
      {
        countryCode: "BR",
        workplace: "Campinas/SP",
        status: "PUBLISHED",
        origin: "COMPANY",
      },
      {
        countryCode: "BR",
        workplace: "Campinas/SP",
        status: "CLOSED",
        origin: "ADMIN",
      },
      {
        countryCode: "BR",
        workplace: "Santos/SP",
        status: "PUBLISHED",
        origin: "COMPANY",
      },
      {
        countryCode: "US",
        workplace: "Los Angeles, CA",
        status: "PUBLISHED",
        origin: "ADMIN",
      },
      {
        countryCode: "BR",
        workplace: null,
        status: "DRAFT",
        origin: "ADMIN",
      },
    ]);

    expect(result.byCountry.find((r) => r.countryCode === "BR")?.count).toBe(4);
    expect(result.byCountry.find((r) => r.countryCode === "US")?.count).toBe(1);
    expect(result.byState.find((r) => r.estado === "SP")?.count).toBe(3);
    expect(result.byCity.find((r) => r.cidade === "Campinas")?.published).toBe(1);
    expect(result.byCity.find((r) => r.cidade === "Campinas")?.closed).toBe(1);
    expect(result.quality.jobsMissingWorkplace).toBe(1);
  });

  it("calcula percentuais e CSV agregado sem PII", () => {
    const rows = withPercentages([
      { countryCode: "BR", estado: GEO_UNKNOWN, cidade: GEO_UNKNOWN, count: 3 },
      { countryCode: "US", estado: GEO_UNKNOWN, cidade: GEO_UNKNOWN, count: 1 },
    ]);
    expect(rows[0]?.pct).toBe(75);
    expect(rows[1]?.pct).toBe(25);

    const csv = rowsToCsv(
      ["tipo", "pais", "quantidade"],
      [
        ["profissional", "BR", 3],
        ["profissional", "US", 1],
      ],
    );
    expect(csv).toContain("profissional,BR,3");
    expect(csv).not.toMatch(/@/);
  });

  it("cruza profissionais e vagas por localidade", () => {
    const merged = mergeSupplyDemand(
      groupCountRows(
        [
          { countryCode: "BR", estado: "SP", cidade: "Campinas", count: 10 },
          { countryCode: "BR", estado: "SP", cidade: "Santos", count: 2 },
        ],
        "city",
      ),
      [
        { countryCode: "BR", estado: "SP", cidade: "Campinas", count: 4 },
        { countryCode: "BR", estado: "RJ", cidade: "Niterói", count: 1 },
      ],
      "city",
    );

    const campinas = merged.find((r) => r.cidade === "Campinas");
    expect(campinas?.professionals).toBe(10);
    expect(campinas?.jobs).toBe(4);
    expect(campinas?.ratio).toBe(2.5);
    expect(merged.find((r) => r.cidade === "Niterói")?.professionals).toBe(0);
  });
});
