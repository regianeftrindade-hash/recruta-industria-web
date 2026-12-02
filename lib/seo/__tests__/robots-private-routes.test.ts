import { describe, expect, it } from "vitest";
import robots from "@/app/robots";

describe("robots.txt — rotas privadas", () => {
  it("desautoriza dashboards, pagamentos, perfil candidato e reset de senha", () => {
    const doc = robots();
    const rules = Array.isArray(doc.rules) ? doc.rules : [doc.rules];
    const disallow = new Set(
      rules.flatMap((rule) => {
        const list = rule?.disallow;
        if (!list) return [] as string[];
        return Array.isArray(list) ? list : [list];
      }),
    );

    for (const path of [
      "/api/",
      "/admin",
      "/admin/",
      "/admin-verify-2fa",
      "/login",
      "/login/",
      "/esqueci-senha",
      "/esqueci-senha/",
      "/reset-password",
      "/reset-password/",
      "/pagamento",
      "/pagamento/",
      "/professional/dashboard",
      "/professional/dashboard/",
      "/professional/pagamento",
      "/professional/checkout",
      "/professional/subscription",
      "/professional/upgrade",
      "/professional/success",
      "/professional/upgrade-success",
      "/company/dashboard-empresa",
      "/company/dashboard-empresa/",
      "/company/professional/",
      "/company/pagamento",
      "/company/success",
    ]) {
      expect(disallow.has(path), path).toBe(true);
    }

    expect(doc.sitemap).toBe("https://www.recrutaindustria.com/sitemap.xml");
    expect(doc.host).toBe("https://www.recrutaindustria.com");
  });
});
