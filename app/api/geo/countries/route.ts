import { NextResponse } from "next/server";
import { listCountries } from "@/lib/geo/localities";
import { resolveInterfaceLocale } from "@/lib/i18n/resolve-interface-locale";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  const locale = await resolveInterfaceLocale();
  return NextResponse.json({ countries: listCountries(locale) });
}
