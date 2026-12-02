import { parseWorkplace } from "@/lib/geo/workplace";

export const GEO_UNKNOWN = "(não informado)" as const;

export type GeoBucketKey = {
  countryCode: string;
  estado: string;
  cidade: string;
};

export type GeoCountRow = GeoBucketKey & {
  count: number;
  pct: number;
};

export type GeoJobRow = GeoBucketKey & {
  count: number;
  pct: number;
  published: number;
  closed: number;
  draft: number;
  unpublished: number;
  originAdmin: number;
  originCompany: number;
};

export type GeoQualityReport = {
  professionalsMissingEstado: number;
  professionalsMissingCidade: number;
  companiesMissingEstado: number;
  companiesMissingCidade: number;
  jobsMissingWorkplace: number;
  jobsUnparsedState: number;
  note: string;
};

export function normalizeCountry(value: string | null | undefined): string {
  const code = (value || "").trim().toUpperCase();
  return code || GEO_UNKNOWN;
}

export function normalizePlace(value: string | null | undefined): string {
  const text = (value || "").trim();
  return text || GEO_UNKNOWN;
}

export function withPercentages<T extends { count: number }>(
  rows: T[],
): Array<T & { pct: number }> {
  const total = rows.reduce((sum, row) => sum + row.count, 0);
  return rows.map((row) => ({
    ...row,
    pct: total > 0 ? Math.round((row.count / total) * 1000) / 10 : 0,
  }));
}

export function sortByCountDesc<T extends { count: number }>(rows: T[]): T[] {
  return [...rows].sort((a, b) => b.count - a.count || 0);
}

/** Agrega vagas em memória (estado/cidade vêm de workplace). */
export function aggregateJobsByGeo(
  jobs: Array<{
    countryCode: string | null;
    workplace: string | null;
    status: string;
    origin: string;
  }>,
  filters?: { countryCode?: string; estado?: string; cidade?: string },
): {
  byCountry: GeoJobRow[];
  byState: GeoJobRow[];
  byCity: GeoJobRow[];
  quality: Pick<GeoQualityReport, "jobsMissingWorkplace" | "jobsUnparsedState">;
} {
  type Acc = {
    count: number;
    published: number;
    closed: number;
    draft: number;
    unpublished: number;
    originAdmin: number;
    originCompany: number;
  };

  const empty = (): Acc => ({
    count: 0,
    published: 0,
    closed: 0,
    draft: 0,
    unpublished: 0,
    originAdmin: 0,
    originCompany: 0,
  });

  const bump = (acc: Acc, job: (typeof jobs)[number]) => {
    acc.count += 1;
    const status = (job.status || "").toUpperCase();
    if (status === "PUBLISHED") acc.published += 1;
    else if (status === "CLOSED") acc.closed += 1;
    else if (status === "DRAFT") acc.draft += 1;
    else if (status === "UNPUBLISHED") acc.unpublished += 1;
    if ((job.origin || "").toUpperCase() === "COMPANY") acc.originCompany += 1;
    else acc.originAdmin += 1;
  };

  const byCountry = new Map<string, Acc>();
  const byState = new Map<string, Acc>();
  const byCity = new Map<string, Acc>();
  let jobsMissingWorkplace = 0;
  let jobsUnparsedState = 0;

  const filterCountry = filters?.countryCode?.trim().toUpperCase() || "";
  const filterEstado = filters?.estado?.trim() || "";
  const filterCidade = filters?.cidade?.trim().toLowerCase() || "";

  for (const job of jobs) {
    const countryCode = normalizeCountry(job.countryCode);
    const parsed = parseWorkplace(job.workplace, countryCode === GEO_UNKNOWN ? "BR" : countryCode);
    const estado = normalizePlace(parsed.stateCode);
    const cidade = normalizePlace(parsed.city);

    if (!(job.workplace || "").trim()) jobsMissingWorkplace += 1;
    if ((job.workplace || "").trim() && !parsed.stateCode) jobsUnparsedState += 1;

    if (filterCountry && countryCode !== filterCountry) continue;
    if (filterEstado && estado !== filterEstado && estado !== normalizePlace(filterEstado)) continue;
    if (filterCidade && cidade.toLowerCase() !== filterCidade) continue;

    const countryKey = countryCode;
    const stateKey = `${countryCode}||${estado}`;
    const cityKey = `${countryCode}||${estado}||${cidade}`;

    bump(byCountry.get(countryKey) || (byCountry.set(countryKey, empty()), byCountry.get(countryKey)!), job);
    bump(byState.get(stateKey) || (byState.set(stateKey, empty()), byState.get(stateKey)!), job);
    bump(byCity.get(cityKey) || (byCity.set(cityKey, empty()), byCity.get(cityKey)!), job);
  }

  const toCountryRows = (map: Map<string, Acc>): GeoJobRow[] =>
    withPercentages(
      sortByCountDesc(
        [...map.entries()].map(([key, acc]) => ({
          countryCode: key,
          estado: GEO_UNKNOWN,
          cidade: GEO_UNKNOWN,
          ...acc,
        })),
      ),
    );

  const toStateRows = (map: Map<string, Acc>): GeoJobRow[] =>
    withPercentages(
      sortByCountDesc(
        [...map.entries()].map(([key, acc]) => {
          const [countryCode, estado] = key.split("||");
          return {
            countryCode: countryCode || GEO_UNKNOWN,
            estado: estado || GEO_UNKNOWN,
            cidade: GEO_UNKNOWN,
            ...acc,
          };
        }),
      ),
    );

  const toCityRows = (map: Map<string, Acc>): GeoJobRow[] =>
    withPercentages(
      sortByCountDesc(
        [...map.entries()].map(([key, acc]) => {
          const [countryCode, estado, cidade] = key.split("||");
          return {
            countryCode: countryCode || GEO_UNKNOWN,
            estado: estado || GEO_UNKNOWN,
            cidade: cidade || GEO_UNKNOWN,
            ...acc,
          };
        }),
      ),
    );

  return {
    byCountry: toCountryRows(byCountry),
    byState: toStateRows(byState),
    byCity: toCityRows(byCity),
    quality: { jobsMissingWorkplace, jobsUnparsedState },
  };
}

