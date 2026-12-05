/** @type {import('next').NextConfig} */
const isProd = process.env.NODE_ENV === "production";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-XSS-Protection", value: "1; mode=block" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value:
      "geolocation=(), microphone=(self), camera=(self), payment=(), browsing-topics=(), interest-cohort=()",
  },
  { key: "X-Permitted-Cross-Domain-Policies", value: "none" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
  { key: "Cross-Origin-Resource-Policy", value: "same-site" },
  ...(isProd
    ? [
        {
          key: "Strict-Transport-Security",
          value: "max-age=31536000; includeSubDomains; preload",
        },
      ]
    : []),
];

const nextConfig = {
  experimental: {
    proxyClientMaxBodySize: "30mb",
    optimizePackageImports: ["next-auth/react"],
  },
  images: {
    formats: ["image/avif", "image/webp"],
    deviceSizes: [640, 750, 828, 1080, 1200],
    imageSizes: [96, 128, 256, 384],
    minimumCacheTTL: 2592000,
  },
  // Prisma fora do bundle: evita congelar DATABASE_URL vazio no build Vercel.
  // pdfjs/unpdf fora do bundle para cMaps e fontes padrão no disco (Vercel).
  serverExternalPackages: [
    "@prisma/client",
    "prisma",
    "unpdf",
    "pdfjs-dist",
    "mammoth",
    "word-extractor",
  ],
  // Sem isso a Vercel omite cmaps/standard_fonts e PDFs do Word saem sem texto.
  // Com @prisma/client externalizado, o query engine precisa ir no trace das APIs.
  outputFileTracingIncludes: {
    "/api/**/*": [
      "./node_modules/.prisma/client/**/*",
      "./node_modules/@prisma/client/**/*",
    ],
    "/api/professional/curriculum/extract": [
      "./node_modules/pdfjs-dist/cmaps/**/*",
      "./node_modules/pdfjs-dist/standard_fonts/**/*",
      "./node_modules/pdfjs-dist/package.json",
      "./node_modules/.prisma/client/**/*",
      "./node_modules/@prisma/client/**/*",
    ],
  },
  turbopack: {
    root: __dirname,
  },
  poweredByHeader: false,
  async rewrites() {
    return [
      // Alias legado: /manifest.json → manifesto dinâmico (app/manifest.ts).
      // /manifest.webmanifest é servido por app/manifest.ts (sem rewrite inverso).
      {
        source: "/manifest.json",
        destination: "/manifest.webmanifest",
      },
    ];
  },
  async redirects() {
    return [
      {
        source: "/empresa",
        destination: "/",
        permanent: false,
      },
      {
        source: "/login/empresa",
        destination: "/login?tipo=empresa",
        permanent: false,
      },
      {
        source: "/login/profissional",
        destination: "/login?tipo=profissional",
        permanent: false,
      },
      {
        source: "/professional/dashboard/painel",
        destination: "/professional/dashboard",
        permanent: false,
      },
      {
        source: "/pagamento",
        destination: "/professional/pagamento",
        permanent: false,
      },
      {
        source: "/professional/checkout",
        destination: "/professional/pagamento",
        permanent: false,
      },
      {
        source: "/professional/upgrade",
        destination: "/professional/pagamento",
        permanent: false,
      },
    ];
  },
  async headers() {
    const staticCache =
      process.env.NODE_ENV === "production"
        ? "public, max-age=31536000, immutable"
        : "no-store";
    return [
      {
        source: "/:path*",
        headers: securityHeaders,
      },
      {
        source: "/api/:path*",
        headers: [
          { key: "Cache-Control", value: "private, no-store, must-revalidate" },
        ],
      },
      {
        source: "/_next/static/:path*",
        headers: [{ key: "Cache-Control", value: staticCache }],
      },
      {
        source: "/.well-known/:path*",
        headers: [
          { key: "Cache-Control", value: "public, max-age=300" },
        ],
      },
      {
        source: "/llms.txt",
        headers: [
          { key: "Content-Type", value: "text/plain; charset=utf-8" },
          { key: "Cache-Control", value: "public, max-age=3600, stale-while-revalidate=86400" },
        ],
      },
      {
        source: "/robots.txt",
        headers: [
          { key: "Cache-Control", value: "public, max-age=3600, stale-while-revalidate=86400" },
        ],
      },
      {
        source: "/.well-known/security.txt",
        headers: [
          { key: "Content-Type", value: "text/plain; charset=utf-8" },
          { key: "Cache-Control", value: "public, max-age=86400" },
        ],
      },
      {
        source: "/sw.js",
        headers: [
          { key: "Cache-Control", value: "public, max-age=0, must-revalidate" },
          { key: "Service-Worker-Allowed", value: "/" },
        ],
      },
      {
        source: "/manifest.json",
        headers: [
          {
            key: "Content-Type",
            value: "application/manifest+json; charset=utf-8",
          },
          { key: "Cache-Control", value: "public, max-age=3600" },
        ],
      },
      {
        source: "/manifest.webmanifest",
        headers: [
          {
            key: "Content-Type",
            value: "application/manifest+json; charset=utf-8",
          },
          { key: "Cache-Control", value: "public, max-age=3600" },
        ],
      },
      {
        source: "/:path*.(ico|png|jpg|jpeg|gif|webp|svg|woff|woff2)",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=2592000, stale-while-revalidate=604800",
          },
        ],
      },
      {
        source: "/favicon.ico",
        headers: [
          { key: "Cache-Control", value: "public, max-age=3600, must-revalidate" },
        ],
      },
      {
        source: "/favicon-ri.ico",
        headers: [
          { key: "Cache-Control", value: "public, max-age=3600, must-revalidate" },
        ],
      },
      {
        source: "/icons/ri-:file.png",
        headers: [
          { key: "Cache-Control", value: "public, max-age=3600, must-revalidate" },
        ],
      },
    ];
  },
};

module.exports = nextConfig;
