import type { Metadata } from "next";
import { resolveInterfaceLocale } from "@/lib/i18n/resolve-interface-locale";
import { t } from "@/lib/i18n/translate";
import type { MessageKey } from "@/lib/i18n/messages/pt-BR";
import { LOGO_ASSETS, LOGO_DIMENSIONS } from "@/lib/logo-recruta";
import { BRAND_INTERNATIONAL_NAME } from "@/lib/site/brand";
import { absoluteSiteUrl, languageAlternatesRelative } from "@/lib/seo/language-alternates";

/** Metadados das páginas públicas: título e descrição no idioma ativo, canônico sem prefixo. */
export async function publicPageMetadata(
  path: string,
  titleKey: MessageKey,
  descriptionKey: MessageKey,
): Promise<Metadata> {
  const locale = await resolveInterfaceLocale();
  const title = t(titleKey, locale);
  const description = t(descriptionKey, locale);
  return {
    title,
    description,
    alternates: {
      canonical: path,
      languages: languageAlternatesRelative(path),
    },
    openGraph: {
      type: "website",
      url: absoluteSiteUrl(path),
      title,
      description,
      images: [
        {
          url: LOGO_ASSETS.share,
          width: LOGO_DIMENSIONS.share.width,
          height: LOGO_DIMENSIONS.share.height,
          alt: BRAND_INTERNATIONAL_NAME,
        },
      ],
    },
    robots: { index: true, follow: true },
  };
}
