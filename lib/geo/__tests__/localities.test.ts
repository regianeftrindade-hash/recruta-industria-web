import { describe, expect, it } from "vitest";
import {
  countryHasStates,
  listCities,
  listCountries,
  listStates,
} from "@/lib/geo/localities";
import { composeWorkplace, parseWorkplace } from "@/lib/geo/workplace";

describe("localities", () => {
  it("lista países com Brasil primeiro", () => {
    const countries = listCountries("pt-BR");
    expect(countries[0]?.code).toBe("BR");
    expect(countries.some((c) => c.code === "US")).toBe(true);
    expect(countries.some((c) => c.code === "JP")).toBe(true);
  });

  it("lista estados do Brasil e dos EUA", () => {
    const br = listStates("BR", "pt-BR");
    const us = listStates("US", "en");
    expect(br.some((s) => s.code === "SP")).toBe(true);
    expect(us.some((s) => s.code === "CA")).toBe(true);
  });

  it("lista cidades de SP e reconhece país sem estados", () => {
    const sp = listCities("BR", "SP", "pt-BR");
    expect(sp.some((c) => /campinas/i.test(c.name))).toBe(true);
    // Países micro sem divisão: lista de estados vazia
    expect(countryHasStates("VA")).toBe(false);
  });

  it("compõe e interpreta workplace BR e internacional", () => {
    expect(composeWorkplace({ countryCode: "BR", stateCode: "SP", city: "Campinas" })).toBe(
      "Campinas/SP",
    );
    expect(parseWorkplace("Campinas/SP", "BR")).toEqual({ stateCode: "SP", city: "Campinas" });
    expect(
      composeWorkplace({ countryCode: "US", stateCode: "CA", stateName: "California", city: "Los Angeles" }),
    ).toBe("Los Angeles, California");
    expect(parseWorkplace("Los Angeles, California", "US").city).toBe("Los Angeles");
  });
});
