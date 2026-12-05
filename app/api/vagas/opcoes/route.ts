import { NextResponse } from "next/server";
import { listPublishedJobTitles } from "@/lib/jobs/job-posting-db";
import { SEGMENTOS_INDUSTRIA } from "@/lib/jobs/job-segment-match";
import { bindJobInterfaceLocale } from "@/lib/jobs/job-locale";
import { jsonError } from "@/lib/jobs/job-api";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** Facetas do filtro público: cargos reais das vagas + segmentos da plataforma. */
export async function GET() {
  try {
    await bindJobInterfaceLocale();
    const titles = await listPublishedJobTitles();
    return NextResponse.json({
      titles,
      segments: [...SEGMENTOS_INDUSTRIA],
    });
  } catch (error) {
    return jsonError(error, "Não foi possível carregar as opções de filtro.");
  }
}
