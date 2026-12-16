import { describe, expect, it } from "vitest";
import {
  SEGMENTOS_INDUSTRIA,
  isKnownIndustrySegment,
  segmentSearchTerms,
} from "@/lib/jobs/job-segment-match";

describe("job-segment-match", () => {
  it("reconhece os segmentos da plataforma", () => {
    expect(SEGMENTOS_INDUSTRIA.length).toBeGreaterThan(0);
    for (const segmento of SEGMENTOS_INDUSTRIA) {
      expect(isKnownIndustrySegment(segmento)).toBe(true);
    }
    expect(isKnownIndustrySegment("Inventado")).toBe(false);
  });

  it("expande sinônimos sem inventar lista artificial fora da taxonomia", () => {
    const terms = segmentSearchTerms("Plástico");
    expect(terms).toEqual(expect.arrayContaining(["Plástico", "Plastico", "Borracha"]));
    expect(segmentSearchTerms("  ")).toEqual([]);
    expect(segmentSearchTerms("Custom")).toEqual(["Custom"]);
  });
});
