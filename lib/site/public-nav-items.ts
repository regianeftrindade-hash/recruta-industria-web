import { t } from "@/lib/i18n/translate";
import { PUBLIC_NAV_ITEMS } from "@/lib/site/public-nav";

/** Itens do menu já traduzidos (uso em componentes de servidor). */
export function publicNavLinks(locale?: string) {
  return PUBLIC_NAV_ITEMS.map((item) => ({
    href: item.href,
    label: t(item.labelKey, locale),
    cta: item.cta,
  }));
}

export function publicNavLabels(locale?: string) {
  return {
    ariaLabel: t("public.nav.label", locale),
    menuLabel: t("public.nav.menu", locale),
    openLabel: t("public.nav.openMenu", locale),
    closeLabel: t("public.nav.closeMenu", locale),
  };
}
