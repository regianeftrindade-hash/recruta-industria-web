import type { MessageKey } from "@/lib/i18n/messages/pt-BR";

export type PublicNavItem = {
  href: string;
  labelKey: MessageKey;
  /** Destaque visual (acesso à conta). */
  cta?: boolean;
};

/** Menu público: home, páginas institucionais e landings por público. */
export const PUBLIC_NAV_ITEMS: readonly PublicNavItem[] = [
  { href: "/como-funciona", labelKey: "public.nav.how" },
  { href: "/para-profissionais", labelKey: "public.nav.professionals" },
  { href: "/para-empresas", labelKey: "public.nav.companies" },
  { href: "/planos", labelKey: "public.nav.plans" },
  { href: "/vagas", labelKey: "public.nav.jobs" },
  { href: "/sobre", labelKey: "public.nav.about" },
  { href: "/faq", labelKey: "public.nav.faq" },
  { href: "/contato", labelKey: "public.nav.contact" },
  { href: "/login", labelKey: "public.nav.login", cta: true },
];

/** Rotas novas que entram no sitemap. */
export const PUBLIC_INFO_PATHS = [
  "/como-funciona",
  "/para-profissionais",
  "/para-empresas",
  "/planos",
  "/sobre",
  "/faq",
  "/contato",
] as const;
