import { NextRequest, NextResponse } from "next/server";
import { listCities } from "@/lib/geo/localities";
import { matchSupportedLocale } from "@/lib/i18n/locales";
import { resolveInterfaceLocale } from "@/lib/i18n/resolve-interface-locale";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const country = (request.nextUrl.searchParams.get("country") || "").trim().toUpperCase();
  const state = (request.nextUrl.searchParams.get("state") || "").trim();
  if (!/^[A-Z]{2}$/.test(country)) {
    return NextResponse.json({ cities: [] });
  }
  const fromQuery = matchSupportedLocale(request.nextUrl.searchParams.get("locale"));
  const locale = fromQuery ?? (await resolveInterfaceLocale());
  return NextResponse.json({ cities: listCities(country, state || null, locale) });
}
