import type { MetadataRoute } from "next";

const SITE = "https://www.recrutaindustria.com";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/api/",
          "/admin",
          "/admin/",
          "/admin-verify-2fa",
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
          "/pagamento",
          "/reset-password",
          "/esqueci-senha",
        ],
      },
    ],
    sitemap: `${SITE}/sitemap.xml`,
    host: SITE,
  };
}
