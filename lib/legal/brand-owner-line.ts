import { fillMessage } from "@/lib/i18n/fill";
import { t } from "@/lib/i18n/translate";
import { activeBrandName } from "@/lib/site/brand";
import { CONTROLLER_CNPJ_DISPLAY, CONTROLLER_LEGAL_NAME } from "@/lib/legal/controller-identity";

/**
 * Linha institucional do rodapé: marca + empresa que opera a plataforma.
 * A relação (marca comercial operada pela controladora) é a mesma dos Termos de Uso v1.0.
 */
export function brandOwnerLine(locale?: string): string {
  return fillMessage(t("brand.ownerLine", locale), {
    brand: activeBrandName(),
    owner: CONTROLLER_LEGAL_NAME,
    cnpj: CONTROLLER_CNPJ_DISPLAY,
  });
}
