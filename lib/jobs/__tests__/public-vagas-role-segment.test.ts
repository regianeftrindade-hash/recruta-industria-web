import { describe, expect, it } from "vitest";
import { hrefListaVagas, temFiltroDeVaga } from "@/lib/jobs/public-vagas-filtros";

describe("filtros públicos cargo e segmento", () => {
  it("considera cargo e segmento como filtro ativo", () => {
    expect(temFiltroDeVaga({ cargo: "Soldador" })).toBe(true);
    expect(temFiltroDeVaga({ segmento: "Automotiva" })).toBe(true);
    expect(temFiltroDeVaga({})).toBe(false);
  });

  it("preserva cargo e segmento na paginação da lista", () => {
    const href = hrefListaVagas(
      {
        cargo: "Operador CNC",
        segmento: "Metalúrgica",
        pais: "BR",
        estado: "SP",
        cidade: "Campinas",
      },
      2,
    );
    expect(href).toContain("cargo=Operador+CNC");
    expect(href).toContain("segmento=Metal%C3%BArgica");
    expect(href).toContain("pais=BR");
    expect(href).toContain("estado=SP");
    expect(href).toContain("cidade=Campinas");
    expect(href).toContain("pagina=2");
  });

  it("limpa a lista quando não há filtros", () => {
    expect(hrefListaVagas({})).toBe("/vagas");
  });
});
