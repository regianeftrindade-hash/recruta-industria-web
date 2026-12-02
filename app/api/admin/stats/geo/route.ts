import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAdmin, getAdminEmails } from "@/lib/auth/admin-auth";
import {
  getAdminExcludedTestAccounts,
  getAdminStatsBaselineAt,
} from "@/lib/admin/admin-exclude-test-accounts";
import {
  GEO_UNKNOWN,
  aggregateJobsByGeo,
  groupCountRows,
  mergeSupplyDemand,
  rowsToCsv,
  type GeoCountRow,
} from "@/lib/admin/geo-stats";

function parseDate(value: string | null, fallback: Date): Date {
  if (!value) return fallback;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? fallback : parsed;
}

function isActiveSubscription(expiresAt: Date | null | undefined): boolean {
  if (!expiresAt) return true;
  return expiresAt.getTime() > Date.now();
}

export async function GET(request: NextRequest) {
  const denied = await requireAdmin(request);
  if (denied) return denied;

  try {
    const { searchParams } = new URL(request.url);
    const format = (searchParams.get("format") || "json").toLowerCase();
    const levelParam = (searchParams.get("level") || "country").toLowerCase();
    const level =
      levelParam === "state" || levelParam === "city" ? levelParam : "country";

    const countryFilter = (searchParams.get("country") || "").trim().toUpperCase();
    const estadoFilter = (searchParams.get("estado") || "").trim();
    const cidadeFilter = (searchParams.get("cidade") || "").trim();
    const planFilter = (searchParams.get("plan") || "").trim().toUpperCase();
    const companyStatus = (searchParams.get("companyStatus") || "").trim().toUpperCase();
    const profileStatus = (searchParams.get("profileStatus") || "").trim().toUpperCase();
    const jobStatus = (searchParams.get("jobStatus") || "").trim().toUpperCase();
    const jobOrigin = (searchParams.get("jobOrigin") || "").trim().toUpperCase();
    const scope = (searchParams.get("scope") || "all").toLowerCase();

    const baselineAt = getAdminStatsBaselineAt();
    const from = parseDate(searchParams.get("from"), baselineAt);
    const toRaw = searchParams.get("to");
    const to = toRaw ? parseDate(toRaw, new Date()) : new Date();
    // inclusive end-of-day for `to` date-only
    const toExclusive = new Date(to);
    if (toRaw && /^\d{4}-\d{2}-\d{2}$/.test(toRaw)) {
      toExclusive.setUTCHours(23, 59, 59, 999);
    }

    const { userIds: excludedIds } = await getAdminExcludedTestAccounts();
    const adminEmails = getAdminEmails();
    const adminUsers = adminEmails.length
      ? await prisma.user.findMany({
          where: { email: { in: adminEmails, mode: "insensitive" } },
          select: { id: true },
        })
      : [];
    const excludeIds = [...new Set([...excludedIds, ...adminUsers.map((u) => u.id)])];
    const notExcluded = excludeIds.length ? { userId: { notIn: excludeIds } } : {};

    const createdRange = { gte: from, lte: toExclusive };

    // —— Profissionais (Profile) ——
    const profileWhere = {
      ...notExcluded,
      createdAt: createdRange,
      ...(profileStatus ? { status: profileStatus } : {}),
      ...(countryFilter ? { countryCode: countryFilter } : {}),
      ...(estadoFilter ? { estado: { equals: estadoFilter, mode: "insensitive" as const } } : {}),
      ...(cidadeFilter ? { cidade: { equals: cidadeFilter, mode: "insensitive" as const } } : {}),
    };

    const profileGroups =
      scope === "companies" || scope === "jobs"
        ? []
        : await prisma.profile
            .groupBy({
              by:
                level === "city"
                  ? ["countryCode", "estado", "cidade"]
                  : level === "state"
                    ? ["countryCode", "estado"]
                    : ["countryCode"],
              where: profileWhere,
              _count: { _all: true },
            })
            .catch(() => []);

    const professionals: GeoCountRow[] = groupCountRows(
      profileGroups.map((row) => ({
        countryCode: row.countryCode,
        estado: "estado" in row ? (row as { estado: string | null }).estado : null,
        cidade: "cidade" in row ? (row as { cidade: string | null }).cidade : null,
        count: row._count._all,
      })),
      level,
    );

    const profileStatusGroups =
      scope === "companies" || scope === "jobs"
        ? []
        : await prisma.profile
            .groupBy({
              by: ["status"],
              where: profileWhere,
              _count: { _all: true },
            })
            .catch(() => []);

    const professionalsByStatus = Object.fromEntries(
      profileStatusGroups.map((row) => [row.status || "UNKNOWN", row._count._all]),
    );

    // —— Empresas ——
    const companyWhere = {
      ...notExcluded,
      createdAt: createdRange,
      ...(companyStatus ? { verificationStatus: companyStatus } : {}),
      ...(countryFilter ? { countryCode: countryFilter } : {}),
      ...(estadoFilter ? { estado: { equals: estadoFilter, mode: "insensitive" as const } } : {}),
      ...(cidadeFilter ? { cidade: { equals: cidadeFilter, mode: "insensitive" as const } } : {}),
      ...(planFilter
        ? planFilter === "FREE"
          ? {
              OR: [
                { planTier: "FREE" },
                { planTier: { not: "FREE" }, subscriptionExpiresAt: { lt: new Date() } },
              ],
            }
          : {
              planTier: planFilter,
              OR: [{ subscriptionExpiresAt: null }, { subscriptionExpiresAt: { gt: new Date() } }],
            }
        : {}),
    };

    const companyGroups =
      scope === "professionals" || scope === "jobs"
        ? []
        : await prisma.company
            .groupBy({
              by:
                level === "city"
                  ? ["countryCode", "estado", "cidade"]
                  : level === "state"
                    ? ["countryCode", "estado"]
                    : ["countryCode"],
              where: companyWhere,
              _count: { _all: true },
            })
            .catch(() => []);

    const companies: GeoCountRow[] = groupCountRows(
      companyGroups.map((row) => ({
        countryCode: row.countryCode,
        estado: "estado" in row ? (row as { estado: string | null }).estado : null,
        cidade: "cidade" in row ? (row as { cidade: string | null }).cidade : null,
        count: row._count._all,
      })),
      level,
    );

    const companyStatusGroups =
      scope === "professionals" || scope === "jobs"
        ? []
        : await prisma.company
            .groupBy({
              by: ["verificationStatus"],
              where: companyWhere,
              _count: { _all: true },
            })
            .catch(() => []);

    const companiesByVerification = Object.fromEntries(
      companyStatusGroups.map((row) => [row.verificationStatus || "UNKNOWN", row._count._all]),
    );

    // Planos pagos por localidade (empresas com plano ativo ≠ FREE)
    const paidCompanies =
      scope === "professionals" || scope === "jobs"
        ? []
        : await prisma.company
            .findMany({
              where: {
                ...notExcluded,
                createdAt: createdRange,
                planTier: { not: "FREE" },
                ...(countryFilter ? { countryCode: countryFilter } : {}),
                ...(estadoFilter
                  ? { estado: { equals: estadoFilter, mode: "insensitive" as const } }
                  : {}),
                ...(cidadeFilter
                  ? { cidade: { equals: cidadeFilter, mode: "insensitive" as const } }
                  : {}),
              },
              select: {
                countryCode: true,
                estado: true,
                cidade: true,
                planTier: true,
                subscriptionExpiresAt: true,
              },
            })
            .catch(() => []);

    const paidActive = paidCompanies.filter((c) => isActiveSubscription(c.subscriptionExpiresAt));
    const paidByLocality = groupCountRows(
      paidActive.map((c) => ({
        countryCode: c.countryCode,
        estado: c.estado,
        cidade: c.cidade,
        count: 1,
      })),
      level,
    );

    // —— Vagas ——
    const jobWhere = {
      createdAt: createdRange,
      ...(jobStatus ? { status: jobStatus } : {}),
      ...(jobOrigin ? { origin: jobOrigin } : {}),
      ...(countryFilter ? { countryCode: countryFilter } : {}),
    };

    const jobRows =
      scope === "professionals" || scope === "companies"
        ? []
        : await prisma.jobPosting
            .findMany({
              where: jobWhere,
              select: {
                countryCode: true,
                workplace: true,
                status: true,
                origin: true,
                createdAt: true,
              },
            })
            .catch(() => []);

    const jobsAgg = aggregateJobsByGeo(jobRows, {
      countryCode: countryFilter || undefined,
      estado: estadoFilter || undefined,
      cidade: cidadeFilter || undefined,
    });

    const jobsBreakdown =
      level === "city" ? jobsAgg.byCity : level === "state" ? jobsAgg.byState : jobsAgg.byCountry;

    // —— Qualidade (contagens reais, sem alterar registros) ——
    const [
      professionalsMissingEstado,
      professionalsMissingCidade,
      companiesMissingEstado,
      companiesMissingCidade,
    ] = await Promise.all([
      scope === "companies" || scope === "jobs"
        ? Promise.resolve(0)
        : prisma.profile.count({
            where: {
              ...notExcluded,
              createdAt: createdRange,
              OR: [{ estado: null }, { estado: "" }],
            },
          }),
      scope === "companies" || scope === "jobs"
        ? Promise.resolve(0)
        : prisma.profile.count({
            where: {
              ...notExcluded,
              createdAt: createdRange,
              OR: [{ cidade: null }, { cidade: "" }],
            },
          }),
      scope === "professionals" || scope === "jobs"
        ? Promise.resolve(0)
        : prisma.company.count({
            where: {
              ...notExcluded,
              createdAt: createdRange,
              OR: [{ estado: null }, { estado: "" }],
            },
          }),
      scope === "professionals" || scope === "jobs"
        ? Promise.resolve(0)
        : prisma.company.count({
            where: {
              ...notExcluded,
              createdAt: createdRange,
              OR: [{ cidade: null }, { cidade: "" }],
            },
          }),
    ]);

    const quality = {
      professionalsMissingEstado,
      professionalsMissingCidade,
      companiesMissingEstado,
      companiesMissingCidade,
      jobsMissingWorkplace: jobsAgg.quality.jobsMissingWorkplace,
      jobsUnparsedState: jobsAgg.quality.jobsUnparsedState,
      note:
        'countryCode usa default "BR" no schema — não distingue Brasil informado de cadastro sem país. Cidade/estado nulos entram em "(não informado)".',
    };

    // —— Crescimento / ranking ——
    const topProfessionalLocalities = professionals.slice(0, 15);
    const topCompanyLocalities = companies.slice(0, 15);
    const topJobLocalities = jobsBreakdown.slice(0, 15);
    const supplyDemand = mergeSupplyDemand(professionals, jobsBreakdown, level).slice(0, 30);

    // Evolução mensal (por mês civil no intervalo) — totais globais filtrados, sem inventar
    const monthKey = (d: Date) =>
      `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;

    const monthlyMap = new Map<string, { professionals: number; companies: number; jobs: number }>();
    const ensureMonth = (key: string) => {
      if (!monthlyMap.has(key)) monthlyMap.set(key, { professionals: 0, companies: 0, jobs: 0 });
      return monthlyMap.get(key)!;
    };

    if (scope !== "companies" && scope !== "jobs") {
      const proCreated = await prisma.profile.findMany({
        where: profileWhere,
        select: { createdAt: true },
      });
      for (const row of proCreated) ensureMonth(monthKey(row.createdAt)).professionals += 1;
    }
    if (scope !== "professionals" && scope !== "jobs") {
      const companyCreated = await prisma.company.findMany({
        where: companyWhere,
        select: { createdAt: true },
      });
      for (const row of companyCreated) ensureMonth(monthKey(row.createdAt)).companies += 1;
    }
    for (const row of jobRows) ensureMonth(monthKey(row.createdAt)).jobs += 1;

    const monthly = [...monthlyMap.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([month, counts]) => ({ month, ...counts }));

    const totals = {
      professionals: professionals.reduce((s, r) => s + r.count, 0),
      companies: companies.reduce((s, r) => s + r.count, 0),
      jobs: jobsBreakdown.reduce((s, r) => s + r.count, 0),
      paidCompanies: paidActive.length,
    };

    const payload = {
      generatedAt: new Date().toISOString(),
      filters: {
        level,
        scope,
        country: countryFilter || null,
        estado: estadoFilter || null,
        cidade: cidadeFilter || null,
        plan: planFilter || null,
        companyStatus: companyStatus || null,
        profileStatus: profileStatus || null,
        jobStatus: jobStatus || null,
        jobOrigin: jobOrigin || null,
        from: from.toISOString(),
        to: toExclusive.toISOString(),
      },
      totals,
      professionals,
      professionalsByStatus,
      companies,
      companiesByVerification,
      paidCompaniesByLocality: paidByLocality,
      jobs: jobsBreakdown,
      rankings: {
        professionals: topProfessionalLocalities,
        companies: topCompanyLocalities,
        jobs: topJobLocalities,
        supplyDemand,
      },
      monthly,
      quality,
      labels: {
        unknown: GEO_UNKNOWN,
      },
    };

    if (format === "csv") {
      const headers = [
        "tipo",
        "pais",
        "estado",
        "cidade",
        "quantidade",
        "percentual",
        "vagas_publicadas",
        "vagas_encerradas",
        "origem_admin",
        "origem_empresa",
      ];
      const rows: Array<Array<string | number | null>> = [];

      for (const row of professionals) {
        rows.push([
          "profissional",
          row.countryCode,
          row.estado,
          row.cidade,
          row.count,
          row.pct,
          null,
          null,
          null,
          null,
        ]);
      }
      for (const row of companies) {
        rows.push([
          "empresa",
          row.countryCode,
          row.estado,
          row.cidade,
          row.count,
          row.pct,
          null,
          null,
          null,
          null,
        ]);
      }
      for (const row of jobsBreakdown) {
        rows.push([
          "vaga",
          row.countryCode,
          row.estado,
          row.cidade,
          row.count,
          row.pct,
          row.published,
          row.closed,
          row.originAdmin,
          row.originCompany,
        ]);
      }

      const csv = rowsToCsv(headers, rows);
      return new NextResponse(csv, {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="recruta-geo-${level}.csv"`,
          "Cache-Control": "no-store",
        },
      });
    }

    return NextResponse.json(payload);
  } catch (error) {
    console.error("[admin/stats/geo]", error);
    return NextResponse.json({ error: "Falha ao calcular indicadores geográficos." }, { status: 500 });
  }
}
