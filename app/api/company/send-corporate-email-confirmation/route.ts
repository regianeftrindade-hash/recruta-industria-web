import { NextRequest, NextResponse } from 'next/server';
import { isEmailConfigured, sendEmail } from '@/lib/email';
import {
  getAppBaseUrl,
  normalizeCorporateEmail,
} from '@/lib/company/corporate-email';
import { createCorporateEmailConfirmation } from '@/lib/company/corporate-email-confirmation';
import { isValidEmail } from '@/lib/security';

function buildConfirmationEmail(confirmUrl: string) {
  const subject = 'Confirme seu e-mail pessoal — Recruta Indústria';
  const text = [
    'Olá,',
    '',
    'Recebemos o cadastro da sua empresa no Recruta Indústria.',
    'Para continuar, confirme seu e-mail pessoal acessando o link abaixo:',
    '',
    confirmUrl,
    '',
    'Este link expira em 24 horas.',
    '',
    'Se você não solicitou este cadastro, ignore este e-mail.',
  ].join('\n');

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto; color: #111;">
      <h2 style="color: #4A5560; margin-bottom: 8px;">Recruta Indústria</h2>
      <p style="font-size: 15px; line-height: 1.5;">
        Recebemos o cadastro da sua empresa. Para continuar, confirme seu <strong>e-mail pessoal</strong>:
      </p>
      <p style="margin: 28px 0;">
        <a href="${confirmUrl}"
           style="display: inline-block; background: radial-gradient(ellipse 120% 55% at 50% 0%, rgba(255,255,255,0.55) 0%, transparent 50%), linear-gradient(180deg, #F2F4F6 0%, #D5D8DD 48%, #B0B7C0 100%);
                  color: #000; text-decoration: none; font-weight: bold; padding: 14px 22px; border-radius: 8px;">
          Confirmar e-mail pessoal
        </a>
      </p>
      <p style="font-size: 13px; color: #555; line-height: 1.5;">
        Ou copie e cole este link no navegador:<br />
        <a href="${confirmUrl}" style="color: #4A5560; word-break: break-all;">${confirmUrl}</a>
      </p>
      <p style="font-size: 12px; color: #888; margin-top: 24px;">
        Este link expira em 24 horas. Se você não solicitou este cadastro, ignore esta mensagem.
      </p>
    </div>
  `;

  return { subject, text, html };
}

export async function POST(req: NextRequest) {
  try {
    const { email: rawEmail } = await req.json();

    if (!rawEmail || typeof rawEmail !== 'string') {
      return NextResponse.json({ error: 'E-mail pessoal é obrigatório.' }, { status: 400 });
    }

    const email = normalizeCorporateEmail(rawEmail);
    if (!isValidEmail(email)) {
      return NextResponse.json({ error: 'E-mail inválido.' }, { status: 400 });
    }

    const { token, cooldownActive, alreadyVerified } = await createCorporateEmailConfirmation(email);

    if (alreadyVerified) {
      return NextResponse.json({
        success: true,
        verified: true,
        message: 'E-mail pessoal já confirmado.',
        email,
      });
    }

    if (cooldownActive) {
      return NextResponse.json({
        success: true,
        alreadySent: true,
        message: `Já enviamos um e-mail de confirmação para ${email}. Acesse o link para continuar o cadastro.`,
        email,
      });
    }

    const confirmUrl = `${getAppBaseUrl()}/api/company/confirm-corporate-email?token=${token}`;
    const { subject, text, html } = buildConfirmationEmail(confirmUrl);

    if (!isEmailConfigured()) {
      if (process.env.NODE_ENV === 'development') {
        console.info(`[DEV] Link de confirmação pessoal para ${email}: ${confirmUrl}`);
        return NextResponse.json({
          success: true,
          message: `Enviamos um e-mail de confirmação para ${email}. Acesse o link no e-mail para continuar o cadastro.`,
          email,
          devConfirmUrl: confirmUrl,
        });
      }

      return NextResponse.json(
        { error: 'Serviço de e-mail indisponível. Configure SMTP para enviar a confirmação.' },
        { status: 503 },
      );
    }

    const sent = await sendEmail({ to: email, subject, html, text });
    if (!sent) {
      return NextResponse.json(
        { error: 'Não foi possível enviar o e-mail de confirmação. Tente novamente.' },
        { status: 503 },
      );
    }

    return NextResponse.json({
      success: true,
      message: `Enviamos um e-mail de confirmação para ${email}. Acesse o link no e-mail para continuar o cadastro.`,
      email,
    });
  } catch (error) {
    console.error('Erro ao enviar confirmação de e-mail pessoal:', error);
    return NextResponse.json({ error: 'Erro ao enviar e-mail de confirmação.' }, { status: 500 });
  }
}
