import type { MetadataRoute } from "next";
import { listPublicJobs } from "@/lib/jobs/job-posting-db";
import { languageAlternates } from "@/lib/seo/language-alternates";
import { indexableSiteOrigin } from "@/lib/site/origin";

const SITE = indexableSiteOrigin();

/** Páginas públicas indexáveis. Cadastro fica de fora: noindex, follow no HTML. */
export const PUBLIC_SITEMAP_PAGES: Array<{
  path: string;
  priority: number;
  changeFrequency: MetadataRoute.Sitemap[0]["changeFrequency"];
}> = [
  { path: "/", priority: 1, changeFrequency: "weekly" },
  { path: "/vagas", priority: 0.9, changeFrequency: "daily" },
  { path: "/como-funciona", priority: 0.8, changeFrequency: "monthly" },
  { path: "/para-profissionais", priority: 0.8, changeFrequency: "monthly" },
  { path: "/para-empresas", priority: 0.8, changeFrequency: "monthly" },
  { path: "/planos", priority: 0.8, changeFrequency: "monthly" },
  { path: "/sobre", priority: 0.5, changeFrequency: "yearly" },
  { path: "/faq", priority: 0.6, changeFrequency: "monthly" },
  { path: "/contato", priority: 0.5, changeFrequency: "yearly" },
  { path: "/baixar-app", priority: 0.6, changeFrequency: "monthly" },
  { path: "/termos/uso", priority: 0.4, changeFrequency: "yearly" },
  { path: "/termos/privacidade", priority: 0.4, changeFrequency: "yearly" },
  { path: "/termos/autorizacao-dados", priority: 0.3, changeFrequency: "yearly" },
  { path: "/termos/declaracao-veracidade", priority: 0.3, changeFrequency: "yearly" },
  { path: "/termos/lgpd", priority: 0.3, changeFrequency: "yearly" },
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const pages = PUBLIC_SITEMAP_PAGES;

  const staticEntries: MetadataRoute.Sitemap = pages.map((p) => ({
    url: `${SITE}${p.path}`,
    lastModified: now,
    changeFrequency: p.changeFrequency,
    priority: p.priority,
    alternates: { languages: languageAlternates(p.path) },
  }));

  let jobEntries: MetadataRoute.Sitemap = [];
  try {
    const jobs = await listPublicJobs();
    // Só status PUBLISHED (rascunho, encerrada, despublicada e removida ficam de fora).
    jobEntries = jobs.slice(0, 5000).map((job) => {
      const path = `/vagas/${job.id}`;
      const parsed = job.publicationDate ? new Date(job.publicationDate) : null;
      const lastModified =
        parsed && !Number.isNaN(parsed.getTime()) ? parsed : now;
      return {
        url: `${SITE}${path}`,
        lastModified,
        changeFrequency: "daily" as const,
        priority: 0.7,
        alternates: { languages: languageAlternates(path) },
      };
    });
  } catch (error) {
    console.warn("[sitemap] não foi possível listar vagas públicas:", error);
  }

  return [...staticEntries, ...jobEntries];
}
