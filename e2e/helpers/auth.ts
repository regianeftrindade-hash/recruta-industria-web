import type { APIRequestContext, Page } from "@playwright/test";
import {
  emailFingerprint,
  extractNextAuthError,
  extractSchemaDriftHint,
  normalizeE2eSecret,
} from "../../lib/e2e/login-diagnostics";

export class E2eLoginError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "E2eLoginError";
  }
}

export {
  emailFingerprint,
  extractNextAuthError,
  extractSchemaDriftHint,
  normalizeE2eSecret,
};

/**
 * Login via NextAuth credentials (sem mexer na UI do login).
 * Credenciais: E2E_COMPANY_* / E2E_PROFESSIONAL_* — ver docs/e2e-secrets.md
 */
export async function loginViaApi(
  request: APIRequestContext,
  page: Page,
  email: string,
  password: string,
  callbackUrl: string,
): Promise<void> {
  const normalizedEmail = normalizeE2eSecret(email).toLowerCase();
  const normalizedPassword = normalizeE2eSecret(password);

  const csrfRes = await request.get("/api/auth/csrf");
  if (!csrfRes.ok()) {
    throw new E2eLoginError(`CSRF HTTP ${csrfRes.status()} — site ou NextAuth indisponível`);
  }
  const csrfJson = (await csrfRes.json()) as { csrfToken?: string };
  const csrfToken = csrfJson.csrfToken;
  if (!csrfToken) {
    throw new E2eLoginError("CSRF token ausente — NextAuth não respondeu /api/auth/csrf");
  }

  const loginRes = await request.post("/api/auth/callback/credentials", {
    form: {
      csrfToken,
      email: normalizedEmail,
      password: normalizedPassword,
      redirect: "false",
      json: "true",
      callbackUrl,
    },
  });

  const status = loginRes.status();
  let body: { url?: string; error?: string } = {};
  try {
    body = (await loginRes.json()) as { url?: string; error?: string };
  } catch {
    /* corpo não-JSON (redirect/html) */
  }

  const authError = extractNextAuthError(body);
  const schemaHint = extractSchemaDriftHint(body.url || body.error || authError || "");
  if (authError || body.error || (!loginRes.ok() && status !== 302)) {
    const errLabel = authError || body.error || "sem-codigo";
    throw new E2eLoginError(
      `Login falhou (HTTP ${status}, ${errLabel}, ${emailFingerprint(normalizedEmail)}). ` +
        (schemaHint
          ? `Schema de produção desatualizado (${schemaHint}). Rode prisma migrate deploy (docs/ops-producao.md). `
          : errLabel === "CredentialsSignin"
            ? `CredentialsSignin: secret E2E inválido ou conta sem senha em produção (docs/e2e-secrets.md). `
            : `Confira e-mail/senha dos secrets E2E no GitHub — conta deve existir em produção. `),
    );
  }

  const state = await request.storageState();
  const hasSession = state.cookies.some(
    (c) =>
      c.name.includes("session-token") ||
      c.name === "next-auth.session-token" ||
      c.name === "__Secure-next-auth.session-token",
  );
  if (!hasSession) {
    throw new E2eLoginError(
      schemaHint
        ? `Login sem cookie de sessão — possível drift de schema (${schemaHint}). Rode prisma migrate deploy.`
        : "Login sem cookie de sessão — e-mail/senha dos secrets E2E provavelmente inválidos.",
    );
  }

  await page.context().addCookies(state.cookies);
}

/**
 * Garante pt-BR na sessão E2E (cookie + JWT + conta).
 * Specs logados em produção quebram se a conta estiver em outro idioma.
 */
export async function forceE2eLocale(
  request: APIRequestContext,
  page: Page,
  locale = "pt-BR",
): Promise<void> {
  const res = await request.post("/api/account/locale", {
    data: { locale },
  });
  if (!res.ok()) {
    // Fallback: só cookie — útil se a API de locale falhar no alvo.
    await page.context().addCookies([
      {
        name: "ri-locale",
        value: locale,
        url: process.env.E2E_BASE_URL || "http://127.0.0.1:3000",
      },
    ]);
    return;
  }
  const state = await request.storageState();
  await page.context().addCookies(state.cookies);
}

export async function loginCompanyViaApi(
  request: APIRequestContext,
  page: Page,
  email: string,
  password: string,
): Promise<void> {
  await loginViaApi(request, page, email, password, "/company/dashboard-empresa");
  await forceE2eLocale(request, page, "pt-BR");
}

export async function loginProfessionalViaApi(
  request: APIRequestContext,
  page: Page,
  email: string,
  password: string,
): Promise<void> {
  await loginViaApi(request, page, email, password, "/professional/dashboard");
  await forceE2eLocale(request, page, "pt-BR");
}

export function companyE2eCredentials(): { email: string; password: string } | null {
  const email = normalizeE2eSecret(process.env.E2E_COMPANY_EMAIL || "").toLowerCase();
  const password = normalizeE2eSecret(process.env.E2E_COMPANY_PASSWORD || "");
  if (!email || !password) return null;
  return { email, password };
}

export function professionalE2eCredentials(): { email: string; password: string } | null {
  const email = normalizeE2eSecret(process.env.E2E_PROFESSIONAL_EMAIL || "").toLowerCase();
  const password = normalizeE2eSecret(process.env.E2E_PROFESSIONAL_PASSWORD || "");
  if (!email || !password) return null;
  return { email, password };
}
