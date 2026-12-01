/** Monta o texto de workplace compatível com registros antigos (`Cidade/UF` no BR). */
export function composeWorkplace(input: {
  countryCode: string;
  stateCode?: string | null;
  stateName?: string | null;
  city?: string | null;
}): string {
  const country = input.countryCode.trim().toUpperCase() || "BR";
  const city = (input.city || "").trim();
  const stateCode = (input.stateCode || "").trim();
  const stateName = (input.stateName || "").trim();
  if (country === "BR") {
    if (city && stateCode) return `${city}/${stateCode}`;
    return city || stateCode || stateName;
  }
  if (city && (stateName || stateCode)) return `${city}, ${stateName || stateCode}`;
  return city || stateName || stateCode;
}

/** Interpreta workplace legado (`Cidade/UF`, `Cidade, Estado`, só cidade). */
export function parseWorkplace(
  workplace: string | null | undefined,
  countryCode = "BR",
): { stateCode: string; city: string } {
  const texto = (workplace || "").trim();
  if (!texto) return { stateCode: "", city: "" };
  const country = countryCode.trim().toUpperCase() || "BR";
  if (country === "BR") {
    if (/^[A-Z]{2}$/i.test(texto)) return { stateCode: texto.toUpperCase(), city: "" };
    const match = texto.match(/^(.*?)[\/\-–,]\s*([A-Za-z]{2})$/);
    if (match) return { stateCode: match[2].toUpperCase(), city: match[1].trim() };
    return { stateCode: "", city: texto };
  }
  const comma = texto.match(/^(.*?),\s*(.+)$/);
  if (comma) {
    const maybeState = comma[2].trim();
    if (/^[A-Za-z]{2}$/.test(maybeState)) {
      return { stateCode: maybeState.toUpperCase(), city: comma[1].trim() };
    }
    // Nome da subdivisão: guarda no stateCode o texto para filtro contains.
    return { stateCode: maybeState, city: comma[1].trim() };
  }
  return { stateCode: "", city: texto };
}
