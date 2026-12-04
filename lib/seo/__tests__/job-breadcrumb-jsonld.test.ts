import { describe, expect, it } from "vitest";
import { breadcrumbJsonLd } from "@/lib/seo/job-breadcrumb-jsonld";

describe("BreadcrumbList JSON-LD", () => {
  it("emite BreadcrumbList com home → vagas → vaga", () => {
    const raw = breadcrumbJsonLd(
      { id: "job-123", title: "Soldador MIG <especial>" },
      "Todas as vagas",
      "Página inicial",
    );
    expect(raw).not.toContain("<");
    expect(raw).toContain("\\u003c");

    const data = JSON.parse(raw) as {
      "@type": string;
      itemListElement: Array<{ position: number; name: string; item: string }>;
    };
    expect(data["@type"]).toBe("BreadcrumbList");
    expect(data.itemListElement).toHaveLength(3);
    expect(data.itemListElement[0]).toMatchObject({
      position: 1,
      name: "Página inicial",
      item: "https://www.recruitind.com/",
    });
    expect(data.itemListElement[1]).toMatchObject({
      position: 2,
      name: "Todas as vagas",
      item: "https://www.recruitind.com/vagas",
    });
    expect(data.itemListElement[2]).toMatchObject({
      position: 3,
      name: "Soldador MIG <especial>",
      item: "https://www.recruitind.com/vagas/job-123",
    });
  });
});
