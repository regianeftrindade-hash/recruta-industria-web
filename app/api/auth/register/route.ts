import '@/lib/i18n/active-locale.server'
import { bindLocale } from '@/lib/i18n/active-locale'
import { resolveInterfaceLocale } from '@/lib/i18n/resolve-interface-locale'
import { t } from '@/lib/i18n/translate';
import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth.config'
import { prisma } from '@/lib/db'
import { isValidEmail, checkRegisterRateLimit, incrementRegisterAttempts, resetRegisterAttempts, resetFailedAttempts, logAudit, isIPBlocked, blockIP, getBlockedIPTimeRemaining } from '@/lib/security'
import { registrationDocumentError, registrationPhoneError } from '@/lib/identity/registration-documents'
import {
  existingRegistrationCountryChangeError,
  resolveNewRegistrationCountry,
} from '@/lib/identity/registration-region'
import { hashPassword } from '@/lib/security.server'
import { validatePasswordStrength } from '@/lib/password-strength'
import { logAudit as logSecurityAudit } from '@/lib/security-audit'
import { buildProfileUpsertPayload } from '@/lib/professional-profile-map'
import { saveProfileFormSnapshot } from '@/lib/profile-snapshot'
import { saveCompanyExtraData, findCompanyByResponsavelCpf } from '@/lib/company-storage'
import { corporateEmailError, resolveCompanyRegistrationEmails } from '@/lib/company/corporate-email'
import { isCorporateEmailVerified } from '@/lib/company/corporate-email-confirmation'
import {
  isProfessionalAgeAllowed,
  professionalAgeGateErrorMessage,
} from '@/lib/privacy/age-gate'
import {
  mergeMarketingConsentIntoFormJson,
  marketingConsentFromRegisterBody,
  persistMarketingConsentForUser,
} from '@/lib/privacy/record-marketing-consent'
import { sendWelcomeEmail } from '@/lib/auth/welcome-email'
import { getCompanyVerificationInfo } from '@/lib/company/company-storage'

async function completarPerfilProfissionalExistente(
  userId: string,
  body: Record<string, unknown>,
  normalizedEmail: string,
  requestMeta?: { ip?: string; userAgent?: string },
) {
  const ageGate = isProfessionalAgeAllowed(
    body.dataNascimento ?? body.dataNascimentoDisplay ?? body.birthDate,
  )
  if (!ageGate.ok) {
    throw new Error(professionalAgeGateErrorMessage(ageGate.reason))
  }

  const { prismaData: profileFields, formDataJSON } = buildProfileUpsertPayload(
    body,
    normalizedEmail,
  )

  await prisma.profile.upsert({
    where: { userId },
    update: { ...profileFields, updatedAt: new Date() },
    create: { userId, ...profileFields },
  })

  const marketingGranted = marketingConsentFromRegisterBody(body)
  const withMarketing = mergeMarketingConsentIntoFormJson(formDataJSON, marketingGranted)
  await saveProfileFormSnapshot(userId, withMarketing)
  await persistMarketingConsentForUser({
    userId,
    email: normalizedEmail,
    granted: marketingGranted,
    ip: requestMeta?.ip,
    userAgent: requestMeta?.userAgent,
  })

  await prisma.professional.upsert({
    where: { userId },
    update: { title: profileFields.cargoDesejado || profileFields.title || '' },
    create: {
      userId,
      title: profileFields.cargoDesejado || profileFields.title || 'Profissional',
    },
  })
}

