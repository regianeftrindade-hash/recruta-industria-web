import { publicJobUrl } from "@/lib/jobs/public-job-link";

/** BreadcrumbList JSON-LD da página pública de vaga (`/vagas/[id]`). */
export function breadcrumbJsonLd(
  job: { id: string; title: string },
  jobsLabel: string,
  homeLabel: string,
): string {
  const data = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: homeLabel,
        item: "https://www.recrutaindustria.com/",
      },
      {
        "@type": "ListItem",
        position: 2,
        name: jobsLabel,
        item: "https://www.recrutaindustria.com/vagas",
      },
      {
        "@type": "ListItem",
        position: 3,
        name: job.title,
        item: publicJobUrl(job.id),
      },
    ],
  };
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
