import { resolveOperationalSiteOrigin } from "@/lib/site/origin";

/** Link dos e-mails de profissional e de empresa: a home, onde a pessoa entra na conta. */
export function emailHomeUrl(baseUrl?: string | null): string {
  if (baseUrl != null && String(baseUrl).trim()) {
    return `${String(baseUrl).trim().replace(/\/$/, "")}/`;
  }
  return `${resolveOperationalSiteOrigin()}/`;
}

/**
 * Sem sessão, o painel citado nos e-mails ia para o login e de lá para o cadastro.
 * Esses caminhos abrem a home.
 */
export function destinoEmailSemSessao(pathname: string): "/" | null {
  if (
    pathname === "/professional/dashboard"
    || pathname.startsWith("/professional/dashboard/")
    || pathname === "/company/dashboard-empresa"
    || pathname.startsWith("/company/dashboard-empresa/")
  ) {
    return "/";
  }
  return null;
}
