/**
 * Identidade pública da controladora — só dados fornecidos pela empresa.
 * Não inventar endereço ou razão social além do informado.
 *
 * RecruitInd = marca comercial / plataforma.
 * Imperium Corporate = empresa controladora titular do CNPJ.
 */
export const CONTROLLER_LEGAL_NAME = "Imperium Corporate" as const;

export const CONTROLLER_CNPJ_DIGITS = "51989529000110" as const;

/** Formato de exibição BR. */
export const CONTROLLER_CNPJ_DISPLAY = "51.989.529/0001-10" as const;

/** Forma societária informada (dispensa de encarregado ME). */
export const CONTROLLER_LEGAL_FORM = "Empresário Individual / ME" as const;

/** Linha pública: controladora + CNPJ (sem atribuir o CNPJ à marca). */
export const CONTROLLER_PUBLIC_LINE =
  `${CONTROLLER_LEGAL_NAME} · CNPJ ${CONTROLLER_CNPJ_DISPLAY}` as const;
