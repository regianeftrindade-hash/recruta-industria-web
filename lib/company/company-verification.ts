export type CompanyVerificationStatus = 'PENDING' | 'VERIFIED' | 'REJECTED';

export type CompanyVerificationInfo = {
  verificationStatus: CompanyVerificationStatus;
  verifiedAt: Date | null;
  rejectionReason: string | null;
  cartaoCnpjUrl: string | null;
  emailCorporativo: string | null;
  emailCorporativoVerificado: boolean;
  /** Cartão CNPJ anexado e aprovado pelo admin */
  isDocumentVerified: boolean;
  /** E-mail corporativo informado e confirmado por link */
  isEmailVerified: boolean;
  /** Libera contatos e dados sensíveis (e-mail + cartão verificados) */
  canAccessSensitiveProfiles: boolean;
};

export function isCompanyVerificationStatus(value: string | null | undefined): value is CompanyVerificationStatus {
  return value === 'PENDING' || value === 'VERIFIED' || value === 'REJECTED';
}

export const COMPANY_VIEW_ONLY_NOTICE =
  'Enquanto o e-mail corporativo e o cartão CNPJ não forem verificados, a conta não tem acesso a profissionais nem à publicação de vagas.';

export const COMPANY_FIELDS_NOTICE =
  'O cartão CNPJ e o e-mail corporativo em branco não impedem a entrada nem a visualização. Eles travam a publicação de vagas e a busca de profissionais.';

export function companyVerificationLabel(status: CompanyVerificationStatus): string {
  switch (status) {
    case 'VERIFIED':
      return 'Empresa verificada';
    case 'REJECTED':
      return 'Verificação recusada';
    default:
      return 'Aguardando verificação';
  }
}

export function companyDocumentsSubmitted(info: {
  cartaoCnpjUrl?: string | null;
  emailCorporativo?: string | null;
  /** ISO-3166 alpha-2; fora do BR o cartão CNPJ não é exigido. */
  countryCode?: string | null;
}): boolean {
  const country = (info.countryCode || 'BR').trim().toUpperCase();
  const emailOk = Boolean(info.emailCorporativo?.trim());
  if (country !== 'BR') return emailOk;
  return Boolean(info.cartaoCnpjUrl?.trim() && emailOk);
}

export type CompanyVerificationTag = 'Em análise' | 'Aprovado' | 'Negado';

/** Tag do status da conta. Aparece sempre: em análise, aprovado ou negado. */
export function companyVerificationTag(info: {
  verificationStatus: CompanyVerificationStatus;
  cartaoCnpjUrl?: string | null;
  emailCorporativo?: string | null;
}): CompanyVerificationTag {
  if (info.verificationStatus === 'VERIFIED') return 'Aprovado';
  if (info.verificationStatus === 'REJECTED') return 'Negado';
  return 'Em análise';
}

export function companyVerificationTagStyle(tag: CompanyVerificationTag): {
  background: string;
  color: string;
} {
  if (tag === 'Aprovado') return { background: '#1a3d1a', color: '#9ae6b4' };
  if (tag === 'Negado') return { background: '#3d1a1a', color: '#f87171' };
  return {
    background:
      'radial-gradient(ellipse 120% 55% at 50% 0%, rgba(255,255,255,0.65) 0%, transparent 50%), linear-gradient(180deg, #F5F6F8 0%, #D8DCE2 52%, #B8C0C9 100%)',
    color: '#414141',
  };
}
