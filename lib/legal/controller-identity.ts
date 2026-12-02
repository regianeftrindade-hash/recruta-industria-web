/**
 * Identidade pública da controladora — só dados fornecidos pela empresa.
 * Não inventar endereço, razão social completa ou nome civil.
 */
export const CONTROLLER_CNPJ_DIGITS = "51989529000110" as const;

/** Formato de exibição BR. */
export const CONTROLLER_CNPJ_DISPLAY = "51.989.529/0001-10" as const;

/** Forma societária informada (dispensa de encarregado ME). */
export const CONTROLLER_LEGAL_FORM = "Empresário Individual / ME" as const;

export const CONTROLLER_PUBLIC_LINE = `CNPJ ${CONTROLLER_CNPJ_DISPLAY}` as const;
