import "server-only";
import { City, Country, State } from "country-state-city";
export { composeWorkplace, parseWorkplace } from "@/lib/geo/workplace";

export type GeoCountry = { code: string; name: string };
export type GeoState = { code: string; name: string };
export type GeoCity = { name: string };

function displayLocale(locale?: string | null): string {
  const raw = (locale || "pt-BR").trim();
  return raw || "pt-BR";
}

/** Países ISO com nome no idioma pedido (Intl.DisplayNames). */
export function listCountries(locale?: string | null): GeoCountry[] {
  const loc = displayLocale(locale);
  const names = new Intl.DisplayNames([loc], { type: "region" });
  return Country.getAllCountries()
    .map((country) => ({
      code: country.isoCode,
      name: names.of(country.isoCode) || country.name,
    }))
    .sort((a, b) => {
      if (a.code === "BR") return -1;
      if (b.code === "BR") return 1;
      return a.name.localeCompare(b.name, loc);
    });
}

/** Estados / províncias / regiões do país. Lista vazia se o país não tiver divisão. */
export function listStates(countryCode: string, locale?: string | null): GeoState[] {
  const code = countryCode.trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(code)) return [];
  const loc = displayLocale(locale);
  return State.getStatesOfCountry(code)
    .map((state) => ({ code: state.isoCode, name: state.name }))
    .sort((a, b) => a.name.localeCompare(b.name, loc));
}

/** Cidades do estado; se o país não tiver estados, lista cidades do país. */
export function listCities(
  countryCode: string,
  stateCode?: string | null,
  locale?: string | null,
): GeoCity[] {
  const country = countryCode.trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(country)) return [];
  const loc = displayLocale(locale);
  const state = (stateCode || "").trim();
  const rows = state
    ? City.getCitiesOfState(country, state)
    : City.getCitiesOfCountry(country) || [];
  const unique = new Map<string, GeoCity>();
  for (const city of rows) {
    const name = city.name.trim();
    if (!name) continue;
    const key = name.toLocaleLowerCase(loc);
    if (!unique.has(key)) unique.set(key, { name });
  }
  return [...unique.values()].sort((a, b) => a.name.localeCompare(b.name, loc));
}

export function countryHasStates(countryCode: string): boolean {
  return listStates(countryCode).length > 0;
}