export function mergeSupplyDemand(
  professionals: GeoCountRow[],
  jobs: Array<GeoBucketKey & { count: number }>,
  level: "country" | "state" | "city",
): Array<GeoBucketKey & { professionals: number; jobs: number; ratio: number | null }> {
  const keyOf = (row: GeoBucketKey) => {
    if (level === "country") return row.countryCode;
    if (level === "state") return `${row.countryCode}||${row.estado}`;
    return `${row.countryCode}||${row.estado}||${row.cidade}`;
  };

  const map = new Map<string, { countryCode: string; estado: string; cidade: string; professionals: number; jobs: number }>();

  for (const row of professionals) {
    const key = keyOf(row);
    map.set(key, {
      countryCode: row.countryCode,
      estado: level === "country" ? GEO_UNKNOWN : row.estado,
      cidade: level === "city" ? row.cidade : GEO_UNKNOWN,
      professionals: row.count,
      jobs: 0,
    });
  }

  for (const row of jobs) {
    const key = keyOf(row);
    const current = map.get(key) || {
      countryCode: row.countryCode,
      estado: level === "country" ? GEO_UNKNOWN : row.estado,
      cidade: level === "city" ? row.cidade : GEO_UNKNOWN,
      professionals: 0,
      jobs: 0,
    };
    current.jobs += row.count;
    map.set(key, current);
  }

  return [...map.values()]
    .map((row) => ({
      ...row,
      ratio: row.jobs > 0 ? Math.round((row.professionals / row.jobs) * 10) / 10 : null,
    }))
    .sort((a, b) => b.jobs + b.professionals - (a.jobs + a.professionals));
}

export function rowsToCsv(
  headers: string[],
  rows: Array<Array<string | number | null | undefined>>,
): string {
  const escape = (value: string | number | null | undefined) => {
    const text = value == null ? "" : String(value);
    if (/[",\n;]/.test(text)) return `"${text.replace(/"/g, '""')}"`;
    return text;
  };
  return [headers.map(escape).join(","), ...rows.map((row) => row.map(escape).join(","))].join("\n");
}

export function groupCountRows(
  entries: Array<{ countryCode: string; estado?: string | null; cidade?: string | null; count: number }>,
  level: "country" | "state" | "city",
): GeoCountRow[] {
  const map = new Map<string, GeoBucketKey & { count: number }>();

  for (const entry of entries) {
    const countryCode = normalizeCountry(entry.countryCode);
    const estado = normalizePlace(entry.estado);
    const cidade = normalizePlace(entry.cidade);
    let key = countryCode;
    let bucket: GeoBucketKey = { countryCode, estado: GEO_UNKNOWN, cidade: GEO_UNKNOWN };
    if (level === "state") {
      key = `${countryCode}||${estado}`;
      bucket = { countryCode, estado, cidade: GEO_UNKNOWN };
    } else if (level === "city") {
      key = `${countryCode}||${estado}||${cidade}`;
      bucket = { countryCode, estado, cidade };
    }
    const current = map.get(key) || { ...bucket, count: 0 };
    current.count += entry.count;
    map.set(key, current);
  }

  return withPercentages(sortByCountDesc([...map.values()]));
}
