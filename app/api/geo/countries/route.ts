import { NextRequest, NextResponse } from "next/server";
import { listCountries } from "@/lib/geo/localities";
import { matchSupportedLocale } from "@/lib/i18n/locales";
import { resolveInterfaceLocale } from "@/lib/i18n/resolve-interface-locale";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const fromQuery = matchSupportedLocale(request.nextUrl.searchParams.get("locale"));
  const locale = fromQuery ?? (await resolveInterfaceLocale());
  return NextResponse.json({ countries: listCountries(locale) });
}
