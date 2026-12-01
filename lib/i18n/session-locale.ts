import type { NextRequest, NextResponse } from "next/server";
import { encode, getToken } from "next-auth/jwt";
import type { SupportedLocale } from "@/lib/i18n/locales";

const SESSION_MAX_AGE = 8 * 60 * 60;
/** Mesmo cálculo do next-auth/core/lib/cookie.js — cookie > ~4KB vira .0/.1/... */
const ALLOWED_COOKIE_SIZE = 4096;
const ESTIMATED_EMPTY_COOKIE_SIZE = 163;
const CHUNK_SIZE = ALLOWED_COOKIE_SIZE - ESTIMATED_EMPTY_COOKIE_SIZE;

function sessionCookieName(): string {
  const secure = (process.env.NEXTAUTH_URL || "").startsWith("https://");
  return `${secure ? "__Secure-" : ""}next-auth.session-token`;
}

function sessionCookieOptions(secure: boolean, maxAge: number) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    path: "/",
    secure,
    maxAge,
  };
}

/** Apaga o token inteiro e os pedaços `.0`, `.1`, … para a próxima leitura não misturar cookies. */
function clearSessionCookies(request: NextRequest, response: NextResponse, name: string, secure: boolean) {
  const expire = sessionCookieOptions(secure, 0);
  response.cookies.set(name, "", expire);
  for (const cookie of request.cookies.getAll()) {
    if (cookie.name === name || cookie.name.startsWith(`${name}.`)) {
      response.cookies.set(cookie.name, "", expire);
    }
  }
}

function setSessionValue(response: NextResponse, name: string, value: string, secure: boolean) {
  const options = sessionCookieOptions(secure, SESSION_MAX_AGE);
  const chunkCount = Math.ceil(value.length / CHUNK_SIZE) || 1;
  if (chunkCount === 1) {
    response.cookies.set(name, value, options);
    return;
  }
  for (let i = 0; i < chunkCount; i += 1) {
    response.cookies.set(
      `${name}.${i}`,
      value.slice(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE),
      options,
    );
  }
}

/**
 * A conta autenticada vence o cookie na leitura.
 * Sem regravar o JWT, a tela continuaria no idioma antigo após o refresh.
 * Também reescreve tokens fatiados (`.0`, `.1`), limpando os pedaços antigos.
 */
export async function writeSessionLocale(
  request: NextRequest,
  response: NextResponse,
  locale: SupportedLocale,
): Promise<void> {
  const secret = process.env.NEXTAUTH_SECRET;
  if (!secret) return;

  const name = sessionCookieName();
  const secure = name.startsWith("__Secure-");

  try {
    const token = await getToken({ req: request, secret });
    if (!token) return;
    token.locale = locale;
    const encoded = await encode({ token, secret, maxAge: SESSION_MAX_AGE });
    clearSessionCookies(request, response, name, secure);
    setSessionValue(response, name, encoded, secure);
  } catch (error) {
    console.error("[i18n] Não atualizei o token de sessão:", error);
  }
}
