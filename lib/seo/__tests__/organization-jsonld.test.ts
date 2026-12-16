import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

describe("Organization / WebSite JSON-LD", () => {
  const layout = readFileSync(join(process.cwd(), "app/layout.tsx"), "utf8");
  const vagaPage = readFileSync(join(process.cwd(), "app/vagas/[id]/page.tsx"), "utf8");

  it("não descreve a plataforma apenas como Brasil", () => {
    expect(layout).not.toMatch(
      /Plataforma de recrutamento industrial para empresas e profissionais no Brasil\./,
    );
    expect(layout).toMatch(/mercados internacionais|International|seo\.site\.description/);
    expect(layout).toMatch(/areaServed/);
    expect(layout).toMatch(/siteEmails\(\)|emails\.contact/);
  });

  it("expõe Organization contactPoint e WebSite SearchAction", () => {
    expect(layout).toMatch(/contactPoint/);
    expect(layout).toMatch(/customer support/);
    expect(layout).toMatch(/SearchAction/);
    expect(layout).toMatch(/\/vagas\?q=\{search_term_string\}/);
    expect(layout).toMatch(/organizationSameAs|sameAs/);
  });

  it("página de vaga mantém JobPosting e BreadcrumbList", () => {
    expect(vagaPage).toMatch(/jobPostingJsonLdString|JobPosting/);
    expect(vagaPage).toMatch(/breadcrumbJsonLd/);
    expect(vagaPage).toMatch(/surface\.jobs\.breadcrumb/);
  });

  it("Twitter card grande e imagem de compartilhamento 1200x630 com o logo oficial", () => {
    expect(layout).toMatch(/card:\s*"summary_large_image"/);
    expect(layout).toMatch(/LOGO_ASSETS\.share/);
    expect(layout).toMatch(/LOGO_DIMENSIONS\.share\.width/);
    expect(layout).not.toMatch(/logo-recruta[^"]*\.(png|webp)/);
  });
});