export async function POST(request: NextRequest) {
  try {
    const requestLocale = bindLocale(await resolveInterfaceLocale())
    const ip = request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown'
    const userAgent = request.headers.get('user-agent') || 'unknown'

    if (isIPBlocked(ip)) {
      const timeRemaining = getBlockedIPTimeRemaining(ip)
      logAudit('register_attempt', 'unknown', ip, userAgent, 'failure', 'IP is blocked')
      return NextResponse.json(
        {
          error: `Acesso bloqueado temporariamente. Por favor, aguarde ${timeRemaining} segundos antes de tentar novamente.`,
          statusCode: 429,
          retryAfter: timeRemaining,
        },
        { status: 429 },
      )
    }

    if (!checkRegisterRateLimit(ip, 10, 15 * 60 * 1000)) {
      blockIP(ip)
      logAudit('register_attempt', 'unknown', ip, userAgent, 'failure', 'Rate limit exceeded - IP blocked')
      return NextResponse.json(
        {
          error:
            t("registration.ui.acesso-bloqueado-temporariamente-voce-fez-muitas-tentativas-de-c"),
          statusCode: 429,
          retryAfter: 900,
        },
        {
          status: 429,
          headers: { 'Retry-After': '900' },
        },
      )
    }

    const body = await request.json()
    const {
      email,
      password,
      confirmPassword,
      userType,
      cpf,
      cnpj,
      name,
      responsavelNome,
      responsavelCpf,
      telefone,
      endereco,
      estado,
      cidade,
      cartaoCnpjUrl,
      logoUrl,
      fotoResponsavelUrl,
      emailCorporativo: emailCorporativoBody,
    } = body

    const nomeProfissional = String(name || (body as Record<string, unknown>).nome || '').trim()

    if (!email || !userType) {
      incrementRegisterAttempts(ip)
      return NextResponse.json(
        { error: t("registration.ui.email-e-tipo-de-usuario-sao-obrigatorios") },
        { status: 400 },
      )
    }

    if (!isValidEmail(email)) {
      incrementRegisterAttempts(ip)
      return NextResponse.json({ error: t("registration.ui.email-invalido") }, { status: 400 })
    }

    const normalizedEmail = email.toLowerCase().trim()

    if (password || confirmPassword) {
      if (!password) {
        incrementRegisterAttempts(ip)
        return NextResponse.json({ error: t("registration.ui.senha-e-obrigatoria") }, { status: 400 })
      }
      if (!confirmPassword) {
        incrementRegisterAttempts(ip)
        return NextResponse.json({ error: t("registration.ui.confirmacao-de-senha-e-obrigatoria") }, { status: 400 })
      }

      const passwordStrength = validatePasswordStrength(password)
      if (!passwordStrength.isStrong) {
        incrementRegisterAttempts(ip)
        return NextResponse.json(
          {
            error: t("registration.ui.senha-nao-atende-aos-requisitos-de-seguranca"),
            feedback: passwordStrength.feedback,
            score: passwordStrength.score,
          },
          { status: 400 },
        )
      }

      if (password !== confirmPassword) {
        incrementRegisterAttempts(ip)
        return NextResponse.json({ error: t("registration.ui.senhas-nao-conferem") }, { status: 400 })
      }
    }

    const existingUser = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    })

    if (existingUser) {
      const session = await getServerSession(authOptions)
      const sessionEmail = session?.user?.email?.toLowerCase().trim()
      const isSameUser = sessionEmail === normalizedEmail
      const isProfessional = String(userType).toLowerCase() === 'professional'
      const contaOAuth = !existingUser.passwordHash

      if (isProfessional && isSameUser) {
        const paisErro = existingRegistrationCountryChangeError(
          existingUser.countryCode,
          body.countryCode,
        )
        if (paisErro) {
          incrementRegisterAttempts(ip)
          return NextResponse.json({ error: paisErro }, { status: 400 })
        }

        if (cpf) {
          const cpfLimpo = String(cpf).replace(/\D/g, '')
          const cpfErro = registrationDocumentError(
            cpfLimpo,
            'CPF',
            existingUser.countryCode,
            t("registration.ui.cpf-invalido"),
          )
          if (cpfErro) {
            incrementRegisterAttempts(ip)
            return NextResponse.json({ error: cpfErro }, { status: 400 })
          }
        }

        const ageGateExisting = isProfessionalAgeAllowed(
          body.dataNascimento ?? body.dataNascimentoDisplay ?? body.birthDate,
        )
        if (!ageGateExisting.ok) {
          incrementRegisterAttempts(ip)
          return NextResponse.json(
            { error: professionalAgeGateErrorMessage(ageGateExisting.reason) },
            { status: 400 },
          )
        }

        if (nomeProfissional) {
          await prisma.user.update({
            where: { id: existingUser.id },
            data: { name: nomeProfissional },
          })
        }

        await completarPerfilProfissionalExistente(existingUser.id, body, normalizedEmail, {
          ip,
          userAgent,
        })

        resetRegisterAttempts(ip)
        return NextResponse.json(
          {
            success: true,
            completedExisting: true,
            user: {
              id: existingUser.id,
              email: existingUser.email,
              role: existingUser.role,
            },
          },
          { status: 200 },
        )
      }

      if (isProfessional && contaOAuth) {
        incrementRegisterAttempts(ip)
        return NextResponse.json(
          {
            error:
              t("registration.ui.este-e-mail-ja-foi-usado-no-login-com-google-entre-com-google-no"),
            code: 'OAUTH_ACCOUNT_EXISTS',
          },
          { status: 409 },
        )
      }

      incrementRegisterAttempts(ip)
      return NextResponse.json(
        {
          error:
            userType === 'company'
              ? t("registration.ui.este-e-mail-pessoal-ja-e-login-no-site-use-outro-e-mail-de-login")
              : t("registration.ui.email-ja-cadastrado"),
          code: 'EMAIL_ALREADY_REGISTERED',
        },
        { status: 409 },
      )
    }

    const region = resolveNewRegistrationCountry(body.countryCode)
    if (!region.ok) {
      incrementRegisterAttempts(ip)
      return NextResponse.json({ error: region.error }, { status: 400 })
    }

    const countryCode = region.region.countryCode
    const isBrazil = countryCode === 'BR'

    if (userType === 'professional' && cpf) {
      if (!isBrazil) {
        incrementRegisterAttempts(ip)
        return NextResponse.json({ error: t("registration.simple.cpfBrazilOnly") }, { status: 400 })
      }
      const cpfLimpo = cpf.replace(/\D/g, '')
      const cpfErro = registrationDocumentError(cpfLimpo, 'CPF', 'BR', t("registration.ui.cpf-invalido"))
      if (cpfErro) {
        incrementRegisterAttempts(ip)
        return NextResponse.json({ error: cpfErro }, { status: 400 })
      }
    }

    if (userType === 'company') {
      if (!String(name || '').trim()) {
        incrementRegisterAttempts(ip)
        return NextResponse.json({ error: t("registration.ui.informe-a-razao-social-da-empresa") }, { status: 400 })
      }
      if (!responsavelNome?.trim()) {
        incrementRegisterAttempts(ip)
        return NextResponse.json({ error: t("registration.ui.nome-do-responsavel-e-obrigatorio") }, { status: 400 })
      }
      if (isBrazil) {
        const cnpjLimpo = String(cnpj || '').replace(/\D/g, '')
        const cnpjErro = registrationDocumentError(cnpjLimpo, 'CNPJ', 'BR', t("registration.ui.cnpj-invalido"))
        if (cnpjErro) {
          incrementRegisterAttempts(ip)
          return NextResponse.json({ error: cnpjErro }, { status: 400 })
        }
        const cpfResp = String(responsavelCpf || '').replace(/\D/g, '')
        const cpfRespErro = registrationDocumentError(cpfResp, 'CPF', 'BR', t("registration.ui.cpf-do-responsavel-invalido"))
        if (cpfRespErro) {
          incrementRegisterAttempts(ip)
          return NextResponse.json({ error: cpfRespErro }, { status: 400 })
        }
        const cpfEmUso = await findCompanyByResponsavelCpf(cpfResp)
        if (cpfEmUso) {
          incrementRegisterAttempts(ip)
          return NextResponse.json({ error: t("registration.ui.cpf-do-responsavel-ja-cadastrado") }, { status: 409 })
        }
      } else if (cnpj) {
        incrementRegisterAttempts(ip)
        return NextResponse.json({ error: t("registration.simple.cnpjBrazilOnly") }, { status: 400 })
      }
      const telefoneEmpresa = String(telefone || '').trim()
      const telefoneErro = telefoneEmpresa
        ? registrationPhoneError(telefoneEmpresa, countryCode, t("registration.simple.phoneInvalid"))
        : null
      if (telefoneErro) {
        incrementRegisterAttempts(ip)
        return NextResponse.json({ error: telefoneErro }, { status: 400 })
      }
      // Confirmação é do e-mail pessoal (login). Corporativo opcional só como contato.
      const emailsEmpresa = resolveCompanyRegistrationEmails({
        loginEmail: normalizedEmail,
        emailCorporativo: typeof emailCorporativoBody === 'string' ? emailCorporativoBody : '',
      })
      if (emailsEmpresa.emailCorporativo) {
        const emailValidationError = corporateEmailError(emailsEmpresa.emailCorporativo)
        if (emailValidationError) {
          incrementRegisterAttempts(ip)
          return NextResponse.json({ error: emailValidationError }, { status: 400 })
        }
      }
    }

    if (String(userType).toLowerCase() === 'professional') {
      const ageGatePre = isProfessionalAgeAllowed(
        body.dataNascimento ?? body.dataNascimentoDisplay ?? body.birthDate,
      )
      if (!ageGatePre.ok) {
        incrementRegisterAttempts(ip)
        return NextResponse.json(
          { error: professionalAgeGateErrorMessage(ageGatePre.reason) },
          { status: 400 },
        )
      }
    }

    const hashedPassword = password ? await hashPassword(password) : null

    const user = await prisma.user.create({
      data: {
        email: normalizedEmail,
        name:
          userType === 'company'
            ? String(responsavelNome).trim()
            : nomeProfissional || normalizedEmail.split('@')[0],
        role: userType.toUpperCase() as 'COMPANY' | 'PROFESSIONAL',
        passwordHash: hashedPassword,
        ...region.region,
      },
    })

    if (userType === 'company') {
      const cnpjLimpo = cnpj ? String(cnpj).replace(/\D/g, '') : ''
      const cpfResp = String(responsavelCpf || '').replace(/\D/g, '')
      await prisma.company.create({
        data: {
          userId: user.id,
          name: name || normalizedEmail.split('@')[0],
          ...region.region,
        },
      })
      const { emailCorporativo: emailCorporativoOpcional } = resolveCompanyRegistrationEmails({
        loginEmail: normalizedEmail,
        emailCorporativo: typeof emailCorporativoBody === 'string' ? emailCorporativoBody : '',
      })
      const emailPessoalVerificado = await isCorporateEmailVerified(normalizedEmail)
      const cartaoUrl = String(cartaoCnpjUrl || '').trim()

      const extraData: Parameters<typeof saveCompanyExtraData>[1] = {
        cnpj: isBrazil ? (cnpjLimpo || undefined) : undefined,
        responsavelNome: String(responsavelNome || '').trim(),
        responsavelCpf: isBrazil ? (cpfResp || undefined) : undefined,
        telefone: String(telefone || '').trim(),
        endereco: String(endereco || '').trim(),
        estado: String(estado || '').trim() || undefined,
        cidade: String(cidade || '').trim() || undefined,
        // Contato corporativo opcional; flag de verificação acompanha o e-mail pessoal.
        emailCorporativo: emailCorporativoOpcional || normalizedEmail,
        emailCorporativoVerificado: emailPessoalVerificado,
      }

      if (cartaoUrl && isBrazil) {
        extraData.cartaoCnpjUrl = cartaoUrl
        extraData.verificationStatus = 'PENDING'
        extraData.verifiedAt = null
        extraData.rejectionReason = null
      }

      const logo = String(logoUrl || '').trim()
      if (logo) extraData.logoUrl = logo

      const fotoResp = String(fotoResponsavelUrl || '').trim()
      if (fotoResp) extraData.fotoResponsavelUrl = fotoResp

      await saveCompanyExtraData(user.id, extraData)
    }

    let professionalProfileCreated = false
    if (userType === 'professional') {
      try {
        const { prismaData: profileFields, formDataJSON } = buildProfileUpsertPayload(
          body,
          normalizedEmail,
        )

        await prisma.profile.create({
          data: {
            userId: user.id,
            ...region.region,
            ...profileFields,
          },
        })

        const marketingGranted = marketingConsentFromRegisterBody(body as Record<string, unknown>)
        const withMarketing = mergeMarketingConsentIntoFormJson(formDataJSON, marketingGranted)
        await saveProfileFormSnapshot(user.id, withMarketing)
        await persistMarketingConsentForUser({
          userId: user.id,
          email: normalizedEmail,
          granted: marketingGranted,
          ip,
          userAgent,
        })
        professionalProfileCreated = true
      } catch (profileError: unknown) {
        const message = profileError instanceof Error ? profileError.message : String(profileError)
        console.error('Erro ao criar Profile para profissional:', profileError)
        logAudit(
          'profile_creation_failed',
          normalizedEmail,
          ip,
          userAgent,
          'failure',
          `Profile creation failed: ${message}`,
        )
      }
    }

    logAudit('register_success', normalizedEmail, ip, userAgent, 'success', `User registered as ${userType}`)
    await logSecurityAudit('registration_success', normalizedEmail, 'account_created', {
      userType,
      ip,
      countryCode,
    })

    try {
      resetRegisterAttempts(ip)
      resetFailedAttempts(normalizedEmail)
    } catch (err) {
      console.warn('Não foi possível resetar tentativas falhadas:', err)
    }

    // Boas-vindas só na criação real da conta (o caminho "completedExisting" acima retorna antes).
    // sendWelcomeEmail nunca lança; o await garante a tentativa antes da resposta.
    if (userType === 'company') {
      let verificationStatus: string = 'PENDING'
      try {
        verificationStatus = (await getCompanyVerificationInfo(user.id)).verificationStatus
      } catch {
        verificationStatus = 'PENDING'
      }
      await sendWelcomeEmail({
        kind: 'company',
        userId: user.id,
        to: normalizedEmail,
        locale: requestLocale,
        recipientName: String(responsavelNome || '').trim(),
        companyName: String(name || '').trim(),
        verificationStatus,
      })
    } else if (userType === 'professional' && professionalProfileCreated) {
      await sendWelcomeEmail({
        kind: 'professional',
        userId: user.id,
        to: normalizedEmail,
        locale: requestLocale,
        recipientName: user.name || nomeProfissional,
      })
    }

    return NextResponse.json(
      {
        success: true,
        user: {
          id: user.id,
          email: user.email,
          role: user.role,
          createdAt: user.createdAt,
        },
      },
      { status: 201 },
    )
  } catch (error: unknown) {
    console.error('Erro no registro:', error)
    const errorMessage =
      error instanceof Error
        ? error.message
        : t("registration.ui.erro-ao-registrar-usuario-tente-novamente-ou-contate-o-suporte-s")
    return NextResponse.json({ error: errorMessage }, { status: 500 })
  }
}
