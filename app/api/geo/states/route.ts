import { NextRequest, NextResponse } from "next/server";
import { listStates } from "@/lib/geo/localities";
import { resolveInterfaceLocale } from "@/lib/i18n/resolve-interface-locale";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const country = (request.nextUrl.searchParams.get("country") || "").trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(country)) {
    return NextResponse.json({ states: [] });
  }
  const locale = await resolveInterfaceLocale();
  return NextResponse.json({ states: listStates(country, locale) });
}
